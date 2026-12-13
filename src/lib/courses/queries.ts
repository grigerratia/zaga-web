import { cache } from 'react';
import { createClient as createSupabaseClient } from '@supabase/supabase-js';
import { createAdminClient } from '@/lib/supabase/admin';
import { sanitizeWhatsappNumber } from '@/lib/security';

export interface PublicCourseLesson {
  id: string;
  title: string;
  position: number;
  is_published: boolean;
}

export interface PublicCourseModule {
  id: string;
  title: string;
  description: string | null;
  position: number;
  lessons: PublicCourseLesson[];
}

export interface PublicCourse {
  id: string;
  slug: string;
  title: string;
  subtitle: string | null;
  description: string | null;
  cover_image_url: string | null;
  regular_price: number;
  launch_price: number | null;
  launch_deadline: string | null;
  max_spots: number | null;
  is_published: boolean;
  created_at: string;
  modules: PublicCourseModule[];
}

export const FALLBACK_COURSE_COVER =
  'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=1400&q=85';

function createPublicReadClient() {
  return createSupabaseClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    }
  );
}

export function computeCoursePricing(course: {
  regular_price: number;
  launch_price: number | null;
  launch_deadline: string | null;
}) {
  const isLaunchActive = Boolean(
    course.launch_deadline && new Date(course.launch_deadline) > new Date()
  );
  const regularPrice = Number(course.regular_price ?? 0);
  const effectiveLaunch =
    course.launch_price !== null && course.launch_price !== undefined
      ? Number(course.launch_price)
      : regularPrice;
  const currentPrice = isLaunchActive ? effectiveLaunch : regularPrice;
  const savingsPct =
    regularPrice > currentPrice && regularPrice > 0
      ? Math.round(((regularPrice - currentPrice) / regularPrice) * 100)
      : 0;

  return {
    isLaunchActive,
    currentPrice,
    regularPrice,
    savingsPct,
  };
}

export function normalizeCourseModules(modules: PublicCourseModule[] | null | undefined) {
  return [...(modules ?? [])]
    .sort((a, b) => a.position - b.position)
    .map((m) => ({
      id: m.id,
      title: m.title,
      description: m.description ?? null,
      position: m.position,
      lessonTitles: [...(m.lessons ?? [])]
        .filter((l) => l.is_published)
        .sort((a, b) => a.position - b.position)
        .map((l) => l.title),
    }));
}

export const getPublicSiteSettings = cache(async () => {
  const supabase = createPublicReadClient();
  const { data } = await supabase
    .from('site_settings')
    .select('whatsapp_number, contact_email')
    .eq('id', 1)
    .maybeSingle();

  return {
    whatsapp: sanitizeWhatsappNumber(
      data?.whatsapp_number ?? process.env.NEXT_PUBLIC_WHATSAPP_NUMBER
    ),
    contactEmail: data?.contact_email?.trim() || 'hola@zagaestudio.com',
  };
});

export const getPublishedCourses = cache(async (): Promise<PublicCourse[]> => {
  const supabase = createPublicReadClient();
  const { data, error } = await supabase
    .from('courses')
    .select(`
      id,
      slug,
      title,
      subtitle,
      description,
      cover_image_url,
      regular_price,
      launch_price,
      launch_deadline,
      max_spots,
      is_published,
      created_at,
      modules (
        id,
        title,
        description,
        position,
        lessons ( id, title, position, is_published )
      )
    `)
    .eq('is_published', true)
    .order('created_at', { ascending: true });

  if (error) {
    console.error('[getPublishedCourses error]:', error);
    return [];
  }

  return (data ?? []) as unknown as PublicCourse[];
});

export const getPublishedCourseBySlug = cache(
  async (slug: string): Promise<PublicCourse | null> => {
    const supabase = createPublicReadClient();
    const { data, error } = await supabase
      .from('courses')
      .select(`
        id,
        slug,
        title,
        subtitle,
        description,
        cover_image_url,
        regular_price,
        launch_price,
        launch_deadline,
        max_spots,
        is_published,
        created_at,
        modules (
          id,
          title,
          description,
          position,
          lessons ( id, title, position, is_published )
        )
      `)
      .eq('slug', slug)
      .eq('is_published', true)
      .maybeSingle();

    if (error || !data) return null;
    return data as unknown as PublicCourse;
  }
);

export async function getCourseSpotsRemaining(
  courseId: string,
  maxSpots: number | null
): Promise<number | null> {
  if (typeof maxSpots !== 'number' || maxSpots <= 0) return null;

  const admin = createAdminClient();
  const { count } = await admin
    .from('enrollments')
    .select('id', { count: 'exact', head: true })
    .eq('course_id', courseId)
    .in('status', ['paid', 'active', 'payment_sent']);

  return Math.max(0, maxSpots - (count ?? 0));
}
