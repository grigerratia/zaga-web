import { notFound, redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { KineticButton } from '@/components/ui/KineticButton';
import styles from '@/components/classroom/ClassroomShell.module.scss';

export default async function CourseIndexPage({
  params,
}: {
  params: Promise<{ courseSlug: string }>;
}) {
  const { courseSlug } = await params;
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect(`/login?next=/curso/aula/${courseSlug}`);

  const [{ data: course }, { data: progressRows }] = await Promise.all([
    supabase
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
      .eq('slug', courseSlug)
      .single(),
    supabase
      .from('lesson_progress')
      .select('lesson_id')
      .eq('user_id', user.id)
      .eq('completed', true),
  ]);

  if (!course) notFound();

  const sortedLessons = [...(course.modules ?? [])]
    .sort((a, b) => a.position - b.position)
    .flatMap((mod) =>
      [...(mod.lessons ?? [])]
        .filter((l) => l.is_published)
        .sort((a, b) => a.position - b.position)
    );

  if (sortedLessons.length > 0) {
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