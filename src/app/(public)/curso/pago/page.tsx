import type { Metadata } from 'next';
import { ShieldCheck } from 'lucide-react';
import { createAdminClient } from '@/lib/supabase/admin';
import { CourseFlowShell } from '@/components/course/CourseFlowShell';
import {
  PaymentMethodsList,
  type PaymentMethodItem,
} from '@/components/public/PaymentMethodsList';
import { WhatsappReceiptButton } from '@/components/public/WhatsappReceiptButton';
import styles from '@/components/course/CourseFlow.module.scss';

export const metadata: Metadata = {
  title: 'Instrucciones de pago | ZAGA Estudio Creativo',
  description:
    'Completa tu pago y envía tu comprobante para activar tu acceso al Aula Virtual de ZAGA.',
};

export default async function CoursePaymentPage({
  searchParams,
}: {
  searchParams: Promise<{ e?: string | string[] | undefined }>;
}) {
  const { e } = await searchParams;
  const enrollmentId = Array.isArray(e) ? e[0] : e;
  const admin = createAdminClient();

  const [{ data: settings }, enrollmentRes] = await Promise.all([
    admin
      .from('site_settings')
      .select('whatsapp_number, payment_methods')
      .eq('id', 1)
      .single(),
    enrollmentId
      ? admin
          .from('enrollments')
          .select('id, full_name, amount_due, courses(title)')
          .eq('id', enrollmentId)
          .maybeSingle()
      : Promise.resolve({ data: null }),
  ]);

  const enrollment = enrollmentRes.data;
  const course = enrollment?.courses
    ? Array.isArray(enrollment.courses)
      ? enrollment.courses[0]
      : enrollment.courses
    : null;

  const courseTitle = course?.title ?? 'Gestión de redes sociales con IA';
  const studentName = enrollment?.full_name ?? 'Estudiante';
  const amountDue = enrollment?.amount_due ?? 97;

  const whatsappNumber =
    settings?.whatsapp_number ??
    process.env.NEXT_PUBLIC_WHATSAPP_NUMBER ??
    '584120837354';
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
      kicker="Paso 02 · Pago"
      title="Instrucciones de pago"
      summary={
        <>
          Hola <strong>{studentName}</strong>, realiza tu pago por el monto
          indicado y envíanos el comprobante por WhatsApp para activar tu acceso
          al aula virtual.
        </>
      }
      backHref="/curso/registro"
      backLabel="Volver al registro"
    >
      <div className={styles.splitGrid}>
        <div className={styles.mainCard}>
          <span className={styles.cornerTL} aria-hidden="true" />
          <span className={styles.cornerBR} aria-hidden="true" />

          <span className={styles.cardKicker}>Opciones disponibles</span>
          <h2 className={styles.cardTitle}>
            Métodos aceptados<span className={styles.accentDot}>.</span>
          </h2>
          <p className={styles.cardSub}>
            Elige tu método preferido, copia los datos con un clic y adjunta el
            capture al presionar el botón inferior.
          </p>

          <PaymentMethodsList methods={activeMethods} />

          {/* Punto de extensión desacoplado para Pasarela Fase 2 (Spidi / Binance / PayPal) */}
          <WhatsappReceiptButton
            enrollmentId={enrollment?.id}
            whatsappUrl={whatsappUrl}
          />

          <p className={styles.paymentHint}>
            Al hacer clic abriremos WhatsApp con tu mensaje prellenado y
            registraremos tu envío automáticamente.
          </p>
        </div>

        <aside className={styles.summaryAside} aria-label="Detalle del monto">
          <span className={styles.summaryKicker}>Orden de inscripción</span>
          <h3 className={styles.summaryCourseTitle}>{courseTitle}</h3>

          <div className={styles.priceBlock}>
            <div className={styles.priceRow}>
              <span className={styles.priceCurrent}>
                ${amountDue}
                <span className={styles.priceCurrency}>USD</span>
              </span>
            </div>
            <span className={styles.priceCaption}>
              Monto exacto · Pago único sin mensualidades
            </span>
          </div>

          <ul className={styles.summaryList}>
            <li>
              <ShieldCheck size={16} strokeWidth={2.2} aria-hidden="true" />
              <span>
                Verificación manual directa por el equipo de ZAGA Estudio
                Creativo.
              </span>
            </li>
          </ul>

          <div className={styles.summaryStudentRow}>
            <span>Inscrito a nombre de</span>
            <strong>{studentName}</strong>
          </div>
        </aside>
      </div>
    </CourseFlowShell>
  );
}