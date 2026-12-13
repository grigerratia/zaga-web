import type { Metadata } from 'next';
import Link from 'next/link';
import { ShieldCheck } from 'lucide-react';
import { createAdminClient } from '@/lib/supabase/admin';
import {
  sanitizeWhatsappNumber,
  verifyEnrollmentToken,
} from '@/lib/security';
import { CourseFlowShell } from '@/components/course/CourseFlowShell';
import {
  PaymentMethodsList,
  type PaymentMethodItem,
} from '@/components/public/PaymentMethodsList';
import { WhatsappReceiptButton } from '@/components/public/WhatsappReceiptButton';
import styles from '@/components/course/CourseFlow.module.scss';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Pago | ZAGA Estudio Creativo',
  description:
    'Completa tu pago y envía tu comprobante para activar tu acceso al Aula Virtual.',
  robots: { index: false, follow: false },
};

export default async function CoursePaymentPage({
  searchParams,
}: {
  searchParams: Promise<{
    e?: string | string[] | undefined;
    t?: string | string[] | undefined;
  }>;
}) {
  const { e, t } = await searchParams;
  const enrollmentId = Array.isArray(e) ? e[0] : e;
  const token = Array.isArray(t) ? t[0] : t;
  const hasValidToken = Boolean(
    enrollmentId && token && verifyEnrollmentToken(enrollmentId, token)
  );

  const admin = createAdminClient();

  const [{ data: settings }, enrollmentRes] = await Promise.all([
    admin
      .from('site_settings')
      .select('whatsapp_number, payment_methods')
      .eq('id', 1)
      .maybeSingle(),
    hasValidToken && enrollmentId
      ? admin
          .from('enrollments')
          .select('id, full_name, amount_due, status, courses(title, slug)')
          .eq('id', enrollmentId)
          .maybeSingle()
      : Promise.resolve({ data: null }),
  ]);

  const enrollment = enrollmentRes.data;

  if (!enrollment) {
    return (
      <CourseFlowShell
        currentStep={2}
        title="Orden no encontrada"
        subtitle="Para ver los datos de pago, completa primero tu registro en el curso."
        backHref="/curso"
        backLabel="Ver cursos"
      >
        <div className={styles.centeredWrap}>
          <div className={styles.mainCard}>
            <h2 className={styles.sectionHeading}>Inicia tu inscripción</h2>
            <p className={styles.sectionSub}>
              Si ya tienes cuenta activa, puedes entrar directo al Aula Virtual.
            </p>
            <div className={styles.actionsRow}>
              <Link href="/curso" className={styles.primaryBtn}>
                Explorar cursos
              </Link>
              <Link href="/login" className={styles.secondaryBtn}>
                Iniciar sesión
              </Link>
            </div>
          </div>
        </div>
      </CourseFlowShell>
    );
  }

  const course = enrollment.courses
    ? Array.isArray(enrollment.courses)
      ? enrollment.courses[0]
      : enrollment.courses
    : null;

  const courseTitle = course?.title ?? 'Curso ZAGA';
  const courseSlug = course?.slug;
  const studentName = enrollment.full_name;
  const amountDue = Number(enrollment.amount_due ?? 0);

  const whatsappNumber = sanitizeWhatsappNumber(
    settings?.whatsapp_number ?? process.env.NEXT_PUBLIC_WHATSAPP_NUMBER
  );
  const activeMethods = (
    (settings?.payment_methods as PaymentMethodItem[]) ?? []
  ).filter((m) => m.active);

  const prefilledMessage = encodeURIComponent(
    `Hola ZAGA, soy ${studentName}. Acabo de registrarme en el curso "${courseTitle}" ($${amountDue} USD) y envío mi comprobante de pago.`
  );
  const whatsappUrl = `https://wa.me/${whatsappNumber}?text=${prefilledMessage}`;

  return (
    <CourseFlowShell
      currentStep={2}
      title="Completa tu pago"
      subtitle={
        <>
          Hola <strong>{studentName}</strong>, realiza el pago y envíanos el
          comprobante por WhatsApp para activar tu acceso.
        </>
      }
      backHref={courseSlug ? `/curso/${courseSlug}/registro` : '/curso/registro'}
      backLabel="Volver al registro"
    >
      <div className={styles.splitGrid}>
        <div className={styles.mainCard}>
          <h2 className={styles.sectionHeading}>1. Elige un método y paga ${amountDue} USD</h2>
          <p className={styles.sectionSub}>
            Copia los datos de la cuenta que prefieras.
          </p>

          <PaymentMethodsList methods={activeMethods} />

          <hr className={styles.sectionDivider} />

          <h2 className={styles.sectionHeading}>2. Envía tu comprobante</h2>
          <p className={styles.sectionSub}>
            Adjunta la captura en WhatsApp para que activemos tu cuenta.
          </p>

          <WhatsappReceiptButton
            enrollmentId={enrollment.id}
            token={token}
            whatsappUrl={whatsappUrl}
          />

          <p className={styles.paymentHint}>
            Se abrirá WhatsApp con tu mensaje listo.
          </p>
        </div>

        <aside className={styles.summaryAside} aria-label="Resumen de orden">
          <span className={styles.summaryLabel}>Resumen</span>
          <h3 className={styles.summaryCourseTitle}>{courseTitle}</h3>

          <div className={styles.priceBlock}>
            <div className={styles.priceRow}>
              <span className={styles.priceCurrent}>
                ${amountDue}
                <span className={styles.priceCurrency}>USD</span>
              </span>
            </div>
            <span className={styles.priceCaption}>
              Pago único · Acceso vitalicio
            </span>
          </div>

          <ul className={styles.summaryList}>
            <li>
              <ShieldCheck size={16} strokeWidth={2.2} aria-hidden="true" />
              <span>Verificación directa por el equipo de ZAGA.</span>
            </li>
          </ul>

          <div className={styles.summaryStudentRow}>
            <span>A nombre de</span>
            <strong>{studentName}</strong>
          </div>
        </aside>
      </div>
    </CourseFlowShell>
  );
}
