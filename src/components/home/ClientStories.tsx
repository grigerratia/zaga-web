'use client';

import { useCallback, useRef, useState } from 'react';
import { AnimatePresence, motion, useInView } from 'framer-motion';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import {
  BlurScatterText,
  EASE_ZAGA,
  FadeUp,
} from '@/components/motion/MotionPrimitives';
import { KineticButton } from '@/components/ui/KineticButton';
import styles from './ClientStories.module.scss';

export interface ClientStoryItem {
  id: string;
  brand: string;
  quote: string;
  author: string;
  role: string;
  initials: string;
  avatarUrl?: string;
}

const DEFAULT_STORIES: ClientStoryItem[] = [
  {
    id: 'nordic-studio',
    brand: 'Nordic Studio',
    quote:
      'Pasamos de publicar sin rumbo a tener un calendario claro en Notion, identidad coherente y consultas constantes llegando desde Instagram.',
    author: 'Camila Mendoza',
    role: 'Directora · Estudio de Diseño',
    initials: 'CM',
  },
  {
    id: 'vela-beauty',
    brand: 'Vela Beauty',
    quote:
      'Estética impecable y reportes que sí se entienden. Hoy cada pieza creativa y cada dólar invertido en pauta tiene un propósito real.',
    author: 'Diego Rojas',
    role: 'Fundador · Retail & Cosmética',
    initials: 'DR',
  },
  {
    id: 'kora-cafe',
    brand: 'Kora Café',
    quote:
      'Con el sistema de guiones e IA duplicamos nuestra consistencia en Reels sin perder la calidez de marca. Nuestra comunidad creció desde el primer mes.',
    author: 'Valentina Paredes',
    role: 'Co-fundadora · Gastronomía',
    initials: 'VP',
  },
  {
    id: 'alba-arquitectura',
    brand: 'Alba Arquitectura',
    quote:
      'ZAGA In House dejó a nuestro equipo interno trabajando con estándar de estudio creativo. Hoy producimos más rápido y con dirección clara.',
    author: 'Andrés Salcedo',
    role: 'Socio Director · Arquitectura',
    initials: 'AS',
  },
];

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

export function ClientStories({
  stories = DEFAULT_STORIES,
}: {
  stories?: ClientStoryItem[];
}) {
  const sectionRef = useRef<HTMLElement | null>(null);
  const isInView = useInView(sectionRef, { amount: 0.25 });
  const dividerInView = useInView(sectionRef, { once: true, amount: 0.2 });

  const [activeIdx, setActiveIdx] = useState(0);
  const [cycleKey, setCycleKey] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  const selectStory = useCallback(
    (nextIdx: number) => {
      const normalized = (nextIdx + stories.length) % stories.length;
      setActiveIdx(normalized);
      setCycleKey((k) => k + 1);
    },
    [stories.length]
  );

  const handlePrev = () => selectStory(activeIdx - 1);
  const handleNext = () => selectStory(activeIdx + 1);

  const current = stories[activeIdx] ?? stories[0];
  const animationPaused = isPaused || !isInView;

  return (
    <section
      ref={sectionRef}
      className={styles.section}
      aria-label="Testimonios de marcas que trabajan con ZAGA"
    >
      <div
        className={styles.container}
        onMouseEnter={() => setIsPaused(true)}
        onMouseLeave={() => setIsPaused(false)}
      >
        {/* Encabezado 50/50 */}
        <div className={styles.header}>
          <div>
            <span className={styles.kicker}>Testimonios</span>
            <BlurScatterText
              as="h2"
              mode="word"
              className={styles.title}
              lines={['Historias reales.']}
              accentLastChar
              accentClassName={styles.accentDot}
              duration={0.92}
              spread={0.55}
            />
          </div>

          <FadeUp delay={0.12}>
            <p className={styles.subtitle}>
              El buen trabajo se construye en alianza. Esto dicen las marcas que
              confían su presencia a ZAGA.
            </p>
          </FadeUp>
        </div>

        {/* Línea divisoria arquitectónica con + centrado */}
        <div className={styles.dividerWrap} aria-hidden="true">
          <motion.span
            className={styles.dividerLine}
            initial={{ scaleX: 0 }}
            animate={dividerInView ? { scaleX: 1 } : { scaleX: 0 }}
            transition={{ duration: 0.9, ease: EASE_ZAGA }}
          />
          <motion.span
            className={styles.dividerPlus}
            initial={{ opacity: 0, rotate: -45 }}
            animate={
              dividerInView
                ? { opacity: 1, rotate: 0 }
                : { opacity: 0, rotate: -45 }
            }
            transition={{ duration: 0.7, delay: 0.25, ease: EASE_ZAGA }}
          >
            +
          </motion.span>
        </div>

        {/* Cuerpo: Lista de marcas (izquierda) + Cita con blur suave (derecha) */}
        <div className={styles.bodyGrid}>
          <nav
            className={styles.brandMenu}
            aria-label="Seleccionar testimonio por marca"
          >
            {stories.map((story, idx) => {
              const isActive = idx === activeIdx;
              return (
                <button
                  key={story.id}
                  type="button"
                  onClick={() => selectStory(idx)}
                  aria-current={isActive ? 'true' : undefined}
                  className={`${styles.brandBtn} ${
                    isActive ? styles.active : ''
                  }`}
                >
                  <span>{story.brand}</span>

                  {isActive && (
                    <motion.span
                      layoutId="zaga-story-arrow"
                      className={styles.brandArrow}
                      transition={{
                        type: 'spring',
                        stiffness: 360,
                        damping: 30,
                      }}
                    >
                      <ArrowRight size={13} strokeWidth={2.2} />
                    </motion.span>
                  )}

                  {isActive && (
                    <span className={styles.brandProgressTrack} aria-hidden="true">
                      <span
                        key={`${activeIdx}-${cycleKey}`}
                        className={styles.brandProgressFill}
                        style={{
                          animationPlayState: animationPaused
                            ? 'paused'
                            : 'running',
                        }}
                        onAnimationEnd={handleNext}
                      />
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          <div className={styles.quoteColumn} aria-live="polite">
            <AnimatePresence mode="wait">
              <motion.div
                key={current.id}
                className={styles.quoteStage}
                initial={{ opacity: 0, y: 14, filter: 'blur(8px)' }}
                animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
                exit={{ opacity: 0, y: -10, filter: 'blur(6px)' }}
                transition={{ duration: 0.45, ease: EASE_ZAGA }}
              >
                <blockquote className={styles.quoteText}>
                  “{current.quote}”
                </blockquote>

                <div className={styles.authorRow}>
                  {current.avatarUrl ? (
                    <img
                      src={current.avatarUrl}
                      alt={current.author}
                      className={styles.avatarPhoto}
                      loading="lazy"
                    />
                  ) : (
                    <div className={styles.avatarMonogram} aria-hidden="true">
                      <span>{current.initials}</span>
                      <i className={styles.avatarDot} />
                    </div>
                  )}

                  <div className={styles.authorMeta}>
                    <strong>{current.author}</strong>
                    <small>{current.role}</small>
                  </div>
                </div>
              </motion.div>
            </AnimatePresence>
          </div>
        </div>

        {/* Fila inferior: Flechas cuadradas minimalistas + KineticButton */}
        <div className={styles.footerGrid}>
          <div className={styles.controlsWrap}>
            <div className={styles.arrowsGroup}>
              <button
                type="button"
                className={styles.arrowBtn}
                onClick={handlePrev}
                aria-label="Testimonio anterior"
              >
                <ArrowLeft size={16} strokeWidth={1.75} />
              </button>
              <button
                type="button"
                className={styles.arrowBtn}
                onClick={handleNext}
                aria-label="Siguiente testimonio"
              >
                <ArrowRight size={16} strokeWidth={1.75} />
              </button>
            </div>

            <span className={styles.counter}>
              <strong>{pad2(activeIdx + 1)}</strong> / {pad2(stories.length)}
            </span>
          </div>

          <div className={styles.ctaCol}>
            <KineticButton
              href="/contacto"
              label="Conviértete en cliente"
              variant="navy"
            />
            <KineticButton
              href="/portafolio"
              label="Ver portafolio"
              variant="fuchsia"
            />
          </div>
        </div>
      </div>
    </section>
  );
}