import { notFound, redirect } from 'next/navigation';
import { requireCourseAccess } from '@/lib/auth/guards';
import { KineticButton } from '@/components/ui/KineticButton';
import styles from '@/components/classroom/ClassroomShell.module.scss';

export default async function CourseIndexPage({
  params,
}: {
  params: Promise<{ courseSlug: string }>;
}) {
  const { courseSlug } = await params;
  const { supabase, user, course: verifiedCourse } =
    await requireCourseAccess(courseSlug);

  const { data: course } = await supabase
    .from('courses')
    .select(`
      id,
      slug,
      title,
      modules (
        id,
        position,
        lessons ( id, position, is_published )
      )
    `)
    .eq('id', verifiedCourse.id)
    .single();

  if (!course) notFound();

  const sortedLessons = [...(course.modules ?? [])]
    .sort((a, b) => a.position - b.position)
    .flatMap((mod) =>
      [...(mod.lessons ?? [])]
        .filter((l) => l.is_published)
        .sort((a, b) => a.position - b.position)
    );

  if (sortedLessons.length > 0) {
    const lessonIds = sortedLessons.map((l) => l.id);
    const { data: progressRows } = await supabase
      .from('lesson_progress')
      .select('lesson_id')
      .eq('user_id', user.id)
      .eq('completed', true)
      .in('lesson_id', lessonIds);

    const completedSet = new Set((progressRows ?? []).map((r) => r.lesson_id));
    const nextLesson =
      sortedLessons.find((l) => !completedSet.has(l.id)) ?? sortedLessons[0];

    redirect(`/curso/aula/${course.slug}/clase/${nextLesson.id}`);
  }

  return (
    <div className={styles.emptyStateCard}>
      <span className={styles.cornerTL} aria-hidden="true" />
      <span className={styles.cornerBR} aria-hidden="true" />
      <h2>Contenido en preparación</h2>
      <p>
        Este curso aún no tiene clases publicadas. Muy pronto verás los módulos
        disponibles aquí.
      </p>
      <KineticButton
        href="/curso/aula"
        label="Volver a mis cursos"
        variant="navy"
      />
    </div>
  );
}
