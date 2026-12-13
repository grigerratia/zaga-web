import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import {
  getPublishedCourseBySlug,
  getPublishedCourses,
} from '@/lib/courses/queries';
import { CourseFlowShell } from '@/components/course/CourseFlowShell';
import { KineticButton } from '@/components/ui/KineticButton';
import styles from '@/components/course/CourseFlow.module.scss';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Inscripción al curso | ZAGA Estudio Creativo',
  description:
    'Reserva tu cupo en los programas de formación de ZAGA Estudio Creativo.',
};

export default async function CourseRegistrationIndexPage({
  searchParams,
}: {
  searchParams: Promise<{ curso?: string | string[] | undefined }>;
}) {
  const { curso } = await searchParams;
  const requestedSlug = Array.isArray(curso) ? curso[0] : curso;

  if (requestedSlug) {
    const matched = await getPublishedCourseBySlug(requestedSlug);
    if (matched) {
      redirect(`/curso/${matched.slug}/registro`);
    }
  }

  const courses = await getPublishedCourses();

  if (courses.length === 1) {
    redirect(`/curso/${courses[0].slug}/registro`);
  }

  if (courses.length > 1) {
    redirect('/curso');
  }

  return (
    <CourseFlowShell
      currentStep={1}
      kicker="Academia · ZAGA"
      title="Inscripciones cerradas"
      summary="No hay cursos publicados en este momento. Escríbenos si quieres entrar en lista de espera para la próxima apertura."
    >
      <div className={styles.centeredWrap}>
        <div className={styles.mainCard}>
          <span className={styles.cornerTL} aria-hidden="true" />
          <span className={styles.cornerBR} aria-hidden="true" />
          <span className={styles.cardKicker}>Lista de espera</span>
          <h2 className={styles.cardTitle}>
            Próxima edición en preparación
            <span className={styles.accentDot}>.</span>
          </h2>
          <p className={styles.cardSub}>
            Déjanos tus datos en contacto y te avisamos apenas abramos nuevos
            cupos.
          </p>
          <KineticButton
            href="/contacto?servicio=curso-ia"
            label="Ir a contacto"
            variant="fuchsia"
          />
        </div>
      </div>
    </CourseFlowShell>
  );
}
