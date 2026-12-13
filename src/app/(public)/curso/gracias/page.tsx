import type { Metadata } from 'next';
import { Check } from 'lucide-react';
import { CourseFlowShell } from '@/components/course/CourseFlowShell';
import { KineticButton } from '@/components/ui/KineticButton';
import styles from '@/components/course/CourseFlow.module.scss';

export const metadata: Metadata = {
  title: 'Registro recibido | ZAGA Estudio Creativo',
  description:
    'Recibimos tu solicitud de inscripción. Revisa los próximos pasos para activar tu acceso al Aula Virtual.',
  robots: { index: false, follow: false },
};

const NEXT_STEPS = [
  {
    num: '01',
    title: 'Verificación de comprobante',
    desc: 'Nuestro equipo valida tu pago recibido por WhatsApp en el menor tiempo posible.',
  },
  {
    num: '02',
    title: 'Correo con enlace personal',
    desc: 'Te llegará un correo automático para crear tu contraseña segura y activar tu cuenta.',
  },
  {
    num: '03',
    title: 'Acceso inmediato al Aula Virtual',
    desc: 'Entras con tu correo y clave a todos los módulos, plantillas en Notion y evaluaciones.',
  },
];

export default function CourseThanksPage() {
  return (
    <CourseFlowShell
      currentStep={3}
      kicker="Paso 03 · Confirmación"
      title="Registro recibido"
      summary="Tu cupo ya quedó apartado. En cuanto validemos tu comprobante activaremos tu acceso al Aula Virtual de ZAGA."
      backHref="/"
      backLabel="Volver al inicio"
    >
      <div className={styles.centeredWrap}>
        <div className={styles.mainCard}>
          <span className={styles.cornerTL} aria-hidden="true" />
          <span className={styles.cornerBR} aria-hidden="true" />

          <div className={styles.thanksTop}>
            <span className={styles.thanksBadge} aria-hidden="true">
              <Check size={22} strokeWidth={2.4} />
            </span>
            <div>
              <span className={styles.cardKicker} style={{ marginBottom: 0 }}>
                Solicitud confirmada
              </span>
              <h2 className={styles.cardTitle} style={{ marginBottom: 0 }}>
                ¿Qué sigue ahora<span className={styles.accentDot}>?</span>
              </h2>
            </div>
          </div>

          <ol className={styles.nextStepsList}>
            {NEXT_STEPS.map((item) => (
              <li key={item.num} className={styles.nextStepRow}>
                <span className={styles.nextStepNum}>{item.num}</span>
                <div>
                  <strong>{item.title}</strong>
                  <p>{item.desc}</p>
                </div>
              </li>
            ))}
          </ol>

          <div className={styles.thanksActions}>
            <KineticButton
              href="/login"
              label="Ir al Aula Virtual"
              variant="fuchsia"
            />
            <KineticButton href="/" label="Volver al inicio" variant="navy" />
          </div>
        </div>
      </div>
    </CourseFlowShell>
  );
}