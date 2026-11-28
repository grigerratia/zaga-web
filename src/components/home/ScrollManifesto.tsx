'use client';

import { useRef } from 'react';
import {
  motion,
  type MotionValue,
  useScroll,
  useTransform,
} from 'framer-motion';
import styles from './Home.module.scss';

const TOKENS: Array<{ text: string; accent?: 'fuchsia' | 'cyan' }> = [
  { text: 'No' },
  { text: 'publicamos' },
  { text: 'por' },
  { text: 'llenar' },
  { text: 'un' },
  { text: 'feed.' },
  { text: 'Diseñamos' },
  { text: 'sistemas', accent: 'fuchsia' },
  { text: 'creativos' },
  { text: 'que' },
  { text: 'combinan' },
  { text: 'criterio,' },
  { text: 'estética' },
  { text: 'e' },
  { text: 'inteligencia' },
  { text: 'artificial', accent: 'cyan' },
  { text: 'para' },
  { text: 'convertir' },
  { text: 'atención' },
  { text: 'en' },
  { text: 'clientes.' },
];

function ManifestoWord({
  text,
  accent,
  progress,
  range,
}: {
  text: string;
  accent?: 'fuchsia' | 'cyan';
  progress: MotionValue<number>;
  range: [number, number];
}) {
  const opacity = useTransform(progress, range, [0.14, 1]);
  const y = useTransform(progress, range, [10, 0]);

  return (
    <motion.span
      style={{ opacity, y }}
      className={`${styles.manifestoWord} ${
        accent === 'fuchsia'
          ? styles.manifestoFuchsia
          : accent === 'cyan'
            ? styles.manifestoCyan
            : ''
      }`}
    >
      {text}{' '}
    </motion.span>
  );
}

export function ScrollManifesto() {
  const sectionRef = useRef<HTMLElement | null>(null);
  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ['start 0.85', 'end 0.52'],
  });

  return (
    <section ref={sectionRef} className={styles.manifestoSection}>
      <div className={styles.container}>
        <div className={styles.kicker}>Manifiesto ZAGA</div>
        <p className={styles.manifestoText}>
          {TOKENS.map((token, idx) => {
            const start = idx / TOKENS.length;
            const end = Math.min(start + 0.12, 1);
            return (
              <ManifestoWord
                key={`${token.text}-${idx}`}
                text={token.text}
                accent={token.accent}
                progress={scrollYProgress}
                range={[start, end]}
              />
            );
          })}
        </p>
      </div>
    </section>
  );
}