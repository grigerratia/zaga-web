import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import {
  ClassroomHubClient,
  type HubCourseItem,
} from '@/components/classroom/ClassroomHubClient';

function getInitials(name: string, email: string) {
  const source = name.trim() || email;
  return source
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? '')
    .join('');
}

export default async function MyCoursesHubPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect('/login?next=/curso/aula');

  const [{ data: profile }, { data: enrollments }, { data: progressRows }] =
    await Promise.all([
      supabase
        .from('profiles')
        .select('full_name, email, role')
        .eq('id', user.id)
        .single(),
      supabase
        .from('enrollments')
        .select('id, course_id, status')
        .eq('user_id', user.id)
        .in('status', ['paid', 'active']),
      supabase
        .from('lesson_progress')
        .select('lesson_id')
        .eq('user_id', user.id)
        .eq('completed', true),
    ]);

  // Promover a 'active' cualquier inscripción que todavía estaba en 'paid'
  const paidIds = (enrollments ?? [])
    .filter((e) => e.status === 'paid')
    .map((e) => e.id);
  if (paidIds.length > 0) {
    const admin = createAdminClient();
    await admin
      .from('enrollments')
      .update({ status: 'active' })
      .in('id', paidIds);
  }

  const isSuperadmin = profile?.role === 'superadmin';
  const enrolledCourseIds = (enrollments ?? []).map((e) => e.course_id);

  let coursesQuery = supabase
    .from('courses')
    .select(`
      id,
      slug,
      title,
      subtitle,
      cover_image_url,
      modules (
        id,
        lessons ( id, is_published )
      )
    `)
    .order('created_at', { ascending: true });

  if (!isSuperadmin) {
    coursesQuery = coursesQuery.in(
      'id',
      enrolledCourseIds.length > 0
        ? enrolledCourseIds
        : ['00000000-0000-0000-0000-000000000000']
    );
  }

  const { data: courses } = await coursesQuery;
  const completedSet = new Set((progressRows ?? []).map((r) => r.lesson_id));

  const displayName = profile?.full_name?.trim() || 'Alumno ZAGA';
  const displayEmail = profile?.email ?? user.email ?? '';

  const courseItems: HubCourseItem[] = (courses ?? []).map((course) => {
    const allLessons = (course.modules ?? []).flatMap((m) =>
      (m.lessons ?? []).filter((l) => l.is_published)
    );
    const doneCount = allLessons.filter((l) => completedSet.has(l.id)).length;
    const totalCount = allLessons.length;
    const pct =
      totalCount > 0 ? Math.round((doneCount / totalCount) * 100) : 0;

    return {
      id: course.id,
      slug: course.slug,
      title: course.title,
      subtitle: course.subtitle,
      coverImageUrl: course.cover_image_url,
      doneCount,
      totalCount,
      pct,
    };
  });

  return (
    <ClassroomHubClient
      displayName={displayName}
      displayEmail={displayEmail}
      initials={getInitials(displayName, displayEmail)}
      isSuperadmin={isSuperadmin}
      courses={courseItems}
    />
  );
}