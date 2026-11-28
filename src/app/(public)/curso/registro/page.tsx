import type { Metadata } from 'next';
import { Check } from 'lucide-react';
import { createClient } from '@/lib/supabase/server';
import { CourseFlowShell } from '@/components/course/CourseFlowShell';
import { RegistrationForm } from '@/components/public/RegistrationForm';
import { KineticButton } from '@/components/ui/KineticButton';
import styles from '@/components/course/CourseFlow.module.scss';

export const metadata: Metadata = {
  title: 'Inscripción al curso | ZAGA Estudio Creativo',
  description:
    'Reserva tu cupo en el curso de gestión de redes sociales con IA de ZAGA Estudio Creativo.',
};

const INCLUDES = [
  'Acceso vitalicio a todos los módulos grabados',
  'Plantillas operativas listas para usar en Notion',
  'Biblioteca de prompts editoriales y visuales',
  'Actualizaciones futuras sin pagos adicionales',
];

export default async function CourseRegistrationPage() {
  const supabase = await createClient();

  const { data: course } = await supabase
    .from('courses')
    .select('id, title, regular_price, launch_price, launch_deadline')
    .eq('is_published', true)
    .order('created_at', { ascending: true })
    .limit(1)
    .single();

  if (!course) {
    return (
      <CourseFlowShell
        currentStep={1}
        kicker="Curso IA · ZAGA"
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

  const isLaunchActive = Boolean(
    course.launch_deadline && new Date(course.launch_deadline) > new Date()
  );
  const currentPrice = Number(
    isLaunchActive ? course.launch_price : course.regular_price
  );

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
                ${currentPrice}
                <span className={styles.priceCurrency}>USD</span>
              </span>
              {isLaunchActive && (
                <span className={styles.priceOld}>
                  ${course.regular_price} USD
                </span>
              )}
            </div>

            {isLaunchActive && (
              <span className={styles.launchBadge}>Precio de lanzamiento</span>
            )}

            <span className={styles.priceCaption}>
              Pago único · Acceso de por vida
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