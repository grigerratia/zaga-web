import { NextResponse } from 'next/server';
import { requireSuperadmin } from '@/lib/auth/guards';
import { createDirectUploadVideo } from '@/lib/bunny/stream';

export async function POST(request: Request) {
  try {
    await requireSuperadmin();

    const body = (await request.json()) as { title?: string };
    const title = body.title?.trim();

    if (!title) {
      return NextResponse.json(
        { error: 'El título del video es obligatorio.' },
        { status: 400 }
      );
    }

    const credentials = await createDirectUploadVideo(title);
    return NextResponse.json(credentials);
  } catch (error) {
    const message =
      error instanceof Error ? error.message : 'Error generando firma de subida';
    const status = message.includes('Acceso denegado') || message.includes('No autenticado')
      ? 403
      : 500;
    return NextResponse.json({ error: message }, { status });
  }
}