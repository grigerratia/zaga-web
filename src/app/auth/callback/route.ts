import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { resolveRequestOrigin, sanitizeRedirectPath } from '@/lib/security';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const origin = resolveRequestOrigin(request);
  const code = searchParams.get('code');
  const next = sanitizeRedirectPath(searchParams.get('next'), '/curso/aula');

  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      return NextResponse.redirect(new URL(next, origin));
    }
  }

  return NextResponse.redirect(new URL('/login?error=enlace-invalido', origin));
}
