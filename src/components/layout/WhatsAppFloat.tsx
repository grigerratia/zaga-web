'use client';

import { usePathname } from 'next/navigation';
import { MessageCircle } from 'lucide-react';
import styles from './WhatsAppFloat.module.scss';

const CONTEXT_MESSAGES: Record<string, string> = {
  '/servicios/gestion-redes-sociales':
    'Hola ZAGA, me interesa recibir una propuesta para Gestión de redes sociales.',
  '/servicios/pauta-publicitaria':
    'Hola ZAGA, quiero información sobre Pauta publicitaria para mi marca.',
  '/servicios/zaga-in-house':
    'Hola ZAGA, quiero conocer cómo funciona ZAGA IN HOUSE para mi empresa.',
  '/servicios/asesorias-1-1':
    'Hola ZAGA, me gustaría agendar una Asesoría 1:1.',
  '/curso':
    'Hola ZAGA, tengo una consulta sobre el curso Gestión de redes sociales con IA.',
};

export function WhatsAppFloat({ phone }: { phone: string }) {
  const pathname = usePathname();
  const message =
    CONTEXT_MESSAGES[pathname] ??
    'Hola ZAGA Estudio Creativo, me gustaría conversar sobre sus servicios o el curso.';

  const cleanPhone = phone.replace(/\D/g, '') || '584120837354';
  const href = `https://wa.me/${cleanPhone}?text=${encodeURIComponent(message)}`;

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className={styles.float}
      aria-label="Escríbenos por WhatsApp"
      title="Escríbenos por WhatsApp"
    >
      <span className={styles.iconWrap}>
        <MessageCircle size={18} />
        <span className={styles.dot} />
      </span>
      <span className={styles.labelWrap}>WhatsApp</span>
    </a>
  );
}