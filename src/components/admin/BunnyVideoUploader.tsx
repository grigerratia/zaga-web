'use client';

import { ChangeEvent, useEffect, useRef, useState } from 'react';
import * as tus from 'tus-js-client';
import {
  AlertCircle,
  CheckCircle2,
  Film,
  FolderOpen,
  Loader2,
  RefreshCw,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  cleanupBunnyVideoAction,
  getBunnyVideoPreviewAction,
  listBunnyVideosAction,
} from '@/app/(admin)/admin/actions';
import type { BunnyLibraryVideo } from '@/lib/bunny/stream';
import ui from './AdminUI.module.scss';
import styles from './CourseWizard.module.scss';

interface Props {
  lessonTitle: string;
  currentVideoId?: string;
  onUploaded: (videoId: string) => void;
}

function formatDuration(seconds: number): string {
  const s = Math.max(0, Math.round(seconds));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${String(m).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}

export function BunnyVideoUploader({
  lessonTitle,
  currentVideoId,
  onUploaded,
}: Props) {
  const [progress, setProgress] = useState(0);
  const [status, setStatus] = useState<'idle' | 'uploading' | 'done' | 'error'>(
    currentVideoId ? 'done' : 'idle'
  );
  const [videoId, setVideoId] = useState(currentVideoId ?? '');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [previewMeta, setPreviewMeta] = useState<BunnyLibraryVideo | null>(null);
  const [previewLoading, setPreviewLoading] = useState(false);

  const [showLibrary, setShowLibrary] = useState(false);
  const [libraryVideos, setLibraryVideos] = useState<BunnyLibraryVideo[]>([]);
  const [libraryLoading, setLibraryLoading] = useState(false);
  const [libraryLoaded, setLibraryLoaded] = useState(false);
  const [libraryError, setLibraryError] = useState<string | null>(null);

  const tempUploadedRef = useRef<string | null>(null);
  const activeUploadRef = useRef<tus.Upload | null>(null);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      if (activeUploadRef.current) {
        void activeUploadRef.current.abort();
        activeUploadRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    if (!videoId) return;
    let active = true;

    getBunnyVideoPreviewAction(videoId)
      .then((res) => {
        if (!active || !mountedRef.current) return;
        if (res.ok && res.data) {
          setPreviewUrl(res.data.embedUrl);
          setPreviewMeta(res.data.video);
        } else {
          setPreviewUrl(null);
          setPreviewMeta(null);
        }
      })
      .finally(() => {
        if (active && mountedRef.current) setPreviewLoading(false);
      });

    return () => {
      active = false;
    };
  }, [videoId]);

  async function loadLibrary() {
    setLibraryLoading(true);
    setLibraryError(null);
    try {
      const res = await listBunnyVideosAction();
      if (!mountedRef.current) return;
      if (!res.ok) {
        setLibraryError(res.error);
        return;
      }
      setLibraryVideos(res.data ?? []);
      setLibraryLoaded(true);
    } catch {
      if (!mountedRef.current) return;
      setLibraryError('Error de conexión consultando Bunny Stream.');
    } finally {
      if (mountedRef.current) setLibraryLoading(false);
    }
  }

  function handleToggleLibrary() {
    const next = !showLibrary;
    setShowLibrary(next);
    if (next && !libraryLoaded && !libraryLoading) {
      void loadLibrary();
    }
  }

  function handleSelectFromLibrary(video: BunnyLibraryVideo) {
    setPreviewLoading(true);
    setPreviewMeta(video);
    setVideoId(video.guid);
    setStatus('done');
    setErrorMsg(null);
    setShowLibrary(false);
    onUploaded(video.guid);
  }

  function handleRemoveVideo() {
    setVideoId('');
    setPreviewUrl(null);
    setPreviewMeta(null);
    setPreviewLoading(false);
    setStatus('idle');
    setErrorMsg(null);
    onUploaded('');
  }

  async function handleFileChange(e: ChangeEvent<HTMLInputElement>) {
    const input = e.currentTarget;
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;

    if (file.size === 0) {
      setStatus('error');
      setErrorMsg('El archivo de video está vacío.');
      return;
    }

    if (activeUploadRef.current) {
      void activeUploadRef.current.abort();
      activeUploadRef.current = null;
    }

    setStatus('uploading');
    setProgress(0);
    setErrorMsg(null);
    setShowLibrary(false);

    let createdVideoId: string | null = null;

    try {
      const title = lessonTitle.trim() || file.name;
      const res = await fetch('/api/videos/upload-signature', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title }),
      });

      const creds = await res.json();
      if (!res.ok) {
        throw new Error(creds.error || 'No se pudo iniciar la subida.');
      }

      createdVideoId = creds.videoId as string;

      const upload = new tus.Upload(file, {
        endpoint: 'https://video.bunnycdn.com/tusupload',
        retryDelays: [0, 3000, 5000, 10000],
        headers: {
          AuthorizationSignature: creds.signature,
          AuthorizationExpire: String(creds.expirationTime),
          VideoId: creds.videoId,
          LibraryId: creds.libraryId,
        },
        metadata: {
          filetype: file.type || 'video/mp4',
          title,
        },
        onError(err) {
          activeUploadRef.current = null;
          if (createdVideoId) {
            void cleanupBunnyVideoAction(createdVideoId);
          }
          if (!mountedRef.current) return;
          setStatus('error');
          setErrorMsg(err.message || 'Falló la subida a Bunny Stream.');
        },
        onProgress(bytesUploaded, bytesTotal) {
          if (!mountedRef.current || bytesTotal <= 0) return;
          setProgress(Math.min(100, Math.round((bytesUploaded / bytesTotal) * 100)));
        },
        async onSuccess() {
          activeUploadRef.current = null;
          if (
            tempUploadedRef.current &&
            tempUploadedRef.current !== creds.videoId
          ) {
            await cleanupBunnyVideoAction(tempUploadedRef.current);
          }
          tempUploadedRef.current = creds.videoId;
          if (!mountedRef.current) return;
          setPreviewLoading(true);
          setVideoId(creds.videoId);
          setStatus('done');
          setProgress(100);
          setLibraryLoaded(false);
          onUploaded(creds.videoId);
        },
      });

      activeUploadRef.current = upload;
      upload.start();
    } catch (err) {
      if (createdVideoId) {
        void cleanupBunnyVideoAction(createdVideoId);
      }
      if (!mountedRef.current) return;
      setStatus('error');
      setErrorMsg(err instanceof Error ? err.message : 'Error inesperado');
    }
  }

  return (
    <div className={styles.uploaderWrap}>
      {status === 'uploading' ? (
        <div className={styles.dropzoneBusyBox}>
          <div className={styles.dropzoneIcon} aria-hidden="true">
            <Loader2 size={22} strokeWidth={2} className={ui.spinIcon} />
          </div>
          <strong className={styles.dropzoneTitle}>
            Subiendo video a Bunny Stream... {progress}%
          </strong>
          <div className={styles.uploadProgressBlock} style={{ width: '100%' }}>
            <div className={styles.uploadTrack}>
              <div
                className={styles.uploadFill}
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>
        </div>
      ) : videoId ? (
        <div className={styles.videoPreviewCard}>
          <div className={styles.videoPreviewFrame}>
            {previewUrl ? (
              <iframe
                src={previewUrl}
                title={previewMeta?.title ?? lessonTitle}
                allow="accelerometer; gyroscope; autoplay; encrypted-media; picture-in-picture"
                allowFullScreen
              />
            ) : (
              <div className={styles.videoPreviewPlaceholder}>
                {previewLoading
                  ? 'Cargando vista previa...'
                  : 'Vista previa lista al terminar de procesar en Bunny'}
              </div>
            )}
          </div>

          <div className={styles.videoPreviewMeta}>
            <div>
              <strong>{previewMeta?.title ?? 'Video vinculado en Bunny'}</strong>
              <small>
                {previewMeta
                  ? `${formatDuration(previewMeta.length)} · ${
                      previewMeta.status === 4 ? 'Listo para reproducir' : 'Procesando en Bunny...'
                    }`
                  : `ID: ${videoId}`}
              </small>
            </div>

            <div className={styles.videoPreviewActions}>
              <label className={styles.videoActionLabel}>
                <Upload size={13} strokeWidth={2} />
                Subir otro video
                <input
                  type="file"
                  accept="video/*"
                  onChange={handleFileChange}
                  className={styles.hiddenInput}
                />
              </label>

              <button
                type="button"
                onClick={handleToggleLibrary}
                className={styles.videoActionBtn}
              >
                <FolderOpen size={13} strokeWidth={2} />
                {showLibrary ? 'Cerrar biblioteca' : 'Biblioteca Bunny'}
              </button>

              <button
                type="button"
                onClick={handleRemoveVideo}
                className={styles.videoActionDanger}
                aria-label="Quitar video de la clase"
              >
                <Trash2 size={13} strokeWidth={2} />
                Quitar
              </button>
            </div>
          </div>
        </div>
      ) : (
        <>
          <label className={styles.dropzone}>
            <span className={styles.dropzoneIcon} aria-hidden="true">
              <Film size={22} strokeWidth={1.9} />
            </span>

            <strong className={styles.dropzoneTitle}>
              Seleccionar video de la clase (MP4 / MOV)
            </strong>

            <small className={styles.dropzoneHint}>
              Se sube directo a Bunny CDN con reproductor privado.
            </small>

            <input
              type="file"
              accept="video/*"
              onChange={handleFileChange}
            />
          </label>

          <button
            type="button"
            onClick={handleToggleLibrary}
            className={styles.libraryToggleBtn}
          >
            <FolderOpen size={14} strokeWidth={2} />
            {showLibrary
              ? 'Ocultar Biblioteca Bunny'
              : 'O elegir un video ya subido de tu Biblioteca Bunny'}
          </button>
        </>
      )}

      {showLibrary && (
        <div className={styles.libraryBox}>
          <div className={styles.libraryHeader}>
            <span>Videos disponibles en tu librería de Bunny</span>
            <button
              type="button"
              onClick={() => void loadLibrary()}
              disabled={libraryLoading}
              className={styles.libraryRefreshBtn}
            >
              <RefreshCw
                size={13}
                strokeWidth={2}
                className={libraryLoading ? ui.spinIcon : undefined}
              />
              Actualizar
            </button>
          </div>

          {libraryLoading && !libraryLoaded ? (
            <div className={styles.libraryState}>Cargando biblioteca...</div>
          ) : libraryError ? (
            <div className={styles.uploadStatusErr} role="alert">
              <AlertCircle size={16} strokeWidth={2.2} />
              <span>{libraryError}</span>
            </div>
          ) : libraryVideos.length === 0 ? (
            <div className={styles.libraryState}>
              Aún no hay videos en tu librería de Bunny Stream.
            </div>
          ) : (
            <div className={styles.libraryList}>
              {libraryVideos.map((vid) => {
                const selected = vid.guid === videoId;
                const isReady = vid.status === 4;
                return (
                  <button
                    key={vid.guid}
                    type="button"
                    onClick={() => handleSelectFromLibrary(vid)}
                    className={`${styles.libraryItem} ${
                      selected ? styles.selected : ''
                    }`}
                  >
                    <div className={styles.libraryItemInfo}>
                      <strong>{vid.title}</strong>
                      <small>
                        {formatDuration(vid.length)} ·{' '}
                        {isReady ? 'Listo' : 'Procesando'}
                      </small>
                    </div>
                    <span className={styles.libraryPickTag}>
                      {selected ? 'En uso' : 'Seleccionar'}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}

      {status === 'done' && videoId && (
        <div className={styles.uploadStatusOk} role="status">
          <CheckCircle2 size={16} strokeWidth={2.2} />
          <span>Video listo · recuerda pulsar Guardar clase al finalizar.</span>
        </div>
      )}

      {status === 'error' && errorMsg && (
        <div className={styles.uploadStatusErr} role="alert">
          <AlertCircle size={16} strokeWidth={2.2} />
          <span>{errorMsg}</span>
        </div>
      )}
    </div>
  );
}
