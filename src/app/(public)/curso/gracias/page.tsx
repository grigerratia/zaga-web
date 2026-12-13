import type { Metadata } from 'next';
import Link from 'next/link';
import { Check } from 'lucide-react';
import { CourseFlowShell } from '@/components/course/CourseFlowShell';
import styles from '@/components/course/CourseFlow.module.scss';

export const metadata: Metadata = {
  title: 'Registro recibido | ZAGA Estudio Creativo',
  description:
    'Recibimos tu solicitud de inscripción. Revisa los próximos pasos para activar tu acceso al Aula Virtual.',
  robots: { index: false, follow: false },
};

const NEXT_STEPS = [
  {
    num: '1',
    title: 'Validamos tu pago',
    desc: 'Revisamos tu comprobante de WhatsApp a la brevedad.',
  },
  {
    num: '2',
    title: 'Revisa tu correo',
    desc: 'Te llegará un enlace para crear tu contraseña de acceso.',
  },
  {
    num: '3',
    title: 'Entra al Aula Virtual',
    desc: 'Inicia sesión con tu correo y clave para ver las clases.',
  },
];

export default function CourseThanksPage() {
  return (
    <CourseFlowShell
      currentStep={3}
      title="Registro recibido"
      subtitle="Tu cupo está apartado."
      backHref="/"
      backLabel="Volver al inicio"
    >
      <div className={styles.centeredWrap}>
        <div className={styles.mainCard}>
          <div className={styles.thanksTop}>
            <span className={styles.thanksBadge} aria-hidden="true">
              <Check size={20} strokeWidth={2.5} />
            </span>
            <div>
              <h2 className={styles.sectionHeading}>Qué sigue ahora</h2>
              <p className={styles.sectionSub} style={{ marginBottom: 0 }}>
                Activaremos tu acceso apenas validemos el pago.
              </p>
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

          <div className={styles.actionsRow}>
            <Link href="/login" className={styles.primaryBtn}>
              Ir a iniciar sesión
            </Link>
            <Link href="/" className={styles.secondaryBtn}>
              Volver al inicio
            </Link>
          </div>
        </div>
      </div>
    </CourseFlowShell>
  );
}
