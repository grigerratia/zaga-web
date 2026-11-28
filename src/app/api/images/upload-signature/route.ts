import crypto from 'crypto';
import { NextResponse } from 'next/server';
import { requireSuperadmin } from '@/lib/auth/guards';

export async function POST() {
  try {
    await requireSuperadmin();

    const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
    const apiKey = process.env.CLOUDINARY_API_KEY;
    const apiSecret = process.env.CLOUDINARY_API_SECRET;

    if (!cloudName || !apiKey || !apiSecret) {
      return NextResponse.json(
        { error: 'Faltan las variables de Cloudinary en .env.local.' },
        { status: 500 }
      );
    }

    const timestamp = Math.floor(Date.now() / 1000);
    const folder = 'zaga/courses';

    // Firma SHA-1 exigida por Cloudinary (parámetros en orden alfabético)
    const signature = crypto
      .createHash('sha1')
      .update(`folder=${folder}&timestamp=${timestamp}${apiSecret}`)
      .digest('hex');

    return NextResponse.json({
      cloudName,
      apiKey,
      timestamp,
      folder,
      signature,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'No autorizado';
    return NextResponse.json({ error: message }, { status: 403 });
  }
}