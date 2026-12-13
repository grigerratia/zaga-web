'use client';

import { type ReactNode, useRef, useState } from 'react';
import { motion, useInView } from 'framer-motion';

export const EASE_ZAGA = [0.16, 1, 0.3, 1] as const;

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
 * Libera will-change y filter: none al concluir la entrada para no retener capas GPU.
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
  const [settled, setSettled] = useState(false);

  const seed = lines.join('').length + (mode === 'char' ? 7 : 19);
  const totalTokens = lines.reduce(
    (acc, line) =>
      acc +
      (mode === 'word'
        ? line.split(' ').length
        : line.replace(/ /g, '').length),
    0
  );
  let maxDelayIdx = 0;
  let maxOrder = -1;
  for (let i = 0; i < totalTokens; i++) {
    const order = seededOrder(i, seed);
    if (order > maxOrder) {
      maxOrder = order;
      maxDelayIdx = i;
    }
  }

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
                  const isFinalToken = idx === maxDelayIdx;

                  return (
                    <motion.span
                      key={`${lineIdx}-${wordIdx}`}
                      style={{
                        display: 'inline-block',
                        marginRight:
                          wordIdx < words.length - 1 ? '0.26em' : undefined,
                        willChange:
                          shouldShow && !settled
                            ? 'filter, opacity, transform'
                            : 'auto',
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
                      onAnimationComplete={
                        isFinalToken && shouldShow
                          ? () => setSettled(true)
                          : undefined
                      }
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
                      const isFinalToken = idx === maxDelayIdx;

                      return (
                        <motion.span
                          key={`${lineIdx}-${wordIdx}-${charIdx}`}
                          className={isAccent ? accentClassName : undefined}
                          style={{
                            display: 'inline-block',
                            willChange:
                              shouldShow && !settled
                                ? 'filter, opacity, transform'
                                : 'auto',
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
                          onAnimationComplete={
                            isFinalToken && shouldShow
                              ? () => setSettled(true)
                              : undefined
                          }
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
