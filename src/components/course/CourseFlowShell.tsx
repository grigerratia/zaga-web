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
import styles from './CourseFlow.module.scss';

const STEPS = [
  { num: '01', label: 'Registro' },
  { num: '02', label: 'Pago' },
  { num: '03', label: 'Activación' },
] as const;

export function CourseFlowShell({
  currentStep,
  kicker,
  title,
  summary,
  backHref = '/curso',
  backLabel = 'Volver al curso',
  children,
}: {
  currentStep: 1 | 2 | 3;
  kicker: string;
  title: string;
  summary: ReactNode;
  backHref?: string;
  backLabel?: string;
  children: ReactNode;
}) {
  return (
    <main className={styles.pageWrap}>
      {/* ==================== 1. CABECERA OSCURA ==================== */}
      <section
        className={styles.heroSection}
        data-nav-theme="dark"
        aria-label={title}
      >
        <div className={styles.container}>
          <div className={styles.heroTopBar}>
            <Link href={backHref} className={styles.backLink}>
              <ArrowLeft size={14} strokeWidth={2} />
              <span>{backLabel}</span>
            </Link>

            <ol className={styles.stepper} aria-label="Progreso de inscripción">
              {STEPS.map((step, idx) => {
                const stepNumber = idx + 1;
                const isActive = stepNumber === currentStep;
                const isDone = stepNumber < currentStep;
                return (
                  <li
                    key={step.num}
                    className={`${styles.stepItem} ${
                      isActive ? styles.active : ''
                    } ${isDone ? styles.done : ''}`}
                    aria-current={isActive ? 'step' : undefined}
                  >
                    <span className={styles.stepNum}>{step.num}</span>
                    <span>{step.label}</span>
                    {idx < STEPS.length - 1 && (
                      <span
                        className={`${styles.stepSep} ${
                          isDone ? styles.done : ''
                        }`}
                        aria-hidden="true"
                      />
                    )}
                  </li>
                );
              })}
            </ol>
          </div>

          <span className={styles.heroKicker}>{kicker}</span>

          <BlurScatterText
            as="h1"
            mode="word"
            className={styles.heroTitle}
            lines={[`${title}.`]}
            accentLastChar
            accentClassName={styles.accentDot}
            duration={0.85}
            spread={0.45}
          />

          <div className={styles.heroCurve}>
            <AnimatedCurve width={155} delay={0.22} />
          </div>

          <FadeUp delay={0.14}>
            <p className={styles.heroSummary}>{summary}</p>
          </FadeUp>
        </div>
      </section>

      {/* ==================== 2. CUERPO CLARO ==================== */}
      <section className={styles.bodySection} data-nav-theme="light">
        <motion.div
          className={styles.container}
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: EASE_ZAGA }}
        >
          {children}
        </motion.div>

        <div className={styles.bottomHem} aria-hidden="true" />
      </section>
    </main>
  );
}