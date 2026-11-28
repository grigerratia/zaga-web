import crypto from 'crypto';

const LIBRARY_ID = process.env.BUNNY_STREAM_LIBRARY_ID!;
const API_KEY = process.env.BUNNY_STREAM_API_KEY!;
const TOKEN_KEY = process.env.BUNNY_STREAM_TOKEN_KEY!;

export interface BunnyUploadCredentials {
  videoId: string;
  libraryId: string;
  expirationTime: number;
  signature: string;
}

/**
 * 1. Crea el slot de video en Bunny y devuelve la firma temporal
 *    para que el navegador suba el archivo pesado directamente vía TUS.
 */
export async function createDirectUploadVideo(
  title: string
): Promise<BunnyUploadCredentials> {
  const res = await fetch(
    `https://video.bunnycdn.com/library/${LIBRARY_ID}/videos`,
    {
      method: 'POST',
      headers: {
        AccessKey: API_KEY,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ title }),
    }
  );

  if (!res.ok) {
    const errorText = await res.text();
    throw new Error(`Error creando video en Bunny Stream: ${errorText}`);
  }

  const data = (await res.json()) as { guid: string };
  const videoId = data.guid;
  const expirationTime = Math.floor(Date.now() / 1000) + 3600; // 1 hora para subir

  const signature = crypto
    .createHash('sha256')
    .update(`${LIBRARY_ID}${API_KEY}${expirationTime}${videoId}`)
    .digest('hex');

  return {
    videoId,
    libraryId: LIBRARY_ID,
    expirationTime,
    signature,
  };
}

/**
 * 2. Elimina un video en Bunny si el Superadmin borra la clase.
 */
export async function deleteBunnyVideo(videoId: string): Promise<void> {
  const res = await fetch(
    `https://video.bunnycdn.com/library/${LIBRARY_ID}/videos/${videoId}`,
    {
      method: 'DELETE',
      headers: { AccessKey: API_KEY },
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
): string {
  const expires = Math.floor(Date.now() / 1000) + expiresInSeconds;
  const token = crypto
    .createHash('sha256')
    .update(`${TOKEN_KEY}${videoId}${expires}`)
    .digest('hex');

  return `https://iframe.mediadelivery.net/embed/${LIBRARY_ID}/${videoId}?token=${token}&expires=${expires}&autoplay=false&preload=true&responsive=true`;
}