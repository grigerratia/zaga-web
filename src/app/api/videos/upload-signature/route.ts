import { NextResponse } from 'next/server';
import { AuthError, requireSuperadmin } from '@/lib/auth/guards';
import { createDirectUploadVideo } from '@/lib/bunny/stream';

export async function POST(request: Request) {
  try {
    await requireSuperadmin('courses');

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        { error: 'Cuerpo JSON inválido.' },
        { status: 400 }
      );
    }

    const rawTitle =
      typeof body === 'object' && body !== null && 'title' in body
        ? (body as { title?: unknown }).title
        : undefined;
    const title = typeof rawTitle === 'string' ? rawTitle.trim() : '';

    if (!title || title.length > 200) {
      return NextResponse.json(
        { error: 'El título del video es obligatorio (máximo 200 caracteres).' },
        { status: 400 }
      );
    }

    const credentials = await createDirectUploadVideo(title);
    return NextResponse.json(credentials, {
      headers: { 'Cache-Control': 'no-store' },
    });
  } catch (error) {
    if (error instanceof AuthError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.status }
      );
    }
    const message =
      error instanceof Error
        ? error.message
        : 'Error generando firma de subida.';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
