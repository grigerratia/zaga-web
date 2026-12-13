'use client';

import { FormEvent, Suspense, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
} from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { AuthLayoutShell } from '@/components/auth/AuthLayoutShell';
import styles from '@/components/auth/AuthShell.module.scss';

function sanitizeClientRedirectPath(
  raw: string | null,
  fallback: string
): string {
  if (!raw) return fallback;
  const trimmed = raw.trim();
  if (
    !trimmed.startsWith('/') ||
    trimmed.startsWith('//') ||
    trimmed.startsWith('/\\') ||
    trimmed.includes('\r') ||
    trimmed.includes('\n')
  ) {
    return fallback;
  }
  return trimmed;
}

const URL_ERROR_MESSAGES: Record<string, string> = {
  'enlace-expirado':
    'El enlace expiró o ya fue usado. Solicita uno nuevo abajo.',
  'enlace-invalido':
    'El enlace no es válido. Inicia sesión o solicita uno nuevo.',
};

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const rawNext = searchParams.get('next');
  const nextPath = rawNext ? sanitizeClientRedirectPath(rawNext, '') : null;
  const urlErrorCode = searchParams.get('error');
  const initialError = urlErrorCode
    ? URL_ERROR_MESSAGES[urlErrorCode] ?? 'No pudimos validar tu enlace.'
    : null;

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<{
    type: 'ok' | 'err';
    text: string;
  } | null>(() => (initialError ? { type: 'err', text: initialError } : null));

  async function handleLogin(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    setMessage(null);

    try {
      const supabase = createClient();
      const { data, error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (error || !data.user) {
        setMessage({ type: 'err', text: 'Correo o contraseña incorrectos.' });
        return;
      }

      const { data: profile } = await supabase
        .from('profiles')
        .select('role')
        .eq('id', data.user.id)
        .single();

      if (nextPath) {
        router.push(nextPath);
      } else if (profile?.role === 'superadmin') {
        router.push('/admin');
      } else {
        router.push('/curso/aula');
      }
      router.refresh();
    } catch {
      setMessage({
        type: 'err',
        text: 'Error de conexión. Intenta de nuevo.',
      });
    } finally {
      setLoading(false);
    }
  }

  async function handleForgotPassword() {
    if (!email.trim()) {
      setMessage({
        type: 'err',
        text: 'Escribe tu correo arriba para enviarte el enlace.',
      });
      return;
    }
    setLoading(true);
    setMessage(null);

    try {
      const supabase = createClient();
      const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
        redirectTo: `${window.location.origin}/auth/callback?next=/actualizar-clave`,
      });

      if (error) {
        setMessage({
          type: 'err',
          text: 'No pudimos enviar el correo en este momento. Intenta luego.',
        });
      } else {
        setMessage({
          type: 'ok',
          text: 'Si tu correo está registrado, recibirás un enlace para cambiar tu clave.',
        });
      }
    } catch {
      setMessage({
        type: 'err',
        text: 'Error de conexión. Intenta de nuevo.',
      });
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthLayoutShell
      title="Iniciar sesión"
      subtitle="Ingresa con tu correo y contraseña."
    >
      {message && (
        <div
          className={`${styles.alert} ${
            message.type === 'ok' ? styles.alertOk : ''
          }`}
          role={message.type === 'err' ? 'alert' : 'status'}
        >
          {message.type === 'ok' ? (
            <CheckCircle2 size={16} strokeWidth={2} />
          ) : (
            <AlertCircle size={16} strokeWidth={2} />
          )}
          <span>{message.text}</span>
        </div>
      )}

      <form onSubmit={handleLogin} className={styles.formStack}>
        <div className={styles.fieldGroup}>
          <label htmlFor="email" className={styles.fieldLabel}>
            Correo electrónico
          </label>
          <input
            id="email"
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="tu@correo.com"
            className={styles.cleanInput}
          />
        </div>

        <div className={styles.fieldGroup}>
          <label htmlFor="password" className={styles.fieldLabel}>
            Contraseña
          </label>
          <div className={styles.inputWrap}>
            <input
              id="password"
              type={showPassword ? 'text' : 'password'}
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Tu contraseña"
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

        <button type="submit" disabled={loading} className={styles.primaryBtn}>
          {loading ? (
            <>
              <Loader2 size={16} strokeWidth={2.2} className={styles.spinIcon} />
              Entrando...
            </>
          ) : (
            'Entrar'
          )}
        </button>
      </form>

      <div className={styles.secondaryActions}>
        <button
          type="button"
          onClick={handleForgotPassword}
          disabled={loading}
          className={styles.ghostLinkBtn}
        >
          ¿Olvidaste tu contraseña?
        </button>

        <Link href="/curso" className={styles.helpLink}>
          Ver cursos →
        </Link>
      </div>
    </AuthLayoutShell>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={<div className={styles.loadingFallback}>Cargando...</div>}
    >
      <LoginForm />
    </Suspense>
  );
}
