'use client';

import { FormEvent, useEffect, useState } from 'react';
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
  const [checkingSession, setCheckingSession] = useState(true);
  const [hasSession, setHasSession] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const supabase = createClient();
    supabase.auth
      .getUser()
      .then(({ data }) => {
        if (!active) return;
        const ok = Boolean(data.user);
        setHasSession(ok);
        if (!ok) {
          setError(
            'Tu enlace de activación expiró o no tienes una sesión válida. Solicita uno nuevo desde Iniciar sesión.'
          );
        }
      })
      .finally(() => {
        if (active) setCheckingSession(false);
      });
    return () => {
      active = false;
    };
  }, []);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);

    if (!hasSession) {
      setError(
        'Tu enlace de activación expiró. Vuelve a Iniciar sesión y solicita un nuevo enlace.'
      );
      return;
    }

    if (password.length < 8) {
      setError('La contraseña debe tener al menos 8 caracteres.');
      return;
    }
    if (password !== confirm) {
      setError('Las contraseñas no coinciden.');
      return;
    }

    setLoading(true);
    try {
      const supabase = createClient();
      const { data: updated, error: updateErr } = await supabase.auth.updateUser({
        password,
      });

      if (updateErr) {
        setError(
          'No pudimos actualizar tu contraseña. Verifica que tu enlace siga vigente e intenta de nuevo.'
        );
        return;
      }

      const userId = updated.user?.id;
      let target = '/curso/aula';
      if (userId) {
        const { data: profile } = await supabase
          .from('profiles')
          .select('role')
          .eq('id', userId)
          .single();
        if (profile?.role === 'superadmin') {
          target = '/admin';
        }
      }

      router.push(target);
      router.refresh();
    } catch {
      setError('Error de conexión al guardar tu contraseña. Intenta de nuevo.');
    } finally {
      setLoading(false);
    }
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
          Usa al menos 8 caracteres que puedas recordar con facilidad.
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
              minLength={8}
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Mínimo 8 caracteres"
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
              minLength={8}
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

        <button
          type="submit"
          disabled={loading || checkingSession || !hasSession}
          className={styles.primaryBtn}
        >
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