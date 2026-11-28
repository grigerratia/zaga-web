'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { EASE_ZAGA } from '@/components/motion/MotionPrimitives';

type AnimPhase = 'idle' | 'scatter' | 'type';

interface SplitBlurTypeTextProps {
  text: string;
  /** Incrementa este contador desde un contenedor padre (ej. <li>) para disparar el efecto */
  triggerCount?: number;
  /** Si es true, también se dispara al pasar el cursor directo sobre el texto */
  selfHover?: boolean;
  className?: string;
}

export function SplitBlurTypeText({
  text,
  triggerCount = 0,
  selfHover = false,
  className = '',
}: SplitBlurTypeTextProps) {
  const [phase, setPhase] = useState<AnimPhase>('idle');
  const [runId, setRunId] = useState(0);
  const timersRef = useRef<number[]>([]);
  const lastTriggerRef = useRef(triggerCount);

  const clearTimers = useCallback(() => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  }, []);

  const playSequence = useCallback(() => {
    clearTimers();
    setRunId((id) => id + 1);
    setPhase('scatter');

    const totalChars = Array.from(text).length;
    // Fase 1 (arriba/abajo alterno + blur): pausada y clara (~390 ms)
    const scatterMs = 390;
    // Fase 2 (máquina de escribir con blur): fluida y legible sin apresurarse
    const typeStepSec = Math.min(0.028, 0.65 / Math.max(totalChars, 1));
    const totalTypeMs = Math.round(totalChars * typeStepSec * 1000) + 340;

    const t1 = window.setTimeout(() => {
      setPhase('type');
    }, scatterMs);

    const t2 = window.setTimeout(() => {
      setPhase('idle');
    }, scatterMs + totalTypeMs);

    timersRef.current = [t1, t2];
  }, [clearTimers, text]);

  useEffect(() => {
    if (triggerCount !== lastTriggerRef.current) {
      lastTriggerRef.current = triggerCount;
      const raf = window.requestAnimationFrame(() => {
        playSequence();
      });
      return () => window.cancelAnimationFrame(raf);
    }
    return undefined;
  }, [triggerCount, playSequence]);

  useEffect(() => clearTimers, [clearTimers]);

  const words = text.split(' ');
  const totalChars = Array.from(text).length;
  const scatterStep = Math.min(0.012, 0.16 / Math.max(totalChars, 1));
  const typeStep = Math.min(0.028, 0.65 / Math.max(totalChars, 1));

  let runningIdx = 0;

  return (
    <span
      className={className}
      style={{
        position: 'relative',
        display: 'block',
        width: '100%',
        fontKerning: 'none',
        fontVariantLigatures: 'none',
      }}
      onMouseEnter={selfHover ? playSequence : undefined}
    >
      {/* Mantiene el ancho/alto exacto para evitar saltos de layout */}
      <span
        style={{
          display: 'block',
          visibility: phase === 'idle' ? 'visible' : 'hidden',
        }}
      >
        {text}
      </span>

      {phase !== 'idle' && (
        <span
          aria-hidden="true"
          style={{
            position: 'absolute',
            inset: 0,
            pointerEvents: 'none',
          }}
        >
          {words.map((word, wIdx) => {
            const chars = Array.from(word);
            return (
              <span key={wIdx}>
                <span style={{ display: 'inline-block', whiteSpace: 'nowrap' }}>
                  {chars.map((char, cIdx) => {
                    const idx = runningIdx++;
                    const isEven = idx % 2 === 0;

                    if (phase === 'scatter') {
                      return (
                        <motion.span
                          key={`sc-${runId}-${idx}`}
                          style={{
                            display: 'inline-block',
                            willChange: 'transform, opacity, filter',
                          }}
                          initial={{ y: 0, opacity: 1, filter: 'blur(0px)' }}
                          animate={{
                            y: isEven ? -13 : 13,
                            opacity: 0,
                            filter: 'blur(8px)',
                          }}
                          transition={{
                            duration: 0.34,
                            delay: idx * scatterStep,
                            ease: [0.4, 0, 1, 1],
                          }}
                        >
                          {char}
                        </motion.span>
                      );
                    }

                    return (
                      <motion.span
                        key={`ty-${runId}-${idx}-${cIdx}`}
                        style={{
                          display: 'inline-block',
                          willChange: 'opacity, filter, transform',
                        }}
                        initial={{
                          opacity: 0,
                          filter: 'blur(9px)',
                          scale: 1.05,
                        }}
                        animate={{
                          opacity: 1,
                          filter: 'blur(0px)',
                          scale: 1,
                        }}
                        transition={{
                          duration: 0.3,
                          delay: idx * typeStep,
                          ease: EASE_ZAGA,
                        }}
                      >
                        {char}
                      </motion.span>
                    );
                  })}
                </span>
                {wIdx < words.length - 1 ? ' ' : ''}
              </span>
            );
          })}
        </span>
      )}
    </span>
  );
}