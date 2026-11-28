'use client';

import { useEffect, useRef, useState } from 'react';
import {
  animate,
  AnimatePresence,
  motion,
  type MotionValue,
  useInView,
  useMotionValueEvent,
  useScroll,
  useTransform,
} from 'framer-motion';
import {
  BlurScatterText,
  EASE_ZAGA,
  FadeUp,
} from '@/components/motion/MotionPrimitives';
import { ClothImage } from '@/components/ui/ChothImage';
import { KineticButton } from '@/components/ui/KineticButton';
import { SplitBlurTypeText } from '@/components/ui/SplitBlurTypeText';
import styles from './CourseShowcase.module.scss';

export interface CourseShowcaseProps {
  kicker?: string;
  title?: string;
  lead?: string;
  coverImage?: string;
  price?: number;
  comparePrice?: number;
  launchDate?: string;
  modules?: string[];
}

const DEFAULT_MODULES = [
  'Fundamentos: estrategia y audiencia',
  'IA para ideas y calendario de contenido',
  'IA para copys y guiones',
  'IA para diseño en Canva',
  'Organización en Notion (calendario y flujo de trabajo)',
  'Métricas y reporte mensual',
  'Bonus: plantillas y casos reales de ZAGA',
];

const DEFAULT_COVER =
  'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=1400&q=85';

const SHUTTER_COUNT = 6;

function CourseShutterSlat({
  index,
  total,
  progress,
}: {
  index: number;
  total: number;
  progress: MotionValue<number>;
}) {
  const reverseIndex = total - 1 - index;
  const start = 0.53 + reverseIndex * 0.068;
  const end = Math.min(start + 0.08, 0.95);
  const scaleY = useTransform(progress, [start, end], [0, 1]);

  return (
    <div className={styles.shutterSlatWrap}>
      <motion.div className={styles.shutterSlat} style={{ scaleY }} />
    </div>
  );
}

function AnimatedPrice({ value }: { value: number }) {
  const ref = useRef<HTMLSpanElement | null>(null);
  const isInView = useInView(ref, { once: true, amount: 0.4 });
  const [display, setDisplay] = useState(value);

  useEffect(() => {
    if (!isInView) return;
    const controls = animate(0, value, {
      duration: 1.15,
      ease: EASE_ZAGA,
      onUpdate: (latest) => setDisplay(Math.round(latest)),
    });
    return () => controls.stop();
  }, [isInView, value]);

  return (
    <span ref={ref} className={styles.priceMain}>
      ${display} USD
    </span>
  );
}

function RollingDigit({ value, label }: { value: string; label: string }) {
  return (
    <div className={styles.countUnit}>
      <div className={styles.digitSlot}>
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.span
            key={value}
            className={styles.digitValue}
            initial={{ y: '85%', opacity: 0, filter: 'blur(4px)' }}
            animate={{ y: '0%', opacity: 1, filter: 'blur(0px)' }}
            exit={{ y: '-85%', opacity: 0, filter: 'blur(4px)' }}
            transition={{ duration: 0.32, ease: EASE_ZAGA }}
          >
            {value}
          </motion.span>
        </AnimatePresence>
      </div>
      <span className={styles.countLabel}>{label}</span>
    </div>
  );
}

function pad2(n: number): string {
  return String(Math.max(0, Math.floor(n))).padStart(2, '0');
}

function computeRemaining(targetMs: number) {
  const diff = Math.max(0, targetMs - Date.now());
  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
  const mins = Math.floor((diff / (1000 * 60)) % 60);
  const secs = Math.floor((diff / 1000) % 60);
  return {
    days: pad2(days),
    hours: pad2(hours),
    mins: pad2(mins),
    secs: pad2(secs),
  };
}

export function CourseShowcase({
  kicker = 'Formación oficial · Enero 2027',
  title = 'Gestión de redes sociales con IA',
  lead = 'Modalidad 100% grabada y a tu ritmo, con acceso de por vida y actualizaciones.',
  coverImage = DEFAULT_COVER,
  price = 97,
  comparePrice = 147,
  launchDate = '2027-01-15T12:00:00-04:00',
  modules = DEFAULT_MODULES,
}: CourseShowcaseProps) {
  const trackRef = useRef<HTMLDivElement | null>(null);
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const [triggers, setTriggers] = useState<number[]>(() =>
    modules.map(() => 0)
  );
  const [shutterClosedNav, setShutterClosedNav] = useState(false);
  const [timeLeft, setTimeLeft] = useState({
    days: '--',
    hours: '--',
    mins: '--',
    secs: '--',
  });

  const priceRef = useRef<HTMLDivElement | null>(null);
  const priceInView = useInView(priceRef, { once: true, amount: 0.3 });

  const { scrollYProgress } = useScroll({
    target: trackRef,
    offset: ['start start', 'end end'],
  });

  useMotionValueEvent(scrollYProgress, 'change', (v) => {
    const isLight = v > 0.9;
    setShutterClosedNav((prev) => (prev === isLight ? prev : isLight));
  });

  useEffect(() => {
    const targetMs = new Date(launchDate).getTime();
    const tick = () => setTimeLeft(computeRemaining(targetMs));
    const initialTimer = window.setTimeout(tick, 0);
    const interval = window.setInterval(tick, 1000);
    return () => {
      window.clearTimeout(initialTimer);
      window.clearInterval(interval);
    };
  }, [launchDate]);

  function handleModuleEnter(idx: number) {
    setHoveredIdx(idx);
    setTriggers((prev) =>
      prev.map((count, i) => (i === idx ? count + 1 : count))
    );
  }

  const savingsPct =
    comparePrice > price
      ? Math.round(((comparePrice - price) / comparePrice) * 100)
      : 0;

  return (
    <div ref={trackRef} className={styles.revealTrack}>
      <div className={styles.stickyStage}>
        <section
          className={styles.courseBand}
          data-nav-theme={shutterClosedNav ? 'light' : 'dark'}
          aria-label="Curso destacado de ZAGA"
        >
          <div className={styles.grid}>
            <div>
              <span className={styles.kicker}>
                <span className={styles.liveDot} aria-hidden="true" />
                {kicker}
              </span>

              <BlurScatterText
                as="h2"
                mode="word"
                className={styles.title}
                lines={[`${title.replace(/\.$/, '')}.`]}
                accentLastChar
                accentClassName={styles.accentDot}
                duration={0.92}
                spread={0.55}
              />

              <FadeUp delay={0.12}>
                <p className={styles.lead}>{lead}</p>
              </FadeUp>

              <ul
                className={styles.moduleList}
                onMouseLeave={() => setHoveredIdx(null)}
              >
                {modules.map((mod, idx) => {
                  const num = pad2(idx + 1);
                  const isActive = hoveredIdx === idx;

                  return (
                    <li
                      key={mod}
                      className={styles.moduleItem}
                      onMouseEnter={() => handleModuleEnter(idx)}
                    >
                      {isActive && (
                        <motion.span
                          layoutId="zaga-course-module-glow"
                          className={styles.moduleHoverGlow}
                          transition={{
                            type: 'spring',
                            stiffness: 340,
                            damping: 30,
                          }}
                        />
                      )}

                      <motion.span
                        className={styles.moduleSweepLine}
                        initial={false}
                        animate={{ scaleX: isActive ? 1 : 0 }}
                        transition={{ duration: 0.42, ease: EASE_ZAGA }}
                      />

                      <span className={styles.moduleNumWrap} aria-hidden="true">
                        <span
                          className={`${styles.moduleNumTrack} ${
                            isActive ? styles.active : ''
                          }`}
                        >
                          <span className={styles.moduleNumBase}>{num}</span>
                          <span className={styles.moduleNumActive}>{num}</span>
                        </span>
                      </span>

                      <span
                        className={`${styles.moduleText} ${
                          isActive ? styles.active : ''
                        }`}
                      >
                        <SplitBlurTypeText
                          text={mod}
                          triggerCount={triggers[idx] ?? 0}
                        />
                      </span>
                    </li>
                  );
                })}
              </ul>

              <div className={styles.actions}>
                <KineticButton
                  href="/curso/registro"
                  label="Inscribirme ahora"
                  variant="lightFuchsia"
                />
                <KineticButton
                  href="/curso"
                  label="Ver temario completo"
                  variant="light"
                />
              </div>
            </div>

            <div className={styles.sideCol}>
              <div className={styles.clothStage}>
                <ClothImage
                  src={coverImage}
                  alt={title}
                  angleMode="interactive"
                  baseAmplitude={0.022}
                  frequency={4.8}
                  borderRadius={12}
                />
                <div className={styles.clothCaption}>
                  <span>07 Módulos · Acceso vitalicio</span>
                  <strong>Mueve el cursor</strong>
                </div>
              </div>

              <div ref={priceRef} className={styles.priceBlock}>
                <div className={styles.priceHeader}>
                  <span className={styles.priceLabel}>
                    Lanzamiento · Pago único
                  </span>
                  {savingsPct > 0 && (
                    <span className={styles.savePill}>
                      -{savingsPct}% Preventa
                    </span>
                  )}
                </div>

                <div className={styles.priceNumbers}>
                  <AnimatedPrice value={price} />

                  {comparePrice > price && (
                    <span className={styles.priceOldWrap}>
                      ${comparePrice}
                      <motion.span
                        className={styles.priceStrike}
                        initial={{ scaleX: 0 }}
                        animate={priceInView ? { scaleX: 1 } : { scaleX: 0 }}
                        transition={{
                          duration: 0.65,
                          delay: 0.45,
                          ease: EASE_ZAGA,
                        }}
                      />
                    </span>
                  )}
                </div>

                <div
                  className={styles.countdown}
                  aria-label="Cuenta regresiva de lanzamiento"
                >
                  <RollingDigit value={timeLeft.days} label="Días" />
                  <span className={styles.countSep} aria-hidden="true">
                    :
                  </span>
                  <RollingDigit value={timeLeft.hours} label="Hrs" />
                  <span className={styles.countSep} aria-hidden="true">
                    :
                  </span>
                  <RollingDigit value={timeLeft.mins} label="Min" />
                  <span className={styles.countSep} aria-hidden="true">
                    :
                  </span>
                  <RollingDigit value={timeLeft.secs} label="Seg" />
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Persiana de salida como capa independiente encima del Curso */}
        <div className={styles.shutterOverlay} aria-hidden="true">
          {Array.from({ length: SHUTTER_COUNT }).map((_, idx) => (
            <CourseShutterSlat
              key={idx}
              index={idx}
              total={SHUTTER_COUNT}
              progress={scrollYProgress}
            />
          ))}
        </div>
      </div>
    </div>
  );
}