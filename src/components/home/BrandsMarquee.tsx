'use client';

import { useEffect, useRef, useState } from 'react';
import {
  motion,
  type MotionValue,
  useMotionValueEvent,
  useScroll,
  useTransform,
} from 'framer-motion';
import styles from './BrandsMarquee.module.scss';

const DEFAULT_BRANDS = [
  'NORDIC STUDIO',
  'VELA BEAUTY',
  'KORA CAFÉ',
  'ALBA ARQUITECTURA',
  'MODA LITORAL',
  'PULSO FIT',
  'CASA VERDE',
];

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

/** Aislado para que el contador no re-renderice el riel completo durante el scroll. */
function BrandCounter({
  progress,
  total,
}: {
  progress: MotionValue<number>;
  total: number;
}) {
  const [activeIndex, setActiveIndex] = useState(1);

  useMotionValueEvent(progress, 'change', (v) => {
    const t = Math.min(Math.max((v - 0.04) / 0.92, 0), 1);
    const current = Math.min(
      total,
      Math.max(1, Math.round(t * (total - 1)) + 1)
    );
    setActiveIndex((prev) => (prev === current ? prev : current));
  });

  return (
    <div className={styles.counter}>
      <strong>{pad2(activeIndex)}</strong> / {pad2(total)}
    </div>
  );
}

export function BrandsMarquee({
  brands = DEFAULT_BRANDS,
}: {
  brands?: string[];
}) {
  const sectionRef = useRef<HTMLElement | null>(null);
  const railRef = useRef<HTMLDivElement | null>(null);
  const [maxShift, setMaxShift] = useState(0);

  useEffect(() => {
    function measure() {
      const rail = railRef.current;
      if (!rail) return;
      const overflow = Math.max(0, rail.scrollWidth - window.innerWidth);
      setMaxShift(overflow);
    }

    const rafId = window.requestAnimationFrame(measure);
    const ro = new ResizeObserver(measure);
    if (railRef.current) ro.observe(railRef.current);

    return () => {
      window.cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, [brands.length]);

  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ['start start', 'end end'],
  });

  // Sin useSpring extra: Lenis ya entrega el scroll suavizado
  const x = useTransform(scrollYProgress, [0.04, 0.96], [0, -maxShift]);
  const progressScale = useTransform(scrollYProgress, [0.04, 0.96], [0, 1]);

  return (
    <section
      ref={sectionRef}
      className={styles.trackSection}
      aria-label="Marcas y negocios que confían en ZAGA"
    >
      <div className={styles.sticky} data-nav-theme="dark">
        <div className={styles.topRow}>
          <div className={styles.microStatement}>
            Visión enfocada.
            <span>Ejecución medible.</span>
          </div>

          <BrandCounter progress={scrollYProgress} total={brands.length} />
        </div>

        <div className={styles.viewport}>
          <motion.div ref={railRef} className={styles.rail} style={{ x }}>
            {brands.map((name, idx) => (
              <div key={name} className={styles.item}>
                <span className={styles.word}>{name}</span>
                {idx < brands.length - 1 && (
                  <span className={styles.plus} aria-hidden="true">
                    +
                  </span>
                )}
              </div>
            ))}
          </motion.div>
        </div>

        <div className={styles.bottomRow}>
          <span className={styles.bottomCaption}>
            Marcas que eligen presencia sobre ruido.
          </span>
          <div className={styles.progressTrack} aria-hidden="true">
            <motion.div
              className={styles.progressFill}
              style={{ scaleX: progressScale }}
            />
          </div>
        </div>
      </div>
    </section>
  );
}
