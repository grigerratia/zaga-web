'use client';

import { useEffect, useRef, useState } from 'react';
import { motion, useScroll, useSpring, useTransform } from 'framer-motion';
import styles from './Home.module.scss';

export function EditorialParallaxGallery() {
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const [isDesktop, setIsDesktop] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia('(min-width: 821px)');
    const sync = () => setIsDesktop(mq.matches);
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);

  const { scrollYProgress } = useScroll({
    target: wrapRef,
    offset: ['start end', 'end start'],
  });

  const smooth = useSpring(scrollYProgress, {
    stiffness: 110,
    damping: 22,
    mass: 0.35,
  });

  const leftX = useTransform(smooth, [0, 0.5, 1], [-48, 0, -14]);
  const leftRotate = useTransform(smooth, [0, 0.5, 1], [-3.2, 0, -0.8]);
  const leftY = useTransform(smooth, [0, 1], [34, -36]);

  const rightX = useTransform(smooth, [0, 0.5, 1], [48, 0, 14]);
  const rightRotate = useTransform(smooth, [0, 0.5, 1], [3.2, 0, 0.8]);
  const rightY = useTransform(smooth, [0, 1], [76, -54]);

  return (
    <div ref={wrapRef} className={styles.editorialStrip}>
      <motion.figure
        className={styles.editorialFigure}
        style={
          isDesktop
            ? { x: leftX, y: leftY, rotate: leftRotate }
            : undefined
        }
      >
        <div className={styles.editorialFigure__frame}>
          <img
            src="https://images.unsplash.com/photo-1558655146-9f40138edfeb?auto=format&fit=crop&w=1200&q=85"
            alt="Dirección de arte y sistemas visuales en ZAGA"
            loading="lazy"
          />
        </div>
        <figcaption>
          <strong>Dirección visual & Contenido</strong>
          <span>01 · Identidad en movimiento</span>
        </figcaption>
      </motion.figure>

      <motion.figure
        className={`${styles.editorialFigure} ${styles['editorialFigure--offset']}`}
        style={
          isDesktop
            ? { x: rightX, y: rightY, rotate: rightRotate }
            : undefined
        }
      >
        <div className={styles.editorialFigure__frame}>
          <img
            src="https://images.unsplash.com/photo-1553877522-43269d4ea984?auto=format&fit=crop&w=1000&q=85"
            alt="Planificación estratégica y sesiones 1:1"
            loading="lazy"
          />
        </div>
        <figcaption>
          <strong>Sistemas en Notion + IA</strong>
          <span>02 · Claridad operativa</span>
        </figcaption>
      </motion.figure>
    </div>
  );
}