import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Check } from 'lucide-react';
import {
  computeCoursePricing,
  getCourseSpotsRemaining,
  getPublishedCourseBySlug,
} from '@/lib/courses/queries';
import { CourseFlowShell } from '@/components/course/CourseFlowShell';
import { RegistrationForm } from '@/components/public/RegistrationForm';
import styles from '@/components/course/CourseFlow.module.scss';

export const dynamic = 'force-dynamic';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const course = await getPublishedCourseBySlug(slug);

  if (!course) {
    return { title: 'Inscripción | ZAGA Estudio Creativo' };
  }

  return {
    title: `Inscripción: ${course.title} | ZAGA Estudio Creativo`,
    description: `Inscríbete en ${course.title} de ZAGA Estudio Creativo.`,
  };
}

const INCLUDES = [
  'Clases grabadas con acceso de por vida',
  'Plantillas y recursos descargables',
  'Actualizaciones incluidas',
];

export default async function CourseSlugRegistrationPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const course = await getPublishedCourseBySlug(slug);

  if (!course) {
    notFound();
  }

  const pricing = computeCoursePricing(course);
  const spotsRemaining = await getCourseSpotsRemaining(
    course.id,
    course.max_spots
  );

  if (spotsRemaining !== null && spotsRemaining <= 0) {
    return (
      <CourseFlowShell
        currentStep={1}
        title="Cupos completos"
        subtitle={`Los cupos de esta edición para "${course.title}" se agotaron.`}
        backHref={`/curso/${course.slug}`}
        backLabel="Volver al curso"
      >
        <div className={styles.centeredWrap}>
          <div className={styles.mainCard}>
            <h2 className={styles.sectionHeading}>Lista de espera</h2>
            <p className={styles.sectionSub}>
              Déjanos tus datos y te avisamos cuando abramos nuevos cupos.
            </p>
            <Link href="/contacto?servicio=curso-ia" className={styles.primaryBtn}>
              Ir a contacto
            </Link>
          </div>
        </div>
      </CourseFlowShell>
    );
  }

  return (
    <CourseFlowShell
      currentStep={1}
      title="Inscripción"
      subtitle={
        <>
          Completa tus datos para ver las instrucciones de pago de{' '}
          <strong>{course.title}</strong>.
        </>
      }
      backHref={`/curso/${course.slug}`}
      backLabel="Volver al curso"
    >
      <div className={styles.splitGrid}>
        <div className={styles.mainCard}>
          <h2 className={styles.sectionHeading}>Tus datos</h2>
          <p className={styles.sectionSub}>
            A este correo enviaremos tu acceso al Aula Virtual.
          </p>

          <RegistrationForm courseId={course.id} />
        </div>

        <aside className={styles.summaryAside} aria-label="Resumen del curso">
          <span className={styles.summaryLabel}>Resumen</span>
          <h3 className={styles.summaryCourseTitle}>{course.title}</h3>

          <div className={styles.priceBlock}>
            <div className={styles.priceRow}>
              <span className={styles.priceCurrent}>
                ${pricing.currentPrice}
                <span className={styles.priceCurrency}>USD</span>
              </span>
              {pricing.regularPrice > pricing.currentPrice && (
                <span className={styles.priceOld}>
                  ${pricing.regularPrice} USD
                </span>
              )}
            </div>

            {pricing.isLaunchActive && (
              <span className={styles.launchBadge}>Precio de lanzamiento</span>
            )}

            <span className={styles.priceCaption}>
              Pago único · Acceso vitalicio
              {spotsRemaining !== null ? ` · Quedan ${spotsRemaining} cupos` : ''}
            </span>
          </div>

          <ul className={styles.summaryList}>
            {INCLUDES.map((item) => (
              <li key={item}>
                <Check size={15} strokeWidth={2.4} aria-hidden="true" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </aside>
      </div>
    </CourseFlowShell>
  );
}
