import { createServerClient } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';

function redirectWithCookies(
  target: URL,
  sourceResponse: NextResponse
): NextResponse {
  const redirectRes = NextResponse.redirect(target);
  sourceResponse.cookies.getAll().forEach((cookie) => {
    redirectRes.cookies.set(cookie);
  });
  return redirectRes;
}

export async function proxy(request: NextRequest) {
  let supabaseResponse = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value)
          );
          supabaseResponse = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          );
        },
      },
    }
  );

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const pathname = request.nextUrl.pathname;
  const fullPath = `${pathname}${request.nextUrl.search}`;

  // 1. Proteger panel Superadmin
  if (pathname.startsWith('/admin')) {
    if (!user) {
      const loginUrl = new URL('/login', request.url);
      loginUrl.searchParams.set('next', fullPath);
      return redirectWithCookies(loginUrl, supabaseResponse);
    }

    const { data: profile } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', user.id)
      .single();

    if (profile?.role !== 'superadmin') {
      return redirectWithCookies(new URL('/', request.url), supabaseResponse);
    }
  }

  // 2. Proteger Aula Virtual (/curso/aula y /curso/aula/[courseSlug]/*)
  if (pathname.startsWith('/curso/aula')) {
    if (!user) {
      const loginUrl = new URL('/login', request.url);
      loginUrl.searchParams.set('next', fullPath);
      return redirectWithCookies(loginUrl, supabaseResponse);
    }

    const { data: profile } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', user.id)
      .single();

    if (profile?.role !== 'superadmin') {
      const segments = pathname.split('/').filter(Boolean);
      // segments: ['curso', 'aula', '<courseSlug>?', ...]
      const requestedSlug = segments.length >= 3 ? segments[2] : null;

      if (requestedSlug) {
        const { data: course } = await supabase
          .from('courses')
          .select('id')
          .eq('slug', requestedSlug)
          .maybeSingle();

        if (!course) {
          return redirectWithCookies(
            new URL('/curso/aula', request.url),
            supabaseResponse
          );
        }

        const { data: courseEnrollment } = await supabase
          .from('enrollments')
          .select('id')
          .eq('user_id', user.id)
          .eq('course_id', course.id)
          .in('status', ['paid', 'active'])
          .limit(1)
          .maybeSingle();

        if (!courseEnrollment) {
          return redirectWithCookies(
            new URL('/curso/aula', request.url),
            supabaseResponse
          );
        }
      } else {
        const { data: anyEnrollment } = await supabase
          .from('enrollments')
          .select('id')
          .eq('user_id', user.id)
          .in('status', ['paid', 'active'])
          .limit(1)
          .maybeSingle();

        if (!anyEnrollment) {
          return redirectWithCookies(
            new URL('/curso', request.url),
            supabaseResponse
          );
        }
      }
    }
  }

  return supabaseResponse;
}

export const config = {
  matcher: ['/admin/:path*', '/curso/aula/:path*'],
};
