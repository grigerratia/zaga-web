import { notFound } from 'next/navigation';
import { requireCourseAccess } from '@/lib/auth/guards';
import {
  CoursePlayerShell,
  type PlayerModuleNav,
} from '@/components/classroom/CoursePlayerShell';

function getInitials(name: string, email: string) {
  const source = name.trim() || email;
  return source
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? '')
    .join('');
}

export default async function CoursePlayerLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ courseSlug: string }>;
}) {
  const { courseSlug } = await params;
  const { supabase, user, profile, course: verifiedCourse } =
    await requireCourseAccess(courseSlug);

  const { data: course } = await supabase
    .from('courses')
    .select(`
      id,
      slug,
      title,
      modules (
        id,
        title,
        position,
        lessons ( id, title, position, is_published ),
        quizzes ( id, title, is_published )
      )
    `)
    .eq('id', verifiedCourse.id)
    .single();

  if (!course) notFound();

  const sortedModules: PlayerModuleNav[] = [...(course.modules ?? [])]
    .sort((a, b) => a.position - b.position)
    .map((mod) => ({
      id: mod.id,
      title: mod.title,
      position: mod.position,
      lessons: [...(mod.lessons ?? [])]
        .filter((l) => l.is_published)
        .sort((a, b) => a.position - b.position)
        .map((l) => ({ id: l.id, title: l.title })),
      quizzes: [...(mod.quizzes ?? [])]
        .filter((q) => q.is_published)
        .sort((a, b) => a.title.localeCompare(b.title))
        .map((q) => ({ id: q.id, title: q.title })),
    }));

  const allLessons = sortedModules.flatMap((m) => m.lessons);
  const allLessonIds = allLessons.map((l) => l.id);
  const allQuizIds = sortedModules.flatMap((m) => m.quizzes.map((q) => q.id));

  const [{ data: progressRows }, { data: passedQuizRows }] = await Promise.all([
    allLessonIds.length > 0
      ? supabase
          .from('lesson_progress')
          .select('lesson_id')
          .eq('user_id', user.id)
          .eq('completed', true)
          .in('lesson_id', allLessonIds)
      : Promise.resolve({ data: [] }),
    allQuizIds.length > 0
      ? supabase
          .from('quiz_attempts')
          .select('quiz_id')
          .eq('user_id', user.id)
          .eq('passed', true)
          .in('quiz_id', allQuizIds)
      : Promise.resolve({ data: [] }),
  ]);

  const completedIds = (progressRows ?? []).map((r) => r.lesson_id);
  const completedSet = new Set(completedIds);
  const passedQuizIds = Array.from(
    new Set((passedQuizRows ?? []).map((r) => r.quiz_id))
  );

  const completedCount = allLessons.filter((l) => completedSet.has(l.id)).length;
  const progressPct =
    allLessons.length > 0
      ? Math.round((completedCount / allLessons.length) * 100)
      : 0;

  const displayName = profile?.full_name?.trim() || 'Alumno';
  const displayEmail = profile?.email ?? user.email ?? '';

  return (
    <CoursePlayerShell
      courseSlug={course.slug}
      courseTitle={course.title}
      displayName={displayName}
      initials={getInitials(displayName, displayEmail)}
      progressPct={progressPct}
      completedCount={completedCount}
      totalLessons={allLessons.length}
      completedLessonIds={completedIds}
      passedQuizIds={passedQuizIds}
      modules={sortedModules}
    >
      {children}
    </CoursePlayerShell>
  );
}
