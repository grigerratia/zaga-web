'use client';

import { useEffect, useRef, useState } from 'react';
import {
  motion,
  type MotionValue,
  useMotionValueEvent,
  useScroll,
  useTransform,
} from 'framer-motion';
import { EASE_ZAGA } from '@/components/motion/MotionPrimitives';
import { KineticButton } from '@/components/ui/KineticButton';
import styles from './ClosingCta.module.scss';

const CYLINDER_ITEMS = [
  { id: 'kicker', type: 'kicker' as const, offset: 0 },
  { id: 'p1', type: 'p1' as const, offset: 16 },
  { id: 'p2', type: 'p2' as const, offset: 28.5 },
  { id: 'p3', type: 'p3' as const, offset: 41 },
  { id: 'p4', type: 'p4' as const, offset: 53.5 },
  // Separación deliberada para destacar el cierre del tambor
  { id: 'highlight', type: 'highlight' as const, offset: 88 },
  { id: 'cta', type: 'cta' as const, offset: 116 },
];

const HIGHLIGHT_TEXT = 'Hablemos de tu marca';
const HIGHLIGHT_OFFSET = 88;
const TITLE_LINES = ['Hablemos de', 'tu marca.'];

function charScatter(lineIdx: number, charIdx: number): number {
  const seed =
    Math.sin((lineIdx + 1) * 37.13 + (charIdx + 1) * 19.71) * 43758.5453;
  return seed - Math.floor(seed);
}

function CylinderSlide({
  angleOffset,
  drumRotation,
  radius,
  interactive = false,
  children,
}: {
  angleOffset: number;
  drumRotation: MotionValue<number>;
  radius: number;
  interactive?: boolean;
  children: React.ReactNode;
}) {
  const angle = useTransform(drumRotation, (rot) => rot - angleOffset);

  // En 0° el elemento queda exacto en Z=0px (escala 1:1, completamente nítido)
  const transform = useTransform(angle, (deg) => {
    const clamped = Math.max(-96, Math.min(96, deg));
    return `translate3d(-50%, -50%, -${radius}px) rotateX(${clamped.toFixed(2)}deg) translate3d(0, 0, ${radius}px)`;
  });

  const opacity = useTransform(
    angle,
    [-90, -68, 0, 68, 90],
    [0, 0.92, 1, 0.92, 0]
  );

  const pointerEvents = useTransform(angle, (deg) =>
    interactive && Math.abs(deg) < 62 ? 'auto' : 'none'
  );

  return (
    <motion.div
      className={styles.cylinderItem}
      style={{ transform, opacity, pointerEvents }}
    >
      {children}
    </motion.div>
  );
}

export function ClosingCta({ whatsapp }: { whatsapp: string }) {
  const trackRef = useRef<HTMLElement | null>(null);
  const [isRevealed, setIsRevealed] = useState(false);
  const [highlightActive, setHighlightActive] = useState(false);
  const [radius, setRadius] = useState(390);

  useEffect(() => {
    function updateRadius() {
      setRadius(window.innerWidth <= 860 ? 260 : 390);
    }
    updateRadius();
    window.addEventListener('resize', updateRadius);
    return () => window.removeEventListener('resize', updateRadius);
  }, []);

  const { scrollYProgress } = useScroll({
    target: trackRef,
    offset: ['start end', 'end end'],
  });

  // 0 -> 0.32: entra la sección llevando el inicio del párrafo al centro;
  // 0.32 -> 0.80: recorre el párrafo, destaca "Hablemos de tu marca" y saca los botones arriba
  const drumRotation = useTransform(
    scrollYProgress,
    [0, 0.32, 0.8],
    [-42, 16, 208]
  );

  // Dispara el blur-in de "Hablemos de tu marca" justo al asomar en el arco inferior
  useMotionValueEvent(drumRotation, 'change', (rot) => {
    const highlightAngle = rot - HIGHLIGHT_OFFSET;
    if (highlightAngle >= -54 && !highlightActive) {
      setHighlightActive(true);
    } else if (highlightAngle < -64 && highlightActive) {
      setHighlightActive(false);
    }
  });

  // Al salir los botones por arriba (0.78), dispara la reaparición final con blur + curva
  useMotionValueEvent(scrollYProgress, 'change', (v) => {
    if (v >= 0.78 && !isRevealed) {
      setIsRevealed(true);
    } else if (v < 0.74 && isRevealed) {
      setIsRevealed(false);
    }
  });

  const cleanWa = whatsapp.replace(/\D/g, '') || '584120837354';
  const whatsappHref = `https://wa.me/${cleanWa}?text=${encodeURIComponent(
    'Hola ZAGA Estudio Creativo, vengo desde la web y me gustaría conversar sobre mi marca.'
  )}`;

  const highlightChars = Array.from(HIGHLIGHT_TEXT);

  return (
    <section
      ref={trackRef}
      className={styles.track}
      aria-label="Contacto y cierre de ZAGA"
    >
      <div className={styles.stickyStage} data-nav-theme="light">
        {/* FASE 1: Cilindro 3D nítido con párrafo unido + destaque con blur-in + botones clicables */}
        <div
          className={styles.cylinderViewport}
          style={{ visibility: isRevealed ? 'hidden' : 'visible' }}
          aria-hidden={isRevealed}
        >
          {CYLINDER_ITEMS.map((item) => (
            <CylinderSlide
              key={item.id}
              angleOffset={item.offset}
              drumRotation={drumRotation}
              radius={radius}
              interactive={item.type === 'cta'}
            >
              {item.type === 'kicker' && (
                <span className={styles.drumKicker}>
                  + Siguiente paso · ZAGA +
                </span>
              )}
              {item.type === 'p1' && (
                <span className={styles.drumParagraphLine}>
                  Menos ruido, más dirección
                </span>
              )}
              {item.type === 'p2' && (
                <span className={styles.drumParagraphLine}>
                  visual y sistemas con{' '}
                  <span className={styles.drumAccent}>IA</span>
                </span>
              )}
              {item.type === 'p3' && (
                <span className={styles.drumParagraphLine}>
                  para darle claridad y peso
                </span>
              )}
              {item.type === 'p4' && (
                <span className={styles.drumParagraphLine}>
                  a cada pieza de tu contenido
                </span>
              )}
              {item.type === 'highlight' && (
                <span className={styles.drumHighlight}>
                  {highlightChars.map((char, charIdx) => (
                    <motion.span
                      key={charIdx}
                      className={styles.char}
                      initial={false}
                      animate={
                        highlightActive
                          ? { opacity: 1, scale: 1, filter: 'blur(0px)' }
                          : { opacity: 0, scale: 1.08, filter: 'blur(14px)' }
                      }
                      transition={{
                        duration: highlightActive ? 0.72 : 0.2,
                        delay: highlightActive
                          ? 0.04 + charScatter(3, charIdx) * 0.34
                          : 0,
                        ease: EASE_ZAGA,
                      }}
                    >
                      {char === ' ' ? '\u00A0' : char}
                    </motion.span>
                  ))}
                </span>
              )}
              {item.type === 'cta' && (
                <div className={styles.drumButtons}>
                  <KineticButton
                    href="/contacto"
                    label="Solicitar propuesta"
                    variant="fuchsia"
                  />
                  <KineticButton
                    href={whatsappHref}
                    external
                    label="WhatsApp directo"
                    variant="navy"
                  />
                </div>
              )}
            </CylinderSlide>
          ))}
        </div>

        {/* FASE 2 Y 3: Reaparición completa desde blur y trazado de la curva fucsia */}
        <div
          className={styles.revealStage}
          style={{ pointerEvents: isRevealed ? 'auto' : 'none' }}
          aria-hidden={!isRevealed}
        >
          <div className={styles.container}>
            <div className={styles.grid}>
              <div className={styles.leftCol}>
                <motion.span
                  className={styles.kicker}
                  initial={false}
                  animate={
                    isRevealed
                      ? { opacity: 1, y: 0, filter: 'blur(0px)' }
                      : { opacity: 0, y: 12, filter: 'blur(10px)' }
                  }
                  transition={{
                    duration: isRevealed ? 0.65 : 0.25,
                    delay: isRevealed ? 0.04 : 0,
                    ease: EASE_ZAGA,
                  }}
                >
                  Siguiente paso
                </motion.span>

                <h2 className={styles.title} aria-label="Hablemos de tu marca.">
                  {TITLE_LINES.map((line, lineIdx) => {
                    const chars = Array.from(line);
                    const isLastLine = lineIdx === TITLE_LINES.length - 1;

                    return (
                      <span
                        key={line}
                        className={styles.titleLine}
                        aria-hidden="true"
                      >
                        {chars.map((char, charIdx) => {
                          const isAccent =
                            isLastLine && charIdx === chars.length - 1;
                          const scatterDelay = isRevealed
                            ? 0.06 + charScatter(lineIdx, charIdx) * 0.34
                            : 0;

                          return (
                            <motion.span
                              key={`${lineIdx}-${charIdx}`}
                              className={`${styles.char} ${
                                isAccent ? styles.accentDot : ''
                              }`}
                              initial={false}
                              animate={
                                isRevealed
                                  ? {
                                      opacity: 1,
                                      scale: 1,
                                      filter: 'blur(0px)',
                                    }
                                  : {
                                      opacity: 0,
                                      scale: 1.06,
                                      filter: 'blur(14px)',
                                    }
                              }
                              transition={{
                                duration: isRevealed ? 0.72 : 0.22,
                                delay: scatterDelay,
                                ease: EASE_ZAGA,
                              }}
                            >
                              {char === ' ' ? '\u00A0' : char}
                            </motion.span>
                          );
                        })}
                      </span>
                    );
                  })}
                </h2>

                {/* Curva fucsia como remate final */}
                <div className={styles.curveWrap} aria-hidden="true">
                  <svg
                    className={styles.curveSvg}
                    viewBox="0 0 205 34"
                    fill="none"
                  >
                    <motion.path
                      d="M6 10C60 34 142 34 198 8"
                      stroke="#F0325A"
                      strokeWidth="7"
                      strokeLinecap="butt"
                      initial={false}
                      animate={
                        isRevealed
                          ? { pathLength: 1, opacity: 1 }
                          : { pathLength: 0, opacity: 0 }
                      }
                      transition={{
                        pathLength: {
                          duration: isRevealed ? 0.78 : 0.2,
                          delay: isRevealed ? 0.62 : 0,
                          ease: EASE_ZAGA,
                        },
                        opacity: {
                          duration: 0.18,
                          delay: isRevealed ? 0.58 : 0,
                        },
                      }}
                    />
                  </svg>
                </div>
              </div>

              <div className={styles.rightCol}>
                <motion.p
                  className={styles.lead}
                  initial={false}
                  animate={
                    isRevealed
                      ? { opacity: 1, y: 0, filter: 'blur(0px)' }
                      : { opacity: 0, y: 16, filter: 'blur(12px)' }
                  }
                  transition={{
                    duration: isRevealed ? 0.75 : 0.24,
                    delay: isRevealed ? 0.22 : 0,
                    ease: EASE_ZAGA,
                  }}
                >
                  Cuéntanos tu objetivo y armamos una propuesta clara o te
                  ayudamos a dar el paso con el curso de IA.
                </motion.p>

                <motion.span
                  className={styles.rightRule}
                  aria-hidden="true"
                  initial={false}
                  animate={
                    isRevealed
                      ? { scaleX: 1, opacity: 1 }
                      : { scaleX: 0, opacity: 0 }
                  }
                  transition={{
                    duration: isRevealed ? 0.7 : 0.2,
                    delay: isRevealed ? 0.34 : 0,
                    ease: EASE_ZAGA,
                  }}
                />

                <motion.div
                  className={styles.actions}
                  initial={false}
                  animate={
                    isRevealed
                      ? { opacity: 1, y: 0, filter: 'blur(0px)' }
                      : { opacity: 0, y: 14, filter: 'blur(12px)' }
                  }
                  transition={{
                    duration: isRevealed ? 0.75 : 0.24,
                    delay: isRevealed ? 0.36 : 0,
                    ease: EASE_ZAGA,
                  }}
                >
                  <KineticButton
                    href="/contacto"
                    label="Solicitar propuesta"
                    variant="fuchsia"
                  />
                  <KineticButton
                    href={whatsappHref}
                    external
                    label="WhatsApp directo"
                    variant="navy"
                  />
                </motion.div>
              </div>
            </div>
          </div>
        </div>

        <div className={styles.bottomEdge} aria-hidden="true" />
      </div>
    </section>
  );
}