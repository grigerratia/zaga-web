import { notFound, redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import {
  getFirstAllowedAdminRoute,
  hasAdminPermission,
  resolveAdminAccess,
  type AdminPermission,
} from '@/lib/auth/permissions';

export class AuthError extends Error {
  status: number;
  constructor(message: string, status: 401 | 403 = 403) {
    super(message);
    this.name = 'AuthError';
    this.status = status;
  }
}

export async function requireSuperadmin(requiredPermission?: AdminPermission) {
  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    throw new AuthError('No autenticado.', 401);
  }

  const { data: profile, error: profileError } = await supabase
    .from('profiles')
    .select('id, email, full_name, role')
    .eq('id', user.id)
    .single();

  if (profileError || profile?.role !== 'superadmin') {
    throw new AuthError('Acceso denegado: se requiere rol Administrador.', 403);
  }

  const access = resolveAdminAccess(user);
  if (requiredPermission && !hasAdminPermission(access, requiredPermission)) {
    throw new AuthError('No tienes permiso para realizar esta acción.', 403);
  }

  return {
    supabase,
    user,
    profile,
    isMaster: access.isMaster,
    permissions: access.permissions,
  };
}

/**
 * Defensa en profundidad para layouts y páginas de Server Components bajo /admin.
 */
export async function requireSuperadminPage(requiredPermission?: AdminPermission) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect('/login?next=/admin');
  }

  const { data: profile } = await supabase
    .from('profiles')
    .select('id, email, full_name, role')
    .eq('id', user.id)
    .single();

  if (profile?.role !== 'superadmin') {
    redirect('/');
  }

  const access = resolveAdminAccess(user);
  if (requiredPermission && !hasAdminPermission(access, requiredPermission)) {
    const fallback = getFirstAllowedAdminRoute(access);
    redirect(fallback);
  }

  return {
    supabase,
    user,
    profile,
    isMaster: access.isMaster,
    permissions: access.permissions,
  };
}

/**
 * Verifica que el usuario autenticado tenga acceso legítimo a un curso específico
 * (ya sea como superadmin o mediante inscripción 'paid' / 'active' en ese curso).
 */
export async function requireCourseAccess(courseSlug: string) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect(`/login?next=${encodeURIComponent(`/curso/aula/${courseSlug}`)}`);
  }

  const [{ data: profile }, { data: course }] = await Promise.all([
    supabase
      .from('profiles')
      .select('id, full_name, email, role')
      .eq('id', user.id)
      .single(),
    supabase
      .from('courses')
      .select('id, slug, title, is_published')
      .eq('slug', courseSlug)
      .maybeSingle(),
  ]);

  if (!course) {
    notFound();
  }

  const isSuperadmin = profile?.role === 'superadmin';

  if (!isSuperadmin) {
    const { data: enrollment } = await supabase
      .from('enrollments')
      .select('id, status')
      .eq('user_id', user.id)
      .eq('course_id', course.id)
      .in('status', ['paid', 'active'])
      .limit(1)
      .maybeSingle();

    if (!enrollment) {
      redirect('/curso/aula');
    }
  }

  return { supabase, user, profile, course, isSuperadmin };
}

/**
 * Verifica acceso a un curso por courseId para Server Actions del Aula Virtual.
 */
export async function hasCourseAccessById(courseId: string): Promise<{
  allowed: boolean;
  userId?: string;
  isSuperadmin?: boolean;
}> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { allowed: false };

  const { data: profile } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .single();

  if (profile?.role === 'superadmin') {
    return { allowed: true, userId: user.id, isSuperadmin: true };
  }

  const { data: enrollment } = await supabase
    .from('enrollments')
    .select('id')
    .eq('user_id', user.id)
    .eq('course_id', courseId)
    .in('status', ['paid', 'active'])
    .limit(1)
    .maybeSingle();

  return {
    allowed: Boolean(enrollment),
    userId: user.id,
    isSuperadmin: false,
  };
}
