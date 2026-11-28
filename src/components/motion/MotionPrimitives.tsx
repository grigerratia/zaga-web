'use client';

import { type ReactNode, useRef } from 'react';
import { motion, useInView, useMotionValue, useSpring } from 'framer-motion';

export const EASE_ZAGA = [0.16, 1, 0.3, 1] as const;

/**
 * Revelado enmascarado tipo cortina (overflow: hidden) línea por línea.
 * Observa el contenedor exterior sin transformar para que IntersectionObserver siempre dispare.
 */
export function MaskText({
  lines,
  as = 'h2',
  className = '',
  delay = 0,
  stagger = 0.09,
  immediate = false,
}: {
  lines: ReactNode[];
  as?: 'h1' | 'h2' | 'h3' | 'p' | 'div' | 'span';
  className?: string;
  delay?: number;
  stagger?: number;
  immediate?: boolean;
}) {
  const Tag = as;
  const ref = useRef<HTMLSpanElement | null>(null);
  const isInView = useInView(ref, { once: true, amount: 0.1 });
  const shouldShow = immediate || isInView;

  return (
    <Tag className={className}>
      <span ref={ref} style={{ display: 'block' }}>
        {lines.map((line, idx) => (
          <span
            key={idx}
            style={{
              display: 'block',
              overflow: 'hidden',
              paddingBottom: '0.09em',
              marginBottom: '-0.05em',
            }}
          >
            <motion.span
              style={{ display: 'block', willChange: 'transform, opacity' }}
              initial={{ y: '115%', opacity: 0.001 }}
              animate={
                shouldShow
                  ? { y: '0%', opacity: 1 }
                  : { y: '115%', opacity: 0.001 }
              }
              transition={{
                duration: 0.95,
                delay: delay + idx * stagger,
                ease: EASE_ZAGA,
              }}
            >
              {line}
            </motion.span>
          </span>
        ))}
      </span>
    </Tag>
  );
}

/**
 * Revelado suave para bloques de apoyo (párrafos, enlaces, métricas).
 */
export function FadeUp({
  children,
  delay = 0,
  className = '',
}: {
  children: ReactNode;
  delay?: number;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement | null>(null);
  const isInView = useInView(ref, { once: true, amount: 0.1 });

  return (
    <div ref={ref} className={className}>
      <motion.div
        initial={{ opacity: 0, y: 28 }}
        animate={isInView ? { opacity: 1, y: 0 } : { opacity: 0, y: 28 }}
        transition={{ duration: 0.85, delay, ease: EASE_ZAGA }}
      >
        {children}
      </motion.div>
    </div>
  );
}

/**
 * Revelado de imagen tipo cortina (clip-path + escala inversa suave).
 */
export function CurtainMedia({
  children,
  className = '',
  delay = 0,
}: {
  children: ReactNode;
  className?: string;
  delay?: number;
}) {
  const ref = useRef<HTMLDivElement | null>(null);
  const isInView = useInView(ref, { once: true, amount: 0.1 });

  return (
    <div ref={ref} className={className} style={{ overflow: 'hidden' }}>
      <motion.div
        style={{ width: '100%', height: '100%', willChange: 'clip-path' }}
        initial={{ clipPath: 'inset(100% 0% 0% 0%)' }}
        animate={
          isInView
            ? { clipPath: 'inset(0% 0% 0% 0%)' }
            : { clipPath: 'inset(100% 0% 0% 0%)' }
        }
        transition={{ duration: 1.05, delay, ease: EASE_ZAGA }}
      >
        <motion.div
          style={{ width: '100%', height: '100%', willChange: 'transform' }}
          initial={{ scale: 1.16 }}
          animate={isInView ? { scale: 1 } : { scale: 1.16 }}
          transition={{ duration: 1.2, delay, ease: EASE_ZAGA }}
        >
          {children}
        </motion.div>
      </motion.div>
    </div>
  );
}

/**
 * Efecto magnético sutil para botones principales.
 */
export function Magnetic({
  children,
  strength = 0.22,
}: {
  children: ReactNode;
  strength?: number;
}) {
  const ref = useRef<HTMLDivElement | null>(null);
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const springX = useSpring(x, { stiffness: 220, damping: 18, mass: 0.4 });
  const springY = useSpring(y, { stiffness: 220, damping: 18, mass: 0.4 });

  function handleMove(e: React.MouseEvent<HTMLDivElement>) {
    if (!ref.current || window.innerWidth <= 900) return;
    const rect = ref.current.getBoundingClientRect();
    const dx = e.clientX - (rect.left + rect.width / 2);
    const dy = e.clientY - (rect.top + rect.height / 2);
    x.set(dx * strength);
    y.set(dy * strength);
  }

  function handleLeave() {
    x.set(0);
    y.set(0);
  }

  return (
    <motion.div
      ref={ref}
      style={{ display: 'inline-block', x: springX, y: springY }}
      onMouseMove={handleMove}
      onMouseLeave={handleLeave}
    >
      {children}
    </motion.div>
  );
}

/**
 * Curva fucsia gruesa fiel al logo, dibujándose al entrar en pantalla.
 */
export function AnimatedCurve({
  width = 200,
  className = '',
  delay = 0.35,
  immediate = false,
}: {
  width?: number;
  className?: string;
  delay?: number;
  immediate?: boolean;
}) {
  const ref = useRef<SVGSVGElement | null>(null);
  const isInView = useInView(ref, { once: true, amount: 0.2 });
  const shouldShow = immediate || isInView;

  return (
    <svg
      ref={ref}
      width={width}
      height={Math.round(width * 0.2)}
      viewBox="0 0 180 36"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <motion.path
        d="M8 6C54 30 126 30 172 6"
        stroke="#F0325A"
        strokeWidth="11"
        strokeLinecap="butt"
        initial={{ pathLength: 0, opacity: 0.2 }}
        animate={
          shouldShow
            ? { pathLength: 1, opacity: 1 }
            : { pathLength: 0, opacity: 0.2 }
        }
        transition={{ duration: 1.05, delay, ease: EASE_ZAGA }}
      />
    </svg>
  );

  
}

/**
 * Genera un número pseudoaleatorio estable entre 0 y 1 (sin errores de hidratación SSR).
 */
function seededOrder(index: number, seed: number): number {
  const x = Math.sin((index + 1) * 12.9898 + seed * 78.233) * 43758.5453;
  return x - Math.floor(x);
}

/**
 * Revelado cinematográfico de títulos: palabras o letras entran en orden salteado
 * pasando de desenfoque (blur) y opacidad 0 a enfoque nítido.
 */
export function BlurScatterText({
  lines,
  as = 'h2',
  mode = 'char',
  className = '',
  delay = 0,
  duration = 0.85,
  spread = 0.55,
  blurPx = 16,
  accentLastChar = false,
  accentClassName = '',
  immediate = false,
}: {
  lines: string[];
  as?: 'h1' | 'h2' | 'h3' | 'p' | 'div' | 'span';
  /** 'char' saltea letras/sílabas; 'word' saltea palabras completas */
  mode?: 'char' | 'word';
  className?: string;
  /** Retraso inicial antes de empezar */
  delay?: number;
  /** Duración del enfoque de cada letra o palabra (súbelo para más lentitud) */
  duration?: number;
  /** Ventana de tiempo total en la que se reparten los elementos salteados */
  spread?: number;
  /** Nivel inicial de desenfoque en píxeles */
  blurPx?: number;
  /** Resalta el último carácter (ej. el punto fucsia de ZAGA) */
  accentLastChar?: boolean;
  accentClassName?: string;
  immediate?: boolean;
}) {
  const Tag = as;
  const ref = useRef<HTMLSpanElement | null>(null);
  const isInView = useInView(ref, { once: true, amount: 0.15 });
  const shouldShow = immediate || isInView;

  const seed = lines.join('').length + (mode === 'char' ? 7 : 19);
  let tokenCounter = 0;

  return (
    <Tag
      className={className}
      aria-label={lines.join(' ')}
      style={as === 'span' ? { display: 'block' } : undefined}
      >
      <span ref={ref} style={{ display: 'block' }} aria-hidden="true">
        {lines.map((line, lineIdx) => {
          const isLastLine = lineIdx === lines.length - 1;
          const words = line.split(' ');

          return (
            <span key={lineIdx} style={{ display: 'block' }}>
              {words.map((word, wordIdx) => {
                const isLastWord = isLastLine && wordIdx === words.length - 1;

                if (mode === 'word') {
                  const idx = tokenCounter++;
                  const itemDelay = delay + seededOrder(idx, seed) * spread;
                  const splitAccent =
                    accentLastChar && isLastWord && word.length > 1;

                  return (
                    <motion.span
                      key={`${lineIdx}-${wordIdx}`}
                      style={{
                        display: 'inline-block',
                        marginRight:
                          wordIdx < words.length - 1 ? '0.26em' : undefined,
                        willChange: 'filter, opacity, transform',
                      }}
                      initial={{
                        opacity: 0,
                        filter: `blur(${blurPx}px)`,
                        scale: 1.04,
                      }}
                      animate={
                        shouldShow
                          ? { opacity: 1, filter: 'blur(0px)', scale: 1 }
                          : {
                              opacity: 0,
                              filter: `blur(${blurPx}px)`,
                              scale: 1.04,
                            }
                      }
                      transition={{
                        duration,
                        delay: itemDelay,
                        ease: EASE_ZAGA,
                      }}
                    >
                      {splitAccent ? (
                        <>
                          {word.slice(0, -1)}
                          <span className={accentClassName}>
                            {word.slice(-1)}
                          </span>
                        </>
                      ) : (
                        word
                      )}
                    </motion.span>
                  );
                }

                // Modo 'char': envuelve cada palabra para no partir líneas a mitad de palabra
                const chars = Array.from(word);
                return (
                  <span
                    key={`${lineIdx}-${wordIdx}`}
                    style={{
                      display: 'inline-block',
                      whiteSpace: 'nowrap',
                      marginRight:
                        wordIdx < words.length - 1 ? '0.26em' : undefined,
                    }}
                  >
                    {chars.map((char, charIdx) => {
                      const idx = tokenCounter++;
                      const itemDelay = delay + seededOrder(idx, seed) * spread;
                      const isAccent =
                        accentLastChar &&
                        isLastWord &&
                        charIdx === chars.length - 1;

                      return (
                        <motion.span
                          key={`${lineIdx}-${wordIdx}-${charIdx}`}
                          className={isAccent ? accentClassName : undefined}
                          style={{
                            display: 'inline-block',
                            willChange: 'filter, opacity, transform',
                          }}
                          initial={{
                            opacity: 0,
                            filter: `blur(${blurPx}px)`,
                            scale: 1.06,
                          }}
                          animate={
                            shouldShow
                              ? { opacity: 1, filter: 'blur(0px)', scale: 1 }
                              : {
                                  opacity: 0,
                                  filter: `blur(${blurPx}px)`,
                                  scale: 1.06,
                                }
                          }
                          transition={{
                            duration,
                            delay: itemDelay,
                            ease: EASE_ZAGA,
                          }}
                        >
                          {char}
                        </motion.span>
                      );
                    })}
                  </span>
                );
              })}
            </span>
          );
        })}
      </span>
    </Tag>
  );
}