'use client';

import { ChangeEvent, useState } from 'react';
import {
  AlertCircle,
  ImagePlus,
  Loader2,
  RefreshCw,
  Trash2,
} from 'lucide-react';
import ui from './AdminUI.module.scss';
import styles from './CourseWizard.module.scss';

interface Props {
  value: string;
  onChange: (url: string) => void;
}

const ALLOWED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/avif',
]);
const MAX_IMAGE_BYTES = 10 * 1024 * 1024; // 10 MB

export function CloudinaryImageUploader({ value, onChange }: Props) {
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleFile(e: ChangeEvent<HTMLInputElement>) {
    const input = e.currentTarget;
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;

    if (!ALLOWED_MIME_TYPES.has(file.type)) {
      setError('Selecciona una imagen válida (JPG, PNG, WebP o AVIF).');
      return;
    }

    if (file.size > MAX_IMAGE_BYTES) {
      setError('La imagen supera el máximo permitido de 10 MB.');
      return;
    }

    setUploading(true);
    setError(null);

    try {
      const sigRes = await fetch('/api/images/upload-signature', {
        method: 'POST',
      });
      const sig = await sigRes.json();
      if (!sigRes.ok) {
        throw new Error(sig.error || 'No se pudo autorizar la subida.');
      }

      const formData = new FormData();
      formData.append('file', file);
      formData.append('api_key', sig.apiKey);
      formData.append('timestamp', String(sig.timestamp));
      formData.append('folder', sig.folder);
      if (sig.allowedFormats) {
        formData.append('allowed_formats', sig.allowedFormats);
      }
      formData.append('signature', sig.signature);

      const uploadRes = await fetch(
        `https://api.cloudinary.com/v1_1/${sig.cloudName}/image/upload`,
        { method: 'POST', body: formData }
      );
      const uploaded = await uploadRes.json();
      if (!uploadRes.ok || !uploaded.secure_url) {
        throw new Error(
          uploaded.error?.message || 'Error subiendo a Cloudinary.'
        );
      }

      // Inyectar compresión automática WebP/AVIF y ancho óptimo
      const optimizedUrl = (uploaded.secure_url as string).replace(
        '/upload/',
        '/upload/f_auto,q_auto,w_1200/'
      );
      onChange(optimizedUrl);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error inesperado.');
    } finally {
      setUploading(false);
    }
  }

  return (
    <div className={styles.uploaderWrap}>
      {value ? (
        <div className={styles.coverPreviewCard}>
          <span className={styles.cornerTL} aria-hidden="true" />
          <span className={styles.cornerBR} aria-hidden="true" />

          <div className={styles.coverPreviewFrame}>
            <img src={value} alt="Portada del curso" />
          </div>

          <div className={styles.coverPreviewActions}>
            <label className={ui.btnSmNavy}>
              {uploading ? (
                <>
                  <Loader2 size={13} strokeWidth={2.2} className={ui.spinIcon} />
                  Subiendo...
                </>
              ) : (
                <>
                  <RefreshCw size={13} strokeWidth={2.2} />
                  Cambiar imagen
                </>
              )}
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp,image/avif"
                onChange={handleFile}
                disabled={uploading}
                className={styles.hiddenInput}
              />
            </label>

            <button
              type="button"
              className={ui.btnSmGhost}
              disabled={uploading}
              onClick={() => onChange('')}
            >
              <Trash2 size={13} strokeWidth={2.2} />
              Quitar
            </button>
          </div>
        </div>
      ) : (
        <label
          className={`${styles.dropzone} ${
            uploading ? styles.dropzoneBusy : ''
          }`}
        >
          <span className={styles.cornerTL} aria-hidden="true" />
          <span className={styles.cornerBR} aria-hidden="true" />

          <span className={styles.dropzoneIcon} aria-hidden="true">
            {uploading ? (
              <Loader2 size={22} strokeWidth={2} className={ui.spinIcon} />
            ) : (
              <ImagePlus size={22} strokeWidth={1.9} />
            )}
          </span>

          <strong className={styles.dropzoneTitle}>
            {uploading
              ? 'Optimizando y subiendo a Cloudinary...'
              : 'Haz clic para subir la portada del curso'}
          </strong>

          <small className={styles.dropzoneHint}>
            Recomendado 16:9 (1280×720) · Se comprime automáticamente a WebP.
          </small>

          <input
            type="file"
            accept="image/jpeg,image/png,image/webp,image/avif"
            onChange={handleFile}
            disabled={uploading}
          />
        </label>
      )}

      {error && (
        <div className={styles.uploadStatusErr} role="alert">
          <AlertCircle size={16} strokeWidth={2.2} />
          <span>{error}</span>
        </div>
      )}
    </div>
  );
}