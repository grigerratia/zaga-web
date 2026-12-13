'use client';

import { FormEvent, Suspense, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
} from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { EASE_ZAGA } from '@/components/motion/MotionPrimitives';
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
    'El enlace de acceso ha expirado o ya fue utilizado. Solicita uno nuevo abajo o contacta al equipo.',
  'enlace-invalido':
    'El enlace de verificación no es válido. Intenta iniciar sesión o solicita un nuevo enlace.',
};

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const rawNext = searchParams.get('next');
  const nextPath = rawNext ? sanitizeClientRedirectPath(rawNext, '') : null;
  const urlErrorCode = searchParams.get('error');
  const initialError = urlErrorCode
    ? URL_ERROR_MESSAGES[urlErrorCode] ?? 'No pudimos validar tu enlace de acceso.'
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
        text: 'No pudimos conectar con el servidor. Intenta de nuevo.',
      });
    } finally {
      setLoading(false);
    }
  }

  async function handleForgotPassword() {
    if (!email.trim()) {
      setMessage({
        type: 'err',
        text: 'Escribe tu correo arriba para enviarte el enlace de recuperación.',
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
          text: 'No pudimos enviar el correo de recuperación en este momento. Intenta de nuevo en unos minutos.',
        });
      } else {
        setMessage({
          type: 'ok',
          text: 'Si ese correo está registrado, recibirás un enlace para restablecer tu contraseña.',
        });
      }
    } catch {
      setMessage({
        type: 'err',
        text: 'Error de conexión al solicitar recuperación. Intenta de nuevo.',
      });
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthLayoutShell
      kicker="Acceso · ZAGA"
      titleLines={['Bienvenido', 'de vuelta.']}
      brandCopy="Ingresa con tus credenciales para continuar tus clases en el Aula Virtual o gestionar el estudio."
      footerLabel="Aula Virtual & Administración"
    >
      <div className={styles.formHeader}>
        <span className={styles.formKicker}>01 · Iniciar sesión</span>
        <h2 className={styles.formTitle}>
          Entra a tu cuenta<span className={styles.accentDot}>.</span>
        </h2>
        <p className={styles.formSub}>
          Usa el correo con el que te registraste en ZAGA.
        </p>
      </div>

      <AnimatePresence mode="wait">
        {message && (
          <motion.div
            key={message.text}
            className={`${styles.alert} ${
              message.type === 'ok' ? styles.alertOk : ''
            }`}
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.25, ease: EASE_ZAGA }}
            role={message.type === 'err' ? 'alert' : 'status'}
          >
            {message.type === 'ok' ? (
              <CheckCircle2 size={16} strokeWidth={2} />
            ) : (
              <AlertCircle size={16} strokeWidth={2} />
            )}
            <span>{message.text}</span>
          </motion.div>
        )}
      </AnimatePresence>

      <form onSubmit={handleLogin} className={styles.formStack}>
        <div className={styles.fieldGroup}>
          <label htmlFor="email" className={styles.fieldLabel}>
            Correo electrónico
          </label>
          <div className={styles.underlineField}>
            <input
              id="email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="correo@ejemplo.com"
              className={styles.cleanInput}
            />
          </div>
        </div>

        <div className={styles.fieldGroup}>
          <label htmlFor="password" className={styles.fieldLabel}>
            Contraseña
          </label>
          <div className={styles.underlineField}>
            <input
              id="password"
              type={showPassword ? 'text' : 'password'}
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Tu contraseña"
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

        <button type="submit" disabled={loading} className={styles.primaryBtn}>
          {loading ? (
            <>
              <Loader2 size={15} strokeWidth={2.2} className={styles.spinIcon} />
              Ingresando...
            </>
          ) : (
            <>
              Entrar
              <ArrowRight size={15} strokeWidth={2.2} />
            </>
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
          Olvidé mi contraseña
        </button>

        <Link href="/curso/registro" className={styles.helpLink}>
          Inscribirme al curso →
        </Link>
      </div>
    </AuthLayoutShell>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={<div className={styles.loadingFallback}>Cargando acceso...</div>}
    >
      <LoginForm />
    </Suspense>
  );
}