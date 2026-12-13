import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { resolveRequestOrigin } from '@/lib/security';

export async function POST(request: Request) {
  const supabase = await createClient();
  const { error } = await supabase.auth.signOut();
  if (error) {
    console.warn('[auth/signout error]:', error.message);
  }
  const origin = resolveRequestOrigin(request);
  return NextResponse.redirect(new URL('/login', origin), { status: 303 });
}
