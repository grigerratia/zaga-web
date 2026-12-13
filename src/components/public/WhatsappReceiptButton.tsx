'use client';

import { useState } from 'react';
import { Loader2, MessageCircle } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { markPaymentSentAction } from '@/app/(public)/curso/actions';
import styles from '@/components/course/CourseFlow.module.scss';

export function WhatsappReceiptButton({
  enrollmentId,
  token,
  whatsappUrl,
}: {
  enrollmentId?: string;
  token?: string;
  whatsappUrl: string;
}) {
  const router = useRouter();
  const [sending, setSending] = useState(false);

  async function handleClick() {
    if (sending) return;
    setSending(true);

    // Abrir WhatsApp síncronamente dentro del gesto del usuario para evitar bloqueo de popups en Safari/móvil
    window.open(whatsappUrl, '_blank', 'noopener,noreferrer');

    try {
      if (enrollmentId && token) {
        await markPaymentSentAction(enrollmentId, token);
      }
      router.push('/curso/gracias');
    } catch {
      setSending(false);
    }
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={sending}
      className={styles.whatsappBtn}
    >
      {sending ? (
        <>
          <Loader2 size={16} strokeWidth={2.2} className={styles.spinIcon} />
          Abriendo WhatsApp...
        </>
      ) : (
        <>
          <MessageCircle size={17} strokeWidth={2.2} />
          Enviar comprobante por WhatsApp
        </>
      )}
    </button>
  );
}
