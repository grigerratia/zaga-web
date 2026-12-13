import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Check } from 'lucide-react';
import {
  computeCoursePricing,
  getCourseSpotsRemaining,
  getPublishedCourseBySlug,
} from '@/lib/courses/queries';
import { CourseFlowShell } from '@/components/course/CourseFlowShell';
import { RegistrationForm } from '@/components/public/RegistrationForm';
import { KineticButton } from '@/components/ui/KineticButton';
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
    description: `Reserva tu cupo en ${course.title} de ZAGA Estudio Creativo.`,
  };
}

const INCLUDES = [
  'Acceso vitalicio a todos los módulos grabados',
  'Plantillas operativas listas para usar en Notion',
  'Material descargable y recursos prácticos',
  'Actualizaciones futuras sin pagos adicionales',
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
        kicker="Academia · ZAGA"
        title="Cupos completos"
        summary={`Los cupos de esta edición para "${course.title}" se han completado. Déjanos tus datos para avisarte en la próxima apertura.`}
        backHref={`/curso/${course.slug}`}
        backLabel="Volver al curso"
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

  return (
    <CourseFlowShell
      currentStep={1}
      kicker="Paso 01 · Inscripción"
      title="Reserva tu cupo"
      summary={
        <>
          Completa tus datos para registrarte en <strong>{course.title}</strong>{' '}
          y ver las instrucciones de pago en el siguiente paso.
        </>
      }
      backHref={`/curso/${course.slug}`}
      backLabel="Volver al curso"
    >
      <div className={styles.splitGrid}>
        <div className={styles.mainCard}>
          <span className={styles.cornerTL} aria-hidden="true" />
          <span className={styles.cornerBR} aria-hidden="true" />

          <span className={styles.cardKicker}>Datos del estudiante</span>
          <h2 className={styles.cardTitle}>
            Tu registro<span className={styles.accentDot}>.</span>
          </h2>
          <p className={styles.cardSub}>
            Usaremos este correo para enviarte tu enlace de activación al Aula
            Virtual.
          </p>

          <RegistrationForm courseId={course.id} />
        </div>

        <aside className={styles.summaryAside} aria-label="Resumen del curso">
          <span className={styles.summaryKicker}>Resumen de inscripción</span>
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
              Pago único · Acceso de por vida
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
