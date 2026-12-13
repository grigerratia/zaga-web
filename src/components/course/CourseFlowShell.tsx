import type { ReactNode } from 'react';
import Link from 'next/link';
import { ArrowLeft, Check } from 'lucide-react';
import styles from './CourseFlow.module.scss';

const STEPS = [
  { num: 1, label: 'Datos' },
  { num: 2, label: 'Pago' },
  { num: 3, label: 'Listo' },
] as const;

export function CourseFlowShell({
  currentStep,
  title,
  subtitle,
  backHref = '/curso',
  backLabel = 'Volver al curso',
  children,
}: {
  currentStep: 1 | 2 | 3;
  title: string;
  subtitle?: ReactNode;
  backHref?: string;
  backLabel?: string;
  children: ReactNode;
}) {
  return (
    <main className={styles.pageWrap} data-nav-theme="light">
      <div className={styles.container}>
        <header className={styles.headerWrap}>
          <div className={styles.topBar}>
            <Link href={backHref} className={styles.backLink}>
              <ArrowLeft size={15} strokeWidth={2} />
              <span>{backLabel}</span>
            </Link>

            <ol className={styles.stepper} aria-label="Progreso de inscripción">
              {STEPS.map((step, idx) => {
                const isActive = step.num === currentStep;
                const isDone = step.num < currentStep;
                return (
                  <li
                    key={step.num}
                    className={`${styles.stepItem} ${
                      isActive ? styles.active : ''
                    } ${isDone ? styles.done : ''}`}
                    aria-current={isActive ? 'step' : undefined}
                  >
                    <span className={styles.stepDot} aria-hidden="true">
                      {isDone ? <Check size={12} strokeWidth={2.6} /> : step.num}
                    </span>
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

          <h1 className={styles.pageTitle}>{title}</h1>
          {subtitle && <p className={styles.pageSubtitle}>{subtitle}</p>}
        </header>

        {children}
      </div>
    </main>
  );
}
