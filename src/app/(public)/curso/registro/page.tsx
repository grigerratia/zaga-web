import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import {
  getPublishedCourseBySlug,
  getPublishedCourses,
} from '@/lib/courses/queries';
import { CourseFlowShell } from '@/components/course/CourseFlowShell';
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
      title="Inscripciones cerradas"
      subtitle="No hay cursos disponibles en este momento."
    >
      <div className={styles.centeredWrap}>
        <div className={styles.mainCard}>
          <h2 className={styles.sectionHeading}>Lista de espera</h2>
          <p className={styles.sectionSub}>
            Escríbenos para avisarte apenas abramos nuevos cupos.
          </p>
          <Link href="/contacto?servicio=curso-ia" className={styles.primaryBtn}>
            Ir a contacto
          </Link>
        </div>
      </div>
    </CourseFlowShell>
  );
}
