'use client';

import { FormEvent, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { AnimatePresence, motion } from 'framer-motion';
import { AlertCircle, ArrowRight, Eye, EyeOff, Loader2 } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { EASE_ZAGA } from '@/components/motion/MotionPrimitives';
import { AuthLayoutShell } from '@/components/auth/AuthLayoutShell';
import styles from '@/components/auth/AuthShell.module.scss';

export default function UpdatePasswordPage() {
  const router = useRouter();
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);

    if (password.length < 6) {
      setError('La contraseña debe tener al menos 6 caracteres.');
      return;
    }
    if (password !== confirm) {
      setError('Las contraseñas no coinciden.');
      return;
    }

    setLoading(true);
    const supabase = createClient();
    const { error: updateErr } = await supabase.auth.updateUser({ password });

    if (updateErr) {
      setError(updateErr.message);
      setLoading(false);
      return;
    }

    router.push('/curso/aula');
    router.refresh();
  }

  return (
    <AuthLayoutShell
      kicker="Seguridad · ZAGA"
      titleLines={['Crea tu', 'contraseña.']}
      brandCopy="Define una clave personal para entrar directo al Aula Virtual y acceder a tus módulos y plantillas."
      footerLabel="Activación de cuenta"
    >
      <div className={styles.formHeader}>
        <span className={styles.formKicker}>01 · Nueva clave</span>
        <h2 className={styles.formTitle}>
          Asegura tu acceso<span className={styles.accentDot}>.</span>
        </h2>
        <p className={styles.formSub}>
          Usa al menos 6 caracteres que puedas recordar con facilidad.
        </p>
      </div>

      <AnimatePresence mode="wait">
        {error && (
          <motion.div
            key={error}
            className={styles.alert}
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.25, ease: EASE_ZAGA }}
            role="alert"
          >
            <AlertCircle size={16} strokeWidth={2} />
            <span>{error}</span>
          </motion.div>
        )}
      </AnimatePresence>

      <form onSubmit={handleSubmit} className={styles.formStack}>
        <div className={styles.fieldGroup}>
          <label htmlFor="new-pass" className={styles.fieldLabel}>
            Nueva contraseña
          </label>
          <div className={styles.underlineField}>
            <input
              id="new-pass"
              type={showPassword ? 'text' : 'password'}
              required
              minLength={6}
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Mínimo 6 caracteres"
              className={styles.cleanInput}
            />
            <button
              type="button"
              className={styles.togglePassBtn}
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={
                showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'
              }
            >
              {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>
        </div>

        <div className={styles.fieldGroup}>
          <label htmlFor="confirm-pass" className={styles.fieldLabel}>
            Confirmar contraseña
          </label>
          <div className={styles.underlineField}>
            <input
              id="confirm-pass"
              type={showConfirm ? 'text' : 'password'}
              required
              minLength={6}
              autoComplete="new-password"
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              placeholder="Repite tu contraseña"
              className={styles.cleanInput}
            />
            <button
              type="button"
              className={styles.togglePassBtn}
              onClick={() => setShowConfirm((prev) => !prev)}
              aria-label={
                showConfirm ? 'Ocultar contraseña' : 'Mostrar contraseña'
              }
            >
              {showConfirm ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>
        </div>

        <button type="submit" disabled={loading} className={styles.primaryBtn}>
          {loading ? (
            <>
              <Loader2 size={15} strokeWidth={2.2} className={styles.spinIcon} />
              Guardando...
            </>
          ) : (
            <>
              Guardar y entrar al aula
              <ArrowRight size={15} strokeWidth={2.2} />
            </>
          )}
        </button>
      </form>

      <div className={styles.secondaryActions}>
        <Link href="/login" className={styles.ghostLinkBtn}>
          Volver al inicio de sesión
        </Link>
      </div>
    </AuthLayoutShell>
  );
}