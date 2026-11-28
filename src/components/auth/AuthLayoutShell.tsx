'use client';

import type { ReactNode } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { ArrowLeft } from 'lucide-react';
import {
  AnimatedCurve,
  BlurScatterText,
  EASE_ZAGA,
  FadeUp,
} from '@/components/motion/MotionPrimitives';
import styles from './AuthShell.module.scss';

export function AuthLayoutShell({
  kicker,
  titleLines,
  brandCopy,
  footerLabel,
  children,
}: {
  kicker: string;
  titleLines: string[];
  brandCopy: string;
  footerLabel: string;
  children: ReactNode;
}) {
  return (
    <main className={styles.authPage}>
      {/* ==================== IZQUIERDA OSCURA: IDENTIDAD ==================== */}
      <section className={styles.brandPanel} aria-label="ZAGA Estudio Creativo">
        <div className={styles.brandTop}>
          <Link href="/" className={styles.backLink}>
            <ArrowLeft size={14} strokeWidth={2} />
            <span>Volver al sitio</span>
          </Link>
          <span className={styles.brandMark}>ZAGA</span>
        </div>

        <div className={styles.brandBody}>
          <span className={styles.brandKicker}>{kicker}</span>

          <BlurScatterText
            as="h1"
            mode="word"
            className={styles.brandTitle}
            lines={titleLines}
            accentLastChar
            accentClassName={styles.accentDot}
            duration={0.85}
            spread={0.45}
          />

          <div className={styles.brandCurve}>
            <AnimatedCurve width={155} delay={0.25} />
          </div>

          <FadeUp delay={0.14}>
            <p className={styles.brandCopy}>{brandCopy}</p>
          </FadeUp>
        </div>

        <div className={styles.brandFooter}>
          <span>{footerLabel}</span>
          <strong>ZAGA Estudio Creativo</strong>
        </div>
      </section>

      {/* ==================== DERECHA CLARA: FORMULARIO ==================== */}
      <section className={styles.formPanel}>
        <motion.div
          className={styles.formFrame}
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: EASE_ZAGA }}
        >
          <span className={styles.cornerTL} aria-hidden="true" />
          <span className={styles.cornerBR} aria-hidden="true" />
          {children}
        </motion.div>
      </section>
    </main>
  );
}