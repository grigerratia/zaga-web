'use client';

import { ChangeEvent, useEffect, useRef, useState } from 'react';
import * as tus from 'tus-js-client';
import { AlertCircle, CheckCircle2, Film, Loader2 } from 'lucide-react';
import { cleanupBunnyVideoAction } from '@/app/(admin)/admin/actions';
import ui from './AdminUI.module.scss';
import styles from './CourseWizard.module.scss';

interface Props {
  lessonTitle: string;
  currentVideoId?: string;
  onUploaded: (videoId: string) => void;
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
      <label
        className={`${styles.dropzone} ${
          status === 'uploading' ? styles.dropzoneBusy : ''
        }`}
      >
        <span className={styles.cornerTL} aria-hidden="true" />
        <span className={styles.cornerBR} aria-hidden="true" />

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
          Se sube directo a Bunny CDN y se optimiza automáticamente en 360p /
          720p / 1080p.
        </small>

        <input
          type="file"
          accept="video/*"
          disabled={status === 'uploading'}
          onChange={handleFileChange}
        />
      </label>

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
            Video vinculado correctamente · ID: <code>{videoId}</code>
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
