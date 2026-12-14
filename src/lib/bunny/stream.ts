import crypto from 'crypto';
import { isUuid } from '@/lib/security';

function getBunnyConfig() {
  const libraryId = process.env.BUNNY_STREAM_LIBRARY_ID?.trim();
  const apiKey = process.env.BUNNY_STREAM_API_KEY?.trim();
  const tokenKey = process.env.BUNNY_STREAM_TOKEN_KEY?.trim();

  if (!libraryId || !apiKey) {
    throw new Error('Falta configurar las credenciales de Bunny Stream.');
  }

  return { libraryId, apiKey, tokenKey };
}

export interface BunnyUploadCredentials {
  videoId: string;
  libraryId: string;
  expirationTime: number;
  signature: string;
}

export interface BunnyLibraryVideo {
  guid: string;
  title: string;
  length: number;
  status: number;
  availableResolutions: string;
  dateUploaded: string;
}

/**
 * Lista los videos existentes en la librería de Bunny Stream (más recientes primero).
 */
export async function listBunnyVideos(): Promise<BunnyLibraryVideo[]> {
  const { libraryId, apiKey } = getBunnyConfig();

  const res = await fetch(
    `https://video.bunnycdn.com/library/${encodeURIComponent(libraryId)}/videos?page=1&itemsPerPage=50`,
    {
      headers: { AccessKey: apiKey },
      cache: 'no-store',
      signal: AbortSignal.timeout(15000),
    }
  );

  if (!res.ok) {
    throw new Error('No se pudo consultar la biblioteca de Bunny Stream.');
  }

  const data = (await res.json()) as {
    items?: Array<{
      guid?: string;
      title?: string;
      length?: number;
      status?: number;
      availableResolutions?: string;
      dateUploaded?: string;
    }>;
  };

  return (data.items ?? [])
    .filter((v): v is Required<Pick<BunnyLibraryVideo, 'guid'>> & typeof v =>
      Boolean(v.guid && isUuid(v.guid))
    )
    .map((v) => ({
      guid: v.guid,
      title: v.title?.trim() || 'Video sin título',
      length: Number(v.length ?? 0),
      status: Number(v.status ?? 0),
      availableResolutions: v.availableResolutions ?? '',
      dateUploaded: v.dateUploaded ?? '',
    }))
    .sort(
      (a, b) =>
        new Date(b.dateUploaded || 0).getTime() -
        new Date(a.dateUploaded || 0).getTime()
    );
}

/**
 * 1. Crea el slot de video en Bunny y devuelve la firma temporal
 *    para que el navegador suba el archivo pesado directamente vía TUS.
 */
export async function createDirectUploadVideo(
  title: string
): Promise<BunnyUploadCredentials> {
  const { libraryId, apiKey } = getBunnyConfig();

  const res = await fetch(
    `https://video.bunnycdn.com/library/${encodeURIComponent(libraryId)}/videos`,
    {
      method: 'POST',
      headers: {
        AccessKey: apiKey,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ title }),
      signal: AbortSignal.timeout(15000),
    }
  );

  if (!res.ok) {
    const errorText = await res.text().catch(() => '');
    console.error('[Bunny createVideo error]:', res.status, errorText);
    throw new Error('No se pudo preparar la subida del video en Bunny Stream.');
  }

  const data = (await res.json()) as { guid?: string };
  if (!data.guid || !isUuid(data.guid)) {
    throw new Error('Respuesta inesperada de Bunny Stream.');
  }

  const videoId = data.guid;
  const expirationTime = Math.floor(Date.now() / 1000) + 3600; // 1 hora para subir

  const signature = crypto
    .createHash('sha256')
    .update(`${libraryId}${apiKey}${expirationTime}${videoId}`)
    .digest('hex');

  return {
    videoId,
    libraryId,
    expirationTime,
    signature,
  };
}

/**
 * 2. Elimina un video en Bunny si el Superadmin borra la clase.
 */
export async function deleteBunnyVideo(videoId: string): Promise<void> {
  if (!isUuid(videoId)) {
    throw new Error('Identificador de video inválido.');
  }

  const { libraryId, apiKey } = getBunnyConfig();

  const res = await fetch(
    `https://video.bunnycdn.com/library/${encodeURIComponent(libraryId)}/videos/${encodeURIComponent(videoId)}`,
    {
      method: 'DELETE',
      headers: { AccessKey: apiKey },
      signal: AbortSignal.timeout(15000),
    }
  );

  if (!res.ok && res.status !== 404) {
    throw new Error(`No se pudo eliminar el video ${videoId} en Bunny`);
  }
}

/**
 * 3. Genera la URL firmada del reproductor embebido para el Aula Virtual.
 */
export function getSignedEmbedUrl(
  videoId: string,
  expiresInSeconds = 7200
): string | null {
  if (!isUuid(videoId)) return null;

  const libraryId = process.env.BUNNY_STREAM_LIBRARY_ID?.trim();
  const tokenKey = process.env.BUNNY_STREAM_TOKEN_KEY?.trim();
  if (!libraryId || !tokenKey) {
    console.error('[Bunny embed error]: Faltan BUNNY_STREAM_LIBRARY_ID o BUNNY_STREAM_TOKEN_KEY.');
    return null;
  }

  const expires = Math.floor(Date.now() / 1000) + expiresInSeconds;
  const token = crypto
    .createHash('sha256')
    .update(`${tokenKey}${videoId}${expires}`)
    .digest('hex');

  return `https://iframe.mediadelivery.net/embed/${encodeURIComponent(libraryId)}/${encodeURIComponent(videoId)}?token=${token}&expires=${expires}&autoplay=false&preload=true&responsive=true`;
}

/**
 * 4. Obtiene los metadatos de un video específico en Bunny Stream para vista previa en Admin.
 */
export async function getBunnyVideoDetails(
  videoId: string
): Promise<BunnyLibraryVideo | null> {
  if (!isUuid(videoId)) return null;

  try {
    const { libraryId, apiKey } = getBunnyConfig();
    const res = await fetch(
      `https://video.bunnycdn.com/library/${encodeURIComponent(libraryId)}/videos/${encodeURIComponent(videoId)}`,
      {
        headers: { AccessKey: apiKey },
        cache: 'no-store',
        signal: AbortSignal.timeout(10000),
      }
    );

    if (!res.ok) return null;

    const v = (await res.json()) as {
      guid?: string;
      title?: string;
      length?: number;
      status?: number;
      availableResolutions?: string;
      dateUploaded?: string;
    };

    if (!v.guid || !isUuid(v.guid)) return null;

    return {
      guid: v.guid,
      title: v.title?.trim() || 'Video sin título',
      length: Number(v.length ?? 0),
      status: Number(v.status ?? 0),
      availableResolutions: v.availableResolutions ?? '',
      dateUploaded: v.dateUploaded ?? '',
    };
  } catch {
    return null;
  }
}
