import crypto from 'crypto';
import { NextResponse } from 'next/server';
import { AuthError, requireSuperadmin } from '@/lib/auth/guards';

export async function POST() {
  try {
    await requireSuperadmin('courses');

    const cloudName = process.env.CLOUDINARY_CLOUD_NAME?.trim();
    const apiKey = process.env.CLOUDINARY_API_KEY?.trim();
    const apiSecret = process.env.CLOUDINARY_API_SECRET?.trim();

    if (!cloudName || !apiKey || !apiSecret) {
      return NextResponse.json(
        { error: 'Servicio de imágenes no configurado en el servidor.' },
        { status: 500 }
      );
    }

    const timestamp = Math.floor(Date.now() / 1000);
    const folder = 'zaga/courses';
    const allowedFormats = 'jpg,jpeg,png,webp,avif';

    // Firma SHA-1 exigida por Cloudinary (parámetros en orden alfabético estricto)
    const signature = crypto
      .createHash('sha1')
      .update(
        `allowed_formats=${allowedFormats}&folder=${folder}&timestamp=${timestamp}${apiSecret}`
      )
      .digest('hex');

    return NextResponse.json(
      {
        cloudName,
        apiKey,
        timestamp,
        folder,
        allowedFormats,
        signature,
      },
      { headers: { 'Cache-Control': 'no-store' } }
    );
  } catch (error) {
    if (error instanceof AuthError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.status }
      );
    }
    return NextResponse.json(
      { error: 'Error generando firma de imagen.' },
      { status: 500 }
    );
  }
}
