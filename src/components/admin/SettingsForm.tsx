'use client';

import { FormEvent, useState } from 'react';
import { useRouter } from 'next/navigation';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  Plus,
  Save,
  Trash2,
} from 'lucide-react';
import { updateSiteSettingsAction } from '@/app/(admin)/admin/actions';
import { EASE_ZAGA } from '@/components/motion/MotionPrimitives';
import styles from './AdminUI.module.scss';

export interface PaymentMethod {
  name: string;
  details: string;
  active: boolean;
}

export function SettingsForm({
  initialWhatsapp,
  initialEmail,
  initialMethods,
}: {
  initialWhatsapp: string;
  initialEmail: string;
  initialMethods: PaymentMethod[];
}) {
  const router = useRouter();
  const [whatsapp, setWhatsapp] = useState(initialWhatsapp);
  const [email, setEmail] = useState(initialEmail);
  const [methods, setMethods] = useState<PaymentMethod[]>(initialMethods);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: 'ok' | 'err';
    text: string;
  } | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    setFeedback(null);

    try {
      const res = await updateSiteSettingsAction({
        whatsapp_number: whatsapp,
        contact_email: email,
        payment_methods: methods,
      });

      if (!res.ok) {
        setFeedback({ type: 'err', text: res.error });
        return;
      }

      setFeedback({ type: 'ok', text: res.message ?? 'Configuración guardada.' });
      router.refresh();
    } catch {
      setFeedback({
        type: 'err',
        text: 'Error de conexión al guardar la configuración.',
      });
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className={styles.panelCard}>
      <span className={styles.cornerTL} aria-hidden="true" />
      <span className={styles.cornerBR} aria-hidden="true" />

      <AnimatePresence mode="wait">
        {feedback && (
          <motion.div
            key={`${feedback.type}-${feedback.text}`}
            className={`${styles.alert} ${
              feedback.type === 'ok' ? styles.alertOk : ''
            }`}
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.25, ease: EASE_ZAGA }}
            role={feedback.type === 'err' ? 'alert' : 'status'}
          >
            {feedback.type === 'ok' ? (
              <CheckCircle2 size={17} strokeWidth={2} />
            ) : (
              <AlertCircle size={17} strokeWidth={2} />
            )}
            <div className={styles.alertBody}>{feedback.text}</div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className={styles.formStack}>
        <div>
          <span className={styles.panelKicker}>01 · Canales oficiales</span>
          <h2 className={styles.panelTitle}>Contacto y notificaciones</h2>
        </div>

        <div className={styles.formGridTwo}>
          <div className={styles.fieldGroup}>
            <label htmlFor="settings-wa" className={styles.fieldLabel}>
              WhatsApp oficial (solo números con código país)
            </label>
            <div className={styles.underlineControl}>
              <input
                id="settings-wa"
                value={whatsapp}
                onChange={(e) => setWhatsapp(e.target.value)}
                placeholder="584120837354"
                required
                className={styles.cleanInput}
              />
            </div>
          </div>

          <div className={styles.fieldGroup}>
            <label htmlFor="settings-email" className={styles.fieldLabel}>
              Correo para notificaciones
            </label>
            <div className={styles.underlineControl}>
              <input
                id="settings-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="hola@zagaestudio.com"
                required
                className={styles.cleanInput}
              />
            </div>
          </div>
        </div>

        <div className={styles.sectionDivider}>
          <span className={styles.panelKicker}>02 · Pasarela manual</span>
          <h2 className={styles.panelTitle}>
            Métodos de pago visibles en /curso/pago
          </h2>

          <div className={styles.methodsList}>
            {methods.length === 0 ? (
              <div className={styles.emptyRow}>
                Aún no hay métodos configurados. Agrega al menos uno abajo.
              </div>
            ) : (
              methods.map((method, idx) => (
                <div key={idx} className={styles.methodRow}>
                  <div className={styles.fieldGroup}>
                    <label className={styles.fieldLabel}>Nombre</label>
                    <div className={styles.underlineControl}>
                      <input
                        placeholder="Ej. Pago Móvil / Zelle"
                        value={method.name}
                        onChange={(e) => {
                          const next = [...methods];
                          next[idx] = { ...next[idx], name: e.target.value };
                          setMethods(next);
                        }}
                        required
                        className={styles.cleanInput}
                      />
                    </div>
                  </div>

                  <div className={styles.fieldGroup}>
                    <label className={styles.fieldLabel}>
                      Datos bancarios o cuenta
                    </label>
                    <div className={styles.underlineControl}>
                      <input
                        placeholder="Banco, cédula, teléfono, correo Zelle..."
                        value={method.details}
                        onChange={(e) => {
                          const next = [...methods];
                          next[idx] = { ...next[idx], details: e.target.value };
                          setMethods(next);
                        }}
                        required
                        className={styles.cleanInput}
                      />
                    </div>
                  </div>

                  <label className={styles.checkboxControl}>
                    <input
                      type="checkbox"
                      checked={method.active}
                      onChange={(e) => {
                        const next = [...methods];
                        next[idx] = { ...next[idx], active: e.target.checked };
                        setMethods(next);
                      }}
                    />
                    Activo
                  </label>

                  <button
                    type="button"
                    className={styles.btnIconDanger}
                    onClick={() =>
                      setMethods(methods.filter((_, i) => i !== idx))
                    }
                    aria-label={`Eliminar método ${method.name || idx + 1}`}
                    title="Eliminar método"
                  >
                    <Trash2 size={15} strokeWidth={2} />
                  </button>
                </div>
              ))
            )}
          </div>
        </div>

        <div className={styles.formFooterRow}>
          <button
            type="button"
            className={styles.btnGhost}
            onClick={() =>
              setMethods([...methods, { name: '', details: '', active: true }])
            }
          >
            <Plus size={15} strokeWidth={2.2} />
            Agregar método
          </button>

          <button
            type="submit"
            disabled={saving}
            className={styles.btnPrimary}
          >
            {saving ? (
              <>
                <Loader2
                  size={15}
                  strokeWidth={2.2}
                  className={styles.spinIcon}
                />
                Guardando...
              </>
            ) : (
              <>
                <Save size={15} strokeWidth={2.2} />
                Guardar configuración
              </>
            )}
          </button>
        </div>
      </div>
    </form>
  );
}