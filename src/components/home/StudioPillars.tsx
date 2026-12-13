'use client';

import { useRef, useState } from 'react';
import {
  motion,
  type MotionValue,
  useScroll,
  useTransform,
} from 'framer-motion';
import { BlurScatterText } from '@/components/motion/MotionPrimitives';
import { ClothImage, type ClothAnglePreset } from '@/components/ui/ChothImage';
import { KineticButton } from '@/components/ui/KineticButton';
import { SplitBlurTypeText } from '@/components/ui/SplitBlurTypeText';
import styles from './StudioPillars.module.scss';

interface PillarCardDef {
  num: string;
  tag: string;
  title: string;
  desc: string;
  image: string;
  angleMode: ClothAnglePreset;
  ctaLabel: string;
  ctaHref: string;
  metric: string;
  theme: 'dark' | 'light';
}

const PILLARS: PillarCardDef[] = [
  {
    num: '01',
    tag: 'Identidad en movimiento',
    title: 'Dirección visual & Contenido',
    desc: 'Cada pieza responde a un criterio editorial coherente que eleva el valor percibido de tu marca desde el primer vistazo.',
    image:
      'https://images.unsplash.com/photo-1558655146-9f40138edfeb?auto=format&fit=crop&w=1400&q=85',
    angleMode: 'diag-bl-tr',
    ctaLabel: 'Ver servicios',
    ctaHref: '/servicios',
    metric: '100%',
    theme: 'dark',
  },
  {
    num: '02',
    tag: 'Claridad operativa',
    title: 'Sistemas en Notion + IA',
    desc: 'Calendarios, guiones, aprobaciones y métricas ordenados en un flujo limpio que elimina la improvisación mensual.',
    image:
      'https://images.unsplash.com/photo-1522071820081-009f0129c71c?auto=format&fit=crop&w=1400&q=85',
    angleMode: 'bottom-top',
    ctaLabel: 'Conocer el estudio',
    ctaHref: '/nosotros',
    metric: '24/7',
    theme: 'light',
  },
];

function TiltRiseCard({
  pillar,
  index,
  progress,
  triggerCount,
  onEnter,
}: {
  pillar: PillarCardDef;
  index: number;
  progress: MotionValue<number>;
  triggerCount: number;
  onEnter: () => void;
}) {
  const isLeft = index === 0;

  const start = isLeft ? 0.04 : 0.16;
  const end = isLeft ? 0.68 : 0.84;

  const y = useTransform(progress, [start, end], [isLeft ? 135 : 185, 0]);
  const rotateX = useTransform(progress, [start, end], [isLeft ? 36 : 48, 0]);
  const rotateY = useTransform(progress, [start, end], [isLeft ? 14 : -16, 0]);
  const rotateZ = useTransform(progress, [start, end], [isLeft ? -5.5 : 6.5, 0]);
  const skewX = useTransform(progress, [start, end], [isLeft ? 4 : -6, 0]);
  const scale = useTransform(progress, [start, end], [isLeft ? 0.88 : 0.84, 1]);
  const opacity = useTransform(
    progress,
    [start, start + 0.28, end],
    [0.12, 0.88, 1]
  );

  return (
    <motion.article
      className={`${styles.card} ${
        pillar.theme === 'dark' ? styles['card--dark'] : styles['card--light']
      }`}
      style={{ y, rotateX, rotateY, rotateZ, skewX, scale, opacity }}
      onMouseEnter={onEnter}
    >
      <div className={styles.cardMeta}>
        <span>
          {pillar.num} · {pillar.tag}
        </span>
        <span>ZAGA</span>
      </div>

      <div className={styles.mediaWrap}>
        <ClothImage
          src={pillar.image}
          alt={pillar.title}
          angleMode={pillar.angleMode}
          baseAmplitude={0.018}
          frequency={4.5}
          borderRadius={10}
        />
      </div>

      <div className={styles.cardBody}>
        <h3 className={styles.cardTitle}>
          <SplitBlurTypeText text={pillar.title} triggerCount={triggerCount} />
        </h3>
        <p className={styles.cardDesc}>{pillar.desc}</p>
      </div>

      <div className={styles.cardFooter}>
        <KineticButton
          href={pillar.ctaHref}
          label={pillar.ctaLabel}
          variant={pillar.theme === 'dark' ? 'light' : 'navy'}
        />
        <span className={styles.cardBigNum}>{pillar.metric}</span>
      </div>
    </motion.article>
  );
}

export function StudioPillars() {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const [triggers, setTriggers] = useState<number[]>([0, 0]);

  const { scrollYProgress } = useScroll({
    target: stageRef,
    offset: ['start end', 'center center'],
  });

  // Sin useSpring extra: Lenis ya suaviza el scroll sin introducir retardo adicional
  const smooth = scrollYProgress;

  function handleEnter(idx: number) {
    setTriggers((prev) => prev.map((c, i) => (i === idx ? c + 1 : c)));
  }

  return (
    <section
      className={styles.section}
      aria-label="Cómo trabaja ZAGA por dentro"
    >
      <div className={styles.container}>
        <div className={styles.header}>
          <span className={styles.kicker}>Cómo trabajamos por dentro</span>

          <BlurScatterText
            as="h2"
            mode="word"
            className={styles.title}
            lines={['Estética con sistema.']}
            accentLastChar
            accentClassName={styles.accentDot}
            duration={0.92}
            spread={0.55}
          />

          <p className={styles.subtitle}>
            Una radiografía de cómo unimos dirección visual y flujos con
            inteligencia artificial en cada marca.
          </p>
        </div>

        <div ref={stageRef} className={styles.cardsStage}>
          {PILLARS.map((pillar, idx) => (
            <TiltRiseCard
              key={pillar.num}
              pillar={pillar}
              index={idx}
              progress={smooth}
              triggerCount={triggers[idx] ?? 0}
              onEnter={() => handleEnter(idx)}
            />
          ))}
        </div>
      </div>
    </section>
  );
}