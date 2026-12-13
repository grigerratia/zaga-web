'use client';

import { useState } from 'react';
import { Check, Copy } from 'lucide-react';
import styles from '@/components/course/CourseFlow.module.scss';

export interface PaymentMethodItem {
  name: string;
  details: string;
  active: boolean;
}

export function PaymentMethodsList({
  methods,
}: {
  methods: PaymentMethodItem[];
}) {
  const [copiedIdx, setCopiedIdx] = useState<number | null>(null);

  async function handleCopy(text: string, idx: number) {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedIdx(idx);
      window.setTimeout(() => {
        setCopiedIdx((prev) => (prev === idx ? null : prev));
      }, 2000);
    } catch {
      // Fallback silencioso si el navegador bloquea el portapapeles
    }
  }

  if (methods.length === 0) {
    return (
      <div className={styles.emptyMethods}>
        Escríbenos directamente por WhatsApp con el botón de abajo y te
        enviamos los datos bancarios actualizados al instante.
      </div>
    );
  }

  return (
    <div className={styles.methodsList}>
      {methods.map((method, i) => {
        const isCopied = copiedIdx === i;
        return (
          <div key={`${method.name}-${i}`} className={styles.methodRow}>
            <div className={styles.methodInfo}>
              <strong className={styles.methodName}>
                <span>{String(i + 1).padStart(2, '0')}</span>
                {method.name}
              </strong>
              <p className={styles.methodDetails}>{method.details}</p>
            </div>

            <button
              type="button"
              onClick={() => handleCopy(method.details, i)}
              className={`${styles.copyBtn} ${isCopied ? styles.copied : ''}`}
            >
              {isCopied ? (
                <>
                  <Check size={13} strokeWidth={2.4} />
                  Copiado
                </>
              ) : (
                <>
                  <Copy size={13} strokeWidth={2} />
                  Copiar
                </>
              )}
            </button>
          </div>
        );
      })}
    </div>
  );
}