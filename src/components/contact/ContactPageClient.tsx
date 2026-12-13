'use client';

import { useRef, useState, useTransition } from 'react';
import {
  AnimatePresence,
  motion,
  type MotionValue,
  useScroll,
  useTransform,
} from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Check,
  Loader2,
  RotateCcw,
} from 'lucide-react';
import {
  AnimatedCurve,
  BlurScatterText,
  EASE_ZAGA,
  FadeUp,
} from '@/components/motion/MotionPrimitives';
import { KineticButton } from '@/components/ui/KineticButton';
import { SplitBlurTypeText } from '@/components/ui/SplitBlurTypeText';
import { TurnstileWidget } from '@/components/ui/TurnstileWidget';
import { submitContactLeadAction } from '@/app/(public)/contacto/actions';
import styles from './ContactPageClient.module.scss';

const SERVICES = [
  { slug: 'gestion-redes-sociales', num: '01', label: 'Gestión de redes' },
  { slug: 'pauta-publicitaria', num: '02', label: 'Pauta publicitaria' },
  { slug: 'zaga-in-house', num: '03', label: 'ZAGA IN HOUSE' },
  { slug: 'asesorias-1-1', num: '04', label: 'Asesorías 1:1' },
  { slug: 'curso-ia', num: '05', label: 'Curso con IA' },
  { slug: 'consulta-general', num: '06', label: 'Consulta general' },
] as const;

const HORIZONTAL_SLATS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];

function resolveInitialService(param?: string): string {
  if (!param) return '';
  const normalized = param.trim().toLowerCase();
  const match = SERVICES.find(
    (s) => s.slug === normalized || s.label.toLowerCase() === normalized
  );
  return match ? match.label : '';
}

function HorizontalBlindSlat({
  index,
  total,
  progress,
}: {
  index: number;
  total: number;
  progress: MotionValue<number>;
}) {
  // Arranca en 0.08 para permanecer 100% cerrada antes de entrar en pantalla
  const start = 0.08 + (index / total) * 0.28;
  const end = Math.min(0.94, start + 0.52);
  const scaleY = useTransform(progress, [start, end], [1, 0]);
  const opacity = useTransform(progress, [end - 0.04, end], [1, 0]);

  return (
    <motion.div
      className={styles.transitionSlat}
      style={{ scaleY, opacity }}
      aria-hidden="true"
    />
  );
}

export function ContactPageClient({
  whatsapp,
  initialServiceParam,
}: {
  whatsapp: string;
  initialServiceParam?: string;
}) {
  const messageSectionRef = useRef<HTMLElement | null>(null);

  // Persiana horizontal ligada al scroll mientras sube la sección del formulario
  const { scrollYProgress: blindsProgress } = useScroll({
    target: messageSectionRef,
    offset: ['start end', 'start 5%'],
  });
  const wizardY = useTransform(blindsProgress, [0.18, 0.9], [36, 0]);
  const wizardOpacity = useTransform(blindsProgress, [0.18, 0.82], [0.25, 1]);

  const initialService = resolveInitialService(initialServiceParam);

  const [step, setStep] = useState<number>(initialService ? 1 : 0);
  const [hasNavigated, setHasNavigated] = useState<boolean>(false);
  const [direction, setDirection] = useState<number>(1);
  const [selectedService, setSelectedService] = useState<string>(
    initialService || SERVICES[0].label
  );
  const [message, setMessage] = useState('');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [website, setWebsite] = useState('');
  const [turnstileToken, setTurnstileToken] = useState('');
  const [turnstileResetKey, setTurnstileResetKey] = useState(0);

  const [hoveredService, setHoveredService] = useState<number | null>(null);
  const [serviceTriggers, setServiceTriggers] = useState<number[]>(() =>
    SERVICES.map(() => 0)
  );

  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [submittedInfo, setSubmittedInfo] = useState<{
    fullName: string;
    serviceInterest: string;
  } | null>(null);
  const [isPending, startTransition] = useTransition();

  function handleScrollToForm(e: React.MouseEvent<HTMLDivElement>) {
    e.preventDefault();
    e.stopPropagation();
    messageSectionRef.current?.scrollIntoView({
      behavior: 'smooth',
      block: 'start',
    });
  }

  function goToStep(next: number) {
    setErrorMessage(null);
    setHasNavigated(true);
    setDirection(next > step ? 1 : -1);
    setStep(next);
  }

  function handleSelectService(label: string) {
    setSelectedService(label);
    goToStep(1);
  }

  function handleServiceHover(idx: number) {
    setHoveredService(idx);
    setServiceTriggers((prev) => prev.map((c, i) => (i === idx ? c + 1 : c)));
  }

  function handleAdvanceMessage() {
    if (message.trim().length < 10) {
      setErrorMessage(
        'Cuéntanos brevemente tu objetivo (al menos 10 caracteres).'
      );
      return;
    }
    goToStep(2);
  }

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErrorMessage(null);

    const formData = new FormData();
    formData.set('service_interest', selectedService);
    formData.set('message', message);
    formData.set('full_name', fullName);
    formData.set('email', email);
    formData.set('phone', phone);
    formData.set('website', website);
    formData.set('turnstile_token', turnstileToken);

    startTransition(async () => {
      const result = await submitContactLeadAction(formData);
      if (!result.ok) {
        setErrorMessage(
          result.error ?? 'No pudimos enviar tu mensaje en este momento.'
        );
        setTurnstileResetKey((k) => k + 1);
        return;
      }

      setHasNavigated(true);
      setSubmittedInfo(
        result.submitted ?? {
          fullName: fullName.trim() || 'Gracias',
          serviceInterest: selectedService,
        }
      );
      setMessage('');
      setFullName('');
      setEmail('');
      setPhone('');
    });
  }

  function handleReset() {
    setSubmittedInfo(null);
    setErrorMessage(null);
    setHasNavigated(true);
    setStep(0);
    setDirection(-1);
  }

  const whatsappHref = `https://wa.me/${whatsapp}?text=${encodeURIComponent(
    `Hola ZAGA Estudio Creativo, vengo desde /contacto interesado en ${selectedService}.`
  )}`;

  const progressScale = submittedInfo ? 1 : (step + 1) / 3;

  return (
    <div className={styles.pageWrap}>
      {/* ==================== 1. HERO FULL-VIEWPORT OSCURO ==================== */}
      <section
        className={styles.heroSection}
        data-nav-theme="dark"
        aria-label="Contacto ZAGA"
      >
        <div className={styles.container}>
          <div className={styles.heroInner}>
            <span className={styles.heroKicker}>Contacto · ZAGA</span>

            <BlurScatterText
              as="h1"
              mode="char"
              className={styles.heroTitle}
              lines={['Hablemos.']}
              accentLastChar
              accentClassName={styles.accentDot}
              duration={0.95}
              spread={0.5}
            />

            <div className={styles.heroCurve}>
              <AnimatedCurve width={185} delay={0.35} />
            </div>

            <FadeUp delay={0.22} className={styles.heroBottomRow}>
              <p className={styles.heroSub}>
                Cuéntanos tu idea en menos de un minuto. Sin rodeos.
              </p>

              <div
                className={styles.heroCtaWrap}
                onClickCapture={handleScrollToForm}
              >
                <KineticButton
                  href="#mensaje"
                  label="Empezar ahora"
                  variant="lightFuchsia"
                />
              </div>
            </FadeUp>
          </div>
        </div>
      </section>

      {/* ==================== 2. FORMULARIO CON PERSIANA HORIZONTAL ==================== */}
      <section
        id="mensaje"
        ref={messageSectionRef}
        className={styles.messageSection}
        data-nav-theme="light"
        aria-label="Enviar mensaje a ZAGA"
      >
        {/* 10 lamas horizontales que se pliegan hacia arriba al hacer scroll */}
        <div className={styles.transitionBlinds} aria-hidden="true">
          {HORIZONTAL_SLATS.map((idx) => (
            <HorizontalBlindSlat
              key={idx}
              index={idx}
              total={HORIZONTAL_SLATS.length}
              progress={blindsProgress}
            />
          ))}
        </div>

        <motion.div
          className={styles.wizardContainer}
          style={{ y: wizardY, opacity: wizardOpacity }}
        >
          <div className={styles.wizardMeta}>
            <span>
              <strong>{submittedInfo ? 'LISTO' : `0${step + 1}`}</strong> / 03
            </span>
            {step > 0 && !submittedInfo && (
              <span className={styles.selectedTag}>{selectedService}</span>
            )}
          </div>

          <div className={styles.progressTrack} aria-hidden="true">
            <motion.div
              className={styles.progressBar}
              initial={false}
              animate={{ scaleX: progressScale }}
              transition={{ duration: 0.55, ease: EASE_ZAGA }}
            />
          </div>

          <AnimatePresence mode="wait">
            {submittedInfo ? (
              <motion.div
                key="success"
                className={styles.successWrap}
                initial={{ opacity: 0, x: 32, filter: 'blur(8px)' }}
                animate={{ opacity: 1, x: 0, filter: 'blur(0px)' }}
                exit={{ opacity: 0, x: -24 }}
                transition={{ duration: 0.45, ease: EASE_ZAGA }}
              >
                <span className={styles.successKicker}>
                  <Check size={14} strokeWidth={2.4} />
                  Mensaje registrado
                </span>

                <h2 className={styles.stepTitle}>
                  Gracias, {submittedInfo.fullName}
                  <span className={styles.accentDot}>.</span>
                </h2>

                <p className={styles.successLead}>
                  Recibimos tu solicitud sobre{' '}
                  <strong>{submittedInfo.serviceInterest}</strong>. Te
                  responderemos en menos de 24 horas hábiles.
                </p>

                <div className={styles.successActions}>
                  <KineticButton
                    href={whatsappHref}
                    external
                    label="Seguir por WhatsApp"
                    variant="fuchsia"
                  />
                  <button
                    type="button"
                    className={styles.backBtn}
                    onClick={handleReset}
                  >
                    <RotateCcw size={13} strokeWidth={2} />
                    Enviar otro mensaje
                  </button>
                </div>
              </motion.div>
            ) : step === 0 ? (
              <motion.div
                key="step-0"
                initial={
                  hasNavigated
                    ? { opacity: 0, x: direction * 36, filter: 'blur(6px)' }
                    : { opacity: 1, x: 0, filter: 'blur(0px)' }
                }
                animate={{ opacity: 1, x: 0, filter: 'blur(0px)' }}
                exit={{ opacity: 0, x: direction * -36, filter: 'blur(6px)' }}
                transition={{ duration: 0.42, ease: EASE_ZAGA }}
              >
                <h2 className={styles.stepTitle}>
                  ¿Qué creamos juntos
                  <span className={styles.accentDot}>?</span>
                </h2>

                <div
                  className={styles.serviceList}
                  onMouseLeave={() => setHoveredService(null)}
                >
                  {SERVICES.map((service, idx) => {
                    const isHovered = hoveredService === idx;
                    const isSelected = selectedService === service.label;
                    return (
                      <button
                        key={service.slug}
                        type="button"
                        className={`${styles.serviceBtn} ${
                          isSelected ? styles.active : ''
                        }`}
                        onMouseEnter={() => handleServiceHover(idx)}
                        onClick={() => handleSelectService(service.label)}
                      >
                        <motion.span
                          className={styles.serviceSweep}
                          initial={false}
                          animate={{
                            scaleX: isHovered || isSelected ? 1 : 0,
                          }}
                          transition={{ duration: 0.38, ease: EASE_ZAGA }}
                          aria-hidden="true"
                        />
                        <span className={styles.serviceLeft}>
                          <span className={styles.serviceIndex}>
                            {service.num}
                          </span>
                          <span className={styles.serviceName}>
                            <SplitBlurTypeText
                              text={service.label}
                              triggerCount={serviceTriggers[idx] ?? 0}
                            />
                          </span>
                        </span>
                        <ArrowRight
                          size={15}
                          strokeWidth={2}
                          className={styles.serviceArrow}
                          aria-hidden="true"
                        />
                      </button>
                    );
                  })}
                </div>
              </motion.div>
            ) : step === 1 ? (
              <motion.div
                key="step-1"
                initial={
                  hasNavigated
                    ? { opacity: 0, x: direction * 36, filter: 'blur(6px)' }
                    : { opacity: 1, x: 0, filter: 'blur(0px)' }
                }
                animate={{ opacity: 1, x: 0, filter: 'blur(0px)' }}
                exit={{ opacity: 0, x: direction * -36, filter: 'blur(6px)' }}
                transition={{ duration: 0.42, ease: EASE_ZAGA }}
              >
                <h2 className={styles.stepTitle}>
                  Cuéntanos tu idea<span className={styles.accentDot}>.</span>
                </h2>

                <div className={styles.underlineField}>
                  <textarea
                    name="message"
                    value={message}
                    onChange={(e) => {
                      setMessage(e.target.value);
                      if (errorMessage) setErrorMessage(null);
                    }}
                    placeholder="Tu cuenta de Instagram, objetivo o lo que tienes en mente..."
                    aria-label="Cuéntanos tu idea"
                    className={styles.cleanTextarea}
                    autoFocus={hasNavigated}
                  />
                </div>

                {errorMessage && (
                  <p className={styles.errorText} role="alert">
                    {errorMessage}
                  </p>
                )}

                <div className={styles.stepNav}>
                  <button
                    type="button"
                    className={styles.backBtn}
                    onClick={() => goToStep(0)}
                  >
                    <ArrowLeft size={14} strokeWidth={2} />
                    Cambiar servicio
                  </button>

                  <button
                    type="button"
                    className={styles.primaryBtn}
                    onClick={handleAdvanceMessage}
                  >
                    Continuar
                    <ArrowRight size={15} strokeWidth={2.2} />
                  </button>
                </div>
              </motion.div>
            ) : (
              <motion.form
                key="step-2"
                onSubmit={handleSubmit}
                initial={{ opacity: 0, x: direction * 36, filter: 'blur(6px)' }}
                animate={{ opacity: 1, x: 0, filter: 'blur(0px)' }}
                exit={{ opacity: 0, x: direction * -36, filter: 'blur(6px)' }}
                transition={{ duration: 0.42, ease: EASE_ZAGA }}
                noValidate
              >
                <input
                  type="text"
                  name="website"
                  value={website}
                  onChange={(e) => setWebsite(e.target.value)}
                  tabIndex={-1}
                  autoComplete="off"
                  className={styles.honeypot}
                  aria-hidden="true"
                />

                <h2 className={styles.stepTitle}>
                  ¿Dónde te respondemos
                  <span className={styles.accentDot}>?</span>
                </h2>

                <div className={styles.cleanFieldStack}>
                  <div className={styles.cleanRowTwo}>
                    <div className={styles.underlineField}>
                      <input
                        type="text"
                        name="full_name"
                        required
                        autoComplete="name"
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder="Nombre completo *"
                        aria-label="Nombre completo"
                        className={styles.cleanInput}
                        autoFocus
                      />
                    </div>

                    <div className={styles.underlineField}>
                      <input
                        type="email"
                        name="email"
                        required
                        autoComplete="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="Correo electrónico *"
                        aria-label="Correo electrónico"
                        className={styles.cleanInput}
                      />
                    </div>
                  </div>

                  <div className={styles.underlineField}>
                    <input
                      type="tel"
                      name="phone"
                      autoComplete="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="WhatsApp (opcional)"
                      aria-label="WhatsApp"
                      className={styles.cleanInput}
                    />
                  </div>
                </div>

                <TurnstileWidget
                  onToken={setTurnstileToken}
                  resetKey={turnstileResetKey}
                  theme="light"
                />

                {errorMessage && (
                  <p className={styles.errorText} role="alert">
                    {errorMessage}
                  </p>
                )}

                <div className={styles.stepNav}>
                  <button
                    type="button"
                    className={styles.backBtn}
                    onClick={() => goToStep(1)}
                  >
                    <ArrowLeft size={14} strokeWidth={2} />
                    Volver al mensaje
                  </button>

                  <button
                    type="submit"
                    className={styles.primaryBtn}
                    disabled={isPending}
                  >
                    {isPending ? (
                      <>
                        <Loader2
                          size={15}
                          strokeWidth={2.2}
                          className={styles.spinIcon}
                        />
                        Enviando...
                      </>
                    ) : (
                      <>
                        Enviar mensaje
                        <ArrowUpRight size={15} strokeWidth={2.2} />
                      </>
                    )}
                  </button>
                </div>
              </motion.form>
            )}
          </AnimatePresence>

          <div className={styles.altWhatsapp}>
            <span>¿Prefieres mensaje directo?</span>
            <a href={whatsappHref} target="_blank" rel="noopener noreferrer">
              WhatsApp <ArrowUpRight size={13} strokeWidth={2.2} />
            </a>
          </div>
        </motion.div>

        <div className={styles.bottomHem} aria-hidden="true" />
      </section>
    </div>
  );
}