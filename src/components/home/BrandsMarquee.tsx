'use client';

import { useEffect, useRef, useState } from 'react';
import {
  motion,
  useMotionValueEvent,
  useScroll,
  useSpring,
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

export function BrandsMarquee({
  brands = DEFAULT_BRANDS,
}: {
  brands?: string[];
}) {
  const sectionRef = useRef<HTMLElement | null>(null);
  const railRef = useRef<HTMLDivElement | null>(null);
  const [maxShift, setMaxShift] = useState(0);
  const [activeIndex, setActiveIndex] = useState(1);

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
    window.addEventListener('resize', measure);

    return () => {
      window.cancelAnimationFrame(rafId);
      ro.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, [brands.length]);

  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ['start start', 'end end'],
  });

  const smooth = useSpring(scrollYProgress, {
    stiffness: 125,
    damping: 28,
    mass: 0.22,
  });

  // Desplaza desde la primera palabra completa (0) hasta la última completa (-maxShift)
  const x = useTransform(smooth, [0.04, 0.96], [0, -maxShift]);
  const progressScale = useTransform(smooth, [0.04, 0.96], [0, 1]);

  useMotionValueEvent(smooth, 'change', (v) => {
    const t = Math.min(Math.max((v - 0.04) / 0.92, 0), 1);
    const current = Math.min(
      brands.length,
      Math.max(1, Math.round(t * (brands.length - 1)) + 1)
    );
    setActiveIndex((prev) => (prev === current ? prev : current));
  });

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

          <div className={styles.counter} aria-live="polite">
            <strong>{pad2(activeIndex)}</strong> / {pad2(brands.length)}
          </div>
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