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
  Upload,
} from 'lucide-react';
import {
  cleanupBunnyVideoAction,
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
  const [sourceMode, setSourceMode] = useState<'upload' | 'library'>('upload');
  const [progress, setProgress] = useState(0);
  const [status, setStatus] = useState<'idle' | 'uploading' | 'done' | 'error'>(
    currentVideoId ? 'done' : 'idle'
  );
  const [videoId, setVideoId] = useState(currentVideoId ?? '');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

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

  function switchTab(next: 'upload' | 'library') {
    setSourceMode(next);
    if (next === 'library' && !libraryLoaded && !libraryLoading) {
      void loadLibrary();
    }
  }

  function handleSelectFromLibrary(video: BunnyLibraryVideo) {
    setVideoId(video.guid);
    setStatus('done');
    setErrorMsg(null);
    onUploaded(video.guid);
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
      <div className={styles.sourceSwitchRow} role="tablist" aria-label="Origen del video">
        <button
          type="button"
          role="tab"
          aria-selected={sourceMode === 'upload'}
          disabled={status === 'uploading'}
          onClick={() => switchTab('upload')}
          className={`${styles.sourceSwitchBtn} ${
            sourceMode === 'upload' ? styles.active : ''
          }`}
        >
          <Upload size={14} strokeWidth={2} />
          Subir nuevo
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={sourceMode === 'library'}
          disabled={status === 'uploading'}
          onClick={() => switchTab('library')}
          className={`${styles.sourceSwitchBtn} ${
            sourceMode === 'library' ? styles.active : ''
          }`}
        >
          <FolderOpen size={14} strokeWidth={2} />
          Biblioteca Bunny
        </button>
      </div>

      {sourceMode === 'upload' ? (
        <label
          className={`${styles.dropzone} ${
            status === 'uploading' ? styles.dropzoneBusy : ''
          }`}
        >
          <span className={styles.dropzoneIcon} aria-hidden="true">
            {status === 'uploading' ? (
              <Loader2 size={22} strokeWidth={2} className={ui.spinIcon} />
            ) : (
              <Film size={22} strokeWidth={1.9} />
            )}
          </span>

          <strong className={styles.dropzoneTitle}>
            {status === 'uploading'
              ? `Subiendo a Bunny Stream... ${progress}%`
              : videoId
                ? 'Reemplazar video de la clase'
                : 'Seleccionar video de la clase (MP4 / MOV)'}
          </strong>

          <small className={styles.dropzoneHint}>
            Se sube directo a Bunny CDN y se optimiza en resoluciones adaptativas.
          </small>

          <input
            type="file"
            accept="video/*"
            disabled={status === 'uploading'}
            onChange={handleFileChange}
          />
        </label>
      ) : (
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
                      {selected ? 'Seleccionado' : 'Usar video'}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}

      {status === 'uploading' && (
        <div className={styles.uploadProgressBlock}>
          <div className={styles.uploadProgressMeta}>
            <span>Transfiriendo archivo</span>
            <strong>{progress}%</strong>
          </div>
          <div className={styles.uploadTrack}>
            <div
              className={styles.uploadFill}
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>
      )}

      {status === 'done' && videoId && (
        <div className={styles.uploadStatusOk} role="status">
          <CheckCircle2 size={16} strokeWidth={2.2} />
          <span>
            Video seleccionado — pulsa Guardar clase para confirmar ·{' '}
            <code>{videoId}</code>
          </span>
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
