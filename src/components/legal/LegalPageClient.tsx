'use client';

import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import {
  AnimatedCurve,
  BlurScatterText,
  FadeUp,
} from '@/components/motion/MotionPrimitives';
import { KineticButton } from '@/components/ui/KineticButton';
import styles from './LegalPage.module.scss';

export interface LegalSection {
  id: string;
  num: string;
  title: string;
  paragraphs: string[];
  bullets?: string[];
}

export function LegalPageClient({
  kicker,
  title,
  summary,
  updatedAt,
  sections,
  siblingHref,
  siblingLabel,
}: {
  kicker: string;
  title: string;
  summary: string;
  updatedAt: string;
  sections: LegalSection[];
  siblingHref: string;
  siblingLabel: string;
}) {
  return (
    <div className={styles.pageWrap}>
      {/* ==================== 1. HERO OSCURO COMPACTO ==================== */}
      <section
        className={styles.heroSection}
        data-nav-theme="dark"
        aria-label={title}
      >
        <div className={styles.container}>
          <Link href="/" className={styles.backLink}>
            <ArrowLeft size={14} strokeWidth={2} />
            <span>Volver al inicio</span>
          </Link>

          <span className={styles.heroKicker}>{kicker}</span>

          <BlurScatterText
            as="h1"
            mode="word"
            className={styles.heroTitle}
            lines={[`${title}.`]}
            accentLastChar
            accentClassName={styles.accentDot}
            duration={0.88}
            spread={0.48}
          />

          <div className={styles.heroCurve}>
            <AnimatedCurve width={155} delay={0.25} />
          </div>

          <FadeUp delay={0.14}>
            <div className={styles.heroMetaRow}>
              <p className={styles.heroSummary}>{summary}</p>
              <span className={styles.updatedTag}>
                Actualizado · {updatedAt}
              </span>
            </div>
          </FadeUp>
        </div>
      </section>

      {/* ==================== 2. LECTURA EDITORIAL + ÍNDICE FIJO ==================== */}
      <section
        className={styles.bodySection}
        data-nav-theme="light"
        aria-label={`Contenido de ${title}`}
      >
        <div className={styles.container}>
          <div className={styles.contentGrid}>
            <aside className={styles.tocAside} aria-label="Índice">
              <span className={styles.tocLabel}>Contenido</span>

              <ul className={styles.tocList}>
                {sections.map((sec) => (
                  <li key={sec.id} className={styles.tocItem}>
                    <a href={`#${sec.id}`}>
                      <span>{sec.num}</span>
                      {sec.title}
                    </a>
                  </li>
                ))}
              </ul>

              <div className={styles.siblingBox}>
                <KineticButton
                  href={siblingHref}
                  label={siblingLabel}
                  variant="navy"
                />
              </div>
            </aside>

            <div className={styles.clausesCol}>
              {sections.map((sec) => (
                <article
                  key={sec.id}
                  id={sec.id}
                  className={styles.clauseBlock}
                >
                  <div className={styles.clauseHeader}>
                    <span className={styles.clauseNum}>{sec.num}</span>
                    <h2 className={styles.clauseTitle}>{sec.title}</h2>
                  </div>

                  {sec.paragraphs.map((text) => (
                    <p key={text} className={styles.clauseParagraph}>
                      {text}
                    </p>
                  ))}

                  {sec.bullets && sec.bullets.length > 0 && (
                    <ul className={styles.clauseList}>
                      {sec.bullets.map((item) => (
                        <li key={item}>{item}</li>
                      ))}
                    </ul>
                  )}
                </article>
              ))}

              <div className={styles.closingRow}>
                <p>
                  ¿Tienes alguna duda sobre este documento? Escríbenos directo.
                </p>
                <KineticButton
                  href="/contacto"
                  label="Contactar a ZAGA"
                  variant="fuchsia"
                />
              </div>
            </div>
          </div>
        </div>

        <div className={styles.bottomHem} aria-hidden="true" />
      </section>
    </div>
  );
}