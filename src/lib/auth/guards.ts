import { createClient } from '@/lib/supabase/server';

export async function requireSuperadmin() {
  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    throw new Error('No autenticado.');
  }

  const { data: profile, error: profileError } = await supabase
    .from('profiles')
    .select('id, email, full_name, role')
    .eq('id', user.id)
    .single();

  if (profileError || profile?.role !== 'superadmin') {
    throw new Error('Acceso denegado: se requiere rol Superadmin.');
  }

  return { supabase, user, profile };
}