'use client';

import Link from 'next/link';
import { BlurScatterText, FadeUp } from '@/components/motion/MotionPrimitives';
import { KineticButton } from '@/components/ui/KineticButton';
import styles from './CourseCatalog.module.scss';

export interface CourseCatalogItem {
  id: string;
  slug: string;
  title: string;
  lead: string;
  coverImage: string;
  price: number;
  comparePrice: number;
  isLaunchActive: boolean;
  savingsPct: number;
  moduleCount: number;
}

function pad2(n: number): string {
  return String(Math.max(0, Math.floor(n))).padStart(2, '0');
}

export function CourseCatalog({ courses }: { courses: CourseCatalogItem[] }) {
  return (
    <div className={styles.pageWrap}>
      <section
        className={styles.heroSection}
        data-nav-theme="dark"
        aria-label="Catálogo de formación ZAGA"
      >
        <div className={`${styles.container} ${styles.heroInner}`}>
          <div className={styles.topSpecBar}>
            <span>
              <span className={styles.specAccent}>00</span> · Academia ZAGA
            </span>
            <span>
              {pad2(courses.length)} Programas activos · Acceso vitalicio
            </span>
          </div>

          <span className={styles.kicker}>Formación oficial</span>

          <BlurScatterText
            as="h1"
            mode="word"
            immediate
            className={styles.title}
            lines={['Programas y', 'cursos ZAGA.']}
            accentLastChar
            accentClassName={styles.accentDot}
            duration={0.85}
            spread={0.45}
          />

          <FadeUp delay={0.14}>
            <p className={styles.lead}>
              Formación 100% grabada y aplicable para marcas, equipos internos y
              profesionales creativos que buscan criterio visual, estrategia y
              sistemas claros.
            </p>
          </FadeUp>
        </div>
      </section>

      <section
        className={styles.catalogSection}
        data-nav-theme="light"
        aria-label="Cursos disponibles"
      >
        <div className={styles.container}>
          <div className={styles.grid}>
            {courses.map((course, idx) => (
              <article key={course.id} className={styles.card}>
                <span className={styles.cornerTL} aria-hidden="true" />
                <span className={styles.cornerBR} aria-hidden="true" />

                <Link
                  href={`/curso/${course.slug}`}
                  className={styles.mediaBox}
                  aria-label={`Ver detalles de ${course.title}`}
                >
                  <img
                    src={course.coverImage}
                    alt={course.title}
                    className={styles.mediaImg}
                    loading={idx === 0 ? 'eager' : 'lazy'}
                    decoding="async"
                  />
                  <div className={styles.badgeRow}>
                    <span className={styles.indexPill}>
                      {pad2(idx + 1)} · {pad2(course.moduleCount)} Módulos
                    </span>
                    {course.isLaunchActive && course.savingsPct > 0 && (
                      <span className={styles.promoPill}>
                        -{course.savingsPct}% Preventa
                      </span>
                    )}
                  </div>
                </Link>

                <div className={styles.cardBody}>
                  <div className={styles.cardMeta}>
                    <span>100% Grabado</span>
                    <span>·</span>
                    <span>Acceso vitalicio</span>
                  </div>

                  <h2 className={styles.cardTitle}>{course.title}</h2>
                  <p className={styles.cardDesc}>{course.lead}</p>

                  <div className={styles.cardFooter}>
                    <div className={styles.priceGroup}>
                      <span className={styles.priceLabel}>
                        {course.isLaunchActive ? 'Preventa' : 'Pago único'}
                      </span>
                      <div className={styles.priceLine}>
                        <span className={styles.priceMain}>
                          ${course.price} USD
                        </span>
                        {course.comparePrice > course.price && (
                          <span className={styles.priceOld}>
                            ${course.comparePrice}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className={styles.cardActions}>
                      <KineticButton
                        href={`/curso/${course.slug}`}
                        label="Ver temario"
                        variant="navy"
                      />
                    </div>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
