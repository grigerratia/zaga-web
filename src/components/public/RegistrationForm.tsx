'use client';

import { FormEvent, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { AnimatePresence, motion } from 'framer-motion';
import { AlertCircle, ArrowRight, ChevronDown, Loader2 } from 'lucide-react';
import { registerStudentAction } from '@/app/(public)/curso/actions';
import { EASE_ZAGA } from '@/components/motion/MotionPrimitives';
import { TurnstileWidget } from '@/components/ui/TurnstileWidget';
import styles from '@/components/course/CourseFlow.module.scss';

export function RegistrationForm({ courseId }: { courseId: string }) {
  const router = useRouter();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [country, setCountry] = useState('Venezuela');
  const [city, setCity] = useState('');
  const [company, setCompany] = useState('');
  const [referral, setReferral] = useState('Instagram');
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [turnstileToken, setTurnstileToken] = useState('');
  const [turnstileResetKey, setTurnstileResetKey] = useState(0);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (loading) return;
    setError(null);
    setLoading(true);

    try {
      const res = await registerStudentAction({
        course_id: courseId,
        full_name: fullName,
        email,
        phone,
        country,
        city,
        company,
        referral_source: referral,
        accepted_terms: acceptedTerms,
        turnstile_token: turnstileToken || undefined,
      });

      if (!res.ok) {
        setError(res.error);
        setTurnstileResetKey((k) => k + 1);
        return;
      }

      router.push(
        `/curso/pago?e=${encodeURIComponent(res.enrollmentId)}&t=${encodeURIComponent(res.token)}`
      );
    } catch {
      setError('Error de conexión al procesar tu inscripción. Intenta de nuevo.');
      setTurnstileResetKey((k) => k + 1);
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className={styles.formStack}>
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

      <div className={styles.fieldGroup}>
        <label htmlFor="fullName" className={styles.fieldLabel}>
          Nombre completo *
        </label>
        <div className={styles.underlineField}>
          <input
            id="fullName"
            required
            autoComplete="name"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            placeholder="Ej. María Pérez"
            className={styles.cleanInput}
          />
        </div>
      </div>

      <div className={styles.formRowTwo}>
        <div className={styles.fieldGroup}>
          <label htmlFor="email" className={styles.fieldLabel}>
            Correo electrónico *
          </label>
          <div className={styles.underlineField}>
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
        </div>

        <div className={styles.fieldGroup}>
          <label htmlFor="phone" className={styles.fieldLabel}>
            Teléfono / WhatsApp *
          </label>
          <div className={styles.underlineField}>
            <input
              id="phone"
              type="tel"
              required
              autoComplete="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+58 412 000 0000"
              className={styles.cleanInput}
            />
          </div>
        </div>
      </div>

      <div className={styles.formRowTwo}>
        <div className={styles.fieldGroup}>
          <label htmlFor="country" className={styles.fieldLabel}>
            País *
          </label>
          <div className={styles.underlineField}>
            <input
              id="country"
              required
              autoComplete="country-name"
              value={country}
              onChange={(e) => setCountry(e.target.value)}
              className={styles.cleanInput}
            />
          </div>
        </div>

        <div className={styles.fieldGroup}>
          <label htmlFor="city" className={styles.fieldLabel}>
            Ciudad *
          </label>
          <div className={styles.underlineField}>
            <input
              id="city"
              required
              value={city}
              onChange={(e) => setCity(e.target.value)}
              placeholder="Ej. Cumaná / Caracas"
              className={styles.cleanInput}
            />
          </div>
        </div>
      </div>

      <div className={styles.formRowTwo}>
        <div className={styles.fieldGroup}>
          <label htmlFor="company" className={styles.fieldLabel}>
            Empresa o marca (opcional)
          </label>
          <div className={styles.underlineField}>
            <input
              id="company"
              value={company}
              onChange={(e) => setCompany(e.target.value)}
              placeholder="Nombre de tu marca"
              className={styles.cleanInput}
            />
          </div>
        </div>

        <div className={styles.fieldGroup}>
          <label htmlFor="referral" className={styles.fieldLabel}>
            ¿Cómo conociste ZAGA? *
          </label>
          <div className={styles.underlineField}>
            <select
              id="referral"
              value={referral}
              onChange={(e) => setReferral(e.target.value)}
              className={styles.cleanSelect}
            >
              <option value="Instagram">Instagram (@zaga_estudio)</option>
              <option value="Recomendación">Recomendación</option>
              <option value="WhatsApp">WhatsApp</option>
              <option value="Google">Búsqueda en Google</option>
              <option value="Otro">Otro</option>
            </select>
            <ChevronDown
              size={16}
              strokeWidth={2}
              className={styles.selectChevron}
              aria-hidden="true"
            />
          </div>
        </div>
      </div>

      <label className={styles.termsLabel}>
        <input
          type="checkbox"
          required
          checked={acceptedTerms}
          onChange={(e) => setAcceptedTerms(e.target.checked)}
        />
        <span>
          Acepto los <Link href="/terminos">Términos del curso</Link> y la{' '}
          <Link href="/privacidad">Política de privacidad</Link>.
        </span>
      </label>

      <TurnstileWidget
        onToken={setTurnstileToken}
        resetKey={turnstileResetKey}
        theme="light"
      />

      <button type="submit" disabled={loading} className={styles.primaryBtn}>
        {loading ? (
          <>
            <Loader2 size={15} strokeWidth={2.2} className={styles.spinIcon} />
            Procesando inscripción...
          </>
        ) : (
          <>
            Continuar al pago
            <ArrowRight size={15} strokeWidth={2.2} />
          </>
        )}
      </button>
    </form>
  );
}