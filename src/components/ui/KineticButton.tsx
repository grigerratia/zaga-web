'use client';

import { useState } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import { EASE_ZAGA } from '@/components/motion/MotionPrimitives';
import styles from './KineticButton.module.scss';

export type KineticButtonVariant =
  | 'fuchsia'
  | 'navy'
  | 'light'
  | 'lightFuchsia';

interface KineticButtonProps {
  label: string;
  href?: string;
  external?: boolean;
  onClick?: () => void;
  type?: 'button' | 'submit';
  variant?: KineticButtonVariant;
  className?: string;
}

const SHIFT_PX = 40;

export function KineticButton({
  label,
  href,
  external = false,
  onClick,
  type = 'button',
  variant = 'navy',
  className = '',
}: KineticButtonProps) {
  const [hovered, setHovered] = useState(false);

  const chars = Array.from(label);
  const total = chars.length;
  // Mantiene el tiempo total ágil sin importar si el texto es corto o largo
  const staggerStep = total > 1 ? Math.min(0.02, 0.24 / (total - 1)) : 0;

  const content = (
    <>
      <span className={styles.inner} aria-hidden="true">
        {/* Flecha izquierda (entra desde la izquierda al hacer hover) */}
        <motion.span
          className={styles.arrowLeft}
          initial={false}
          animate={
            hovered
              ? { x: 0, y: '-50%', opacity: 1 }
              : { x: -18, y: '-50%', opacity: 0 }
          }
          transition={
            hovered
              ? {
                  type: 'spring',
                  stiffness: 290,
                  damping: 22,
                  delay: 0.24,
                }
              : {
                  duration: 0.22,
                  ease: EASE_ZAGA,
                  delay: 0,
                }
          }
        >
          <ArrowRight size={13} strokeWidth={2} />
        </motion.span>

        {/* Letras encadenadas estilo resorte */}
        <span className={styles.label}>
          {chars.map((char, idx) => {
            // Al entrar: sale primero la última letra (derecha → izquierda)
            // Al salir: vuelve primero la primera letra (izquierda → derecha)
            const order = hovered ? total - 1 - idx : idx;
            const delay = order * staggerStep;

            return (
              <motion.span
                key={`${idx}-${char}`}
                className={styles.char}
                initial={false}
                animate={{ x: hovered ? SHIFT_PX : 0 }}
                transition={{
                  type: 'spring',
                  stiffness: 275,
                  damping: 23,
                  mass: 0.62,
                  delay,
                }}
              >
                {char === ' ' ? '\u00A0' : char}
              </motion.span>
            );
          })}
        </span>

        {/* Flecha derecha (sale hacia la derecha al hacer hover) */}
        <motion.span
          className={styles.arrowRight}
          initial={false}
          animate={
            hovered
              ? { x: 18, y: '-50%', opacity: 0 }
              : { x: 0, y: '-50%', opacity: 1 }
          }
          transition={
            hovered
              ? {
                  duration: 0.22,
                  ease: EASE_ZAGA,
                  delay: 0,
                }
              : {
                  type: 'spring',
                  stiffness: 290,
                  damping: 22,
                  delay: 0.24,
                }
          }
        >
          <ArrowRight size={13} strokeWidth={2} />
        </motion.span>
      </span>

      {/* Relevo de línea inferior: sale por la derecha y entra desde la izquierda (y viceversa) */}
      <span className={styles.lineTrack} aria-hidden="true">
        <motion.span
          className={styles.lineBase}
          initial={false}
          animate={{ x: hovered ? '104%' : '0%' }}
          transition={{
            duration: hovered ? 0.36 : 0.48,
            delay: hovered ? 0 : 0.2,
            ease: EASE_ZAGA,
          }}
        />
        <motion.span
          className={styles.lineHover}
          initial={false}
          animate={{ x: hovered ? '0%' : '-104%' }}
          transition={{
            duration: hovered ? 0.48 : 0.36,
            delay: hovered ? 0.2 : 0,
            ease: EASE_ZAGA,
          }}
        />
      </span>
    </>
  );

  const classes = `${styles.btn} ${styles[`btn--${variant}`]} ${className}`;
  const interactionProps = {
    onMouseEnter: () => setHovered(true),
    onMouseLeave: () => setHovered(false),
    onFocus: () => setHovered(true),
    onBlur: () => setHovered(false),
    'aria-label': label,
    className: classes,
  };

  if (href && external) {
    return (
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        {...interactionProps}
      >
        {content}
      </a>
    );
  }

  if (href) {
    return (
      <Link href={href} {...interactionProps}>
        {content}
      </Link>
    );
  }

  return (
    <button type={type} onClick={onClick} {...interactionProps}>
      {content}
    </button>
  );
}