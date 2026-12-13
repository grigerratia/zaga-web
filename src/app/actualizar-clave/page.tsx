'use client';

import { FormEvent, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { AlertCircle, Eye, EyeOff, Loader2 } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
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
            'Tu enlace expiró o no tienes sesión activa. Solicita uno nuevo en Iniciar sesión.'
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
        'Tu enlace expiró. Vuelve a Iniciar sesión y solicita uno nuevo.'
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
          'No pudimos guardar tu contraseña. Verifica que el enlace siga vigente.'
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
      setError('Error de conexión. Intenta de nuevo.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthLayoutShell
      title="Crear contraseña"
      subtitle="Elige una clave de al menos 8 caracteres."
    >
      {error && (
        <div className={styles.alert} role="alert">
          <AlertCircle size={16} strokeWidth={2} />
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className={styles.formStack}>
        <div className={styles.fieldGroup}>
          <label htmlFor="new-pass" className={styles.fieldLabel}>
            Nueva contraseña
          </label>
          <div className={styles.inputWrap}>
            <input
              id="new-pass"
              type={showPassword ? 'text' : 'password'}
              required
              minLength={8}
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Mínimo 8 caracteres"
              className={`${styles.cleanInput} ${styles.cleanInputWithAction}`}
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
          <div className={styles.inputWrap}>
            <input
              id="confirm-pass"
              type={showConfirm ? 'text' : 'password'}
              required
              minLength={8}
              autoComplete="new-password"
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              placeholder="Repite tu contraseña"
              className={`${styles.cleanInput} ${styles.cleanInputWithAction}`}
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
              <Loader2 size={16} strokeWidth={2.2} className={styles.spinIcon} />
              Guardando...
            </>
          ) : (
            'Guardar contraseña'
          )}
        </button>
      </form>

      <div className={styles.secondaryActions}>
        <Link href="/login" className={styles.ghostLinkBtn}>
          Volver a iniciar sesión
        </Link>
      </div>
    </AuthLayoutShell>
  );
}
