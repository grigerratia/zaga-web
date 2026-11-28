'use client';

import { useRef, useState } from 'react';
import {
  motion,
  type MotionValue,
  useScroll,
  useTransform,
} from 'framer-motion';
import {
  AnimatedCurve,
  BlurScatterText,
  EASE_ZAGA,
  FadeUp,
} from '@/components/motion/MotionPrimitives';
import { ClothImage } from '@/components/ui/ChothImage';
import { KineticButton } from '@/components/ui/KineticButton';
import { SplitBlurTypeText } from '@/components/ui/SplitBlurTypeText';
import styles from './AboutPageClient.module.scss';

const HORIZONTAL_SLATS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];

const HERO_IMAGE =
  'https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&w=1400&q=85';

const STUDIO_IMAGE =
  'https://images.unsplash.com/photo-1542744173-8e7e53415bb0?auto=format&fit=crop&w=1400&q=85';

const PILLARS = [
  {
    num: '01',
    title: 'Estética con propósito',
    desc: 'Diseñamos sistemas visuales que elevan la percepción de tu marca y sostienen atención real en cada plataforma.',
  },
  {
    num: '02',
    title: 'Sistemas con IA',
    desc: 'Integramos inteligencia artificial y Notion para producir con orden, velocidad y consistencia sin perder el criterio humano.',
  },
  {
    num: '03',
    title: 'Enfoque comercial',
    desc: 'Cada pieza, guion y campaña de pauta existe para acercar a tu marca a conversaciones y ventas medibles.',
  },
];

const PRINCIPLES = [
  'Menos ruido, más dirección visual',
  'Procesos claros y aprobaciones sin fricción',
  'Datos reales sobre suposiciones',
  'Estética de estudio en cada formato',
];

function HorizontalBlindSlat({
  index,
  total,
  progress,
}: {
  index: number;
  total: number;
  progress: MotionValue<number>;
}) {
  const start = 0.08 + (index / total) * 0.28;
  const end = Math.min(0.94, start + 0.52);
  const scaleY = useTransform(progress, [start, end], [1, 0]);
  const opacity = useTransform(progress, [end - 0.04, end], [1, 0]);

  return (
    <motion.div
      className={styles.transitionSlat}
      style={{ scaleY, opacity }}
      aria-hidden="true"
    />
  );
}

export function AboutPageClient({ whatsapp }: { whatsapp: string }) {
  const heroRef = useRef<HTMLElement | null>(null);
  const manifestoRef = useRef<HTMLElement | null>(null);

  const { scrollYProgress: heroProgress } = useScroll({
    target: heroRef,
    offset: ['start start', 'end start'],
  });
  const heroMediaY = useTransform(heroProgress, [0, 1], [0, -52]);

  const { scrollYProgress: blindsProgress } = useScroll({
    target: manifestoRef,
    offset: ['start end', 'start 5%'],
  });

  const [hoveredPrinciple, setHoveredPrinciple] = useState<number | null>(null);
  const [principleTriggers, setPrincipleTriggers] = useState<number[]>(() =>
    PRINCIPLES.map(() => 0)
  );

  function handlePrincipleEnter(idx: number) {
    setHoveredPrinciple(idx);
    setPrincipleTriggers((prev) =>
      prev.map((c, i) => (i === idx ? c + 1 : c))
    );
  }

  const whatsappHref = `https://wa.me/${whatsapp}?text=${encodeURIComponent(
    'Hola ZAGA Estudio Creativo, vengo desde /nosotros y quiero conversar sobre mi marca.'
  )}`;

  return (
    <div className={styles.pageWrap}>
      {/* ==================== 1. HERO OSCURO 100SVH ==================== */}
      <section
        ref={heroRef}
        className={styles.heroSection}
        data-nav-theme="dark"
        aria-label="Sobre ZAGA Estudio Creativo"
      >
        <div className={styles.container}>
          <div className={styles.heroGrid}>
            <div className={styles.heroLeft}>
              <span className={styles.heroKicker}>Nosotros · ZAGA</span>

              <BlurScatterText
                as="h1"
                mode="word"
                className={styles.heroTitle}
                lines={['Estudio creativo', 'con criterio.']}
                accentLastChar
                accentClassName={styles.accentDot}
                duration={0.92}
                spread={0.5}
              />

              <div className={styles.heroCurve}>
                <AnimatedCurve width={170} delay={0.3} />
              </div>

              <FadeUp delay={0.14}>
                <p className={styles.heroTagline}>
                  Unimos dirección visual, estrategia digital y sistemas con IA
                  para marcas que buscan destacarse con orden.
                </p>
              </FadeUp>

              <FadeUp delay={0.22}>
                <div className={styles.heroActions}>
                  <KineticButton
                    href="/contacto"
                    label="Hablemos"
                    variant="lightFuchsia"
                  />
                  <KineticButton
                    href="/portafolio"
                    label="Ver portafolio"
                    variant="light"
                  />
                </div>
              </FadeUp>
            </div>

            <motion.div
              className={styles.heroMediaWrap}
              style={{ y: heroMediaY }}
            >
              <div className={styles.darkFrame}>
                <span className={styles.cornerTL} aria-hidden="true" />
                <span className={styles.cornerBR} aria-hidden="true" />
                <div className={styles.heroClothBox}>
                  <ClothImage
                    src={HERO_IMAGE}
                    alt="ZAGA Estudio Creativo"
                    angleMode="interactive"
                    baseAmplitude={0.019}
                    frequency={4.5}
                    borderRadius={5}
                  />
                </div>
                <div className={styles.frameMeta}>
                  <span>ZAGA Estudio Creativo</span>
                  <strong>Dirección & Sistemas</strong>
                </div>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* ==================== 2. PERSIANA HORIZONTAL + MANIFIESTO ==================== */}
      <section
        ref={manifestoRef}
        className={styles.manifestoSection}
        data-nav-theme="light"
        aria-label="Manifiesto y pilares de ZAGA"
      >
        <div className={styles.transitionBlinds} aria-hidden="true">
          {HORIZONTAL_SLATS.map((idx) => (
            <HorizontalBlindSlat
              key={idx}
              index={idx}
              total={HORIZONTAL_SLATS.length}
              progress={blindsProgress}
            />
          ))}
        </div>

        <div className={styles.container}>
          <div className={styles.manifestoHeader}>
            <div>
              <span className={styles.sectionKicker}>01 · Quiénes somos</span>
              <BlurScatterText
                as="h2"
                mode="word"
                className={styles.sectionTitle}
                lines={['No llenamos feeds.', 'Construimos marcas.']}
                accentLastChar
                accentClassName={styles.accentDot}
                duration={0.9}
                spread={0.48}
              />
            </div>

            <p className={styles.sectionLead}>
              ZAGA nace para reemplazar la improvisación en redes por sistemas
              creativos claros: dirección de arte, contenido editorial, pauta
              estratégica y flujos con IA listos para escalar.
            </p>
          </div>

          <div className={styles.pillarsGrid}>
            {PILLARS.map((item) => (
              <article key={item.num} className={styles.pillarCard}>
                <div>
                  <span className={styles.pillarNum}>{item.num}</span>
                  <h3>{item.title}</h3>
                  <p>{item.desc}</p>
                </div>
                <div className={styles.pillarRule} aria-hidden="true">
                  <span>+</span>
                  <span />
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* ==================== 3. VITRINA 50/50 FIJA: CRITERIO ZAGA ==================== */}
      <section
        className={styles.splitSection}
        data-nav-theme="light"
        aria-label="Cómo pensamos en ZAGA"
      >
        <div className={styles.splitLeft}>
          <div className={styles.splitSticky}>
            <p className={styles.splitMicro}>
              Estrategia, diseño y tecnología operando en la misma mesa.
            </p>

            <div className={`${styles.darkFrame} ${styles.splitVisualFrame}`}>
              <span className={styles.cornerTL} aria-hidden="true" />
              <span className={styles.cornerBR} aria-hidden="true" />
              <div className={styles.splitClothBox}>
                <ClothImage
                  src={STUDIO_IMAGE}
                  alt="Equipo y proceso en ZAGA"
                  angleMode="diag-bl-tr"
                  baseAmplitude={0.019}
                  frequency={4.5}
                  borderRadius={5}
                />
              </div>
              <div className={styles.frameMeta}>
                <span>Cultura de estudio</span>
                <strong>Mueve el cursor</strong>
              </div>
            </div>
          </div>
        </div>

        <div className={styles.splitRight}>
          <div className={styles.splitInner}>
            <span className={styles.sectionKicker}>02 · Criterio ZAGA</span>
            <BlurScatterText
              as="h2"
              mode="word"
              className={styles.sectionTitle}
              lines={['Principios que', 'guían cada pieza.']}
              accentLastChar
              accentClassName={styles.accentDot}
              duration={0.85}
              spread={0.48}
            />

            <ul
              className={styles.principlesList}
              onMouseLeave={() => setHoveredPrinciple(null)}
            >
              {PRINCIPLES.map((item, idx) => {
                const isHovered = hoveredPrinciple === idx;
                return (
                  <li
                    key={item}
                    className={styles.principleItem}
                    onMouseEnter={() => handlePrincipleEnter(idx)}
                  >
                    <span className={styles.principleIndex}>0{idx + 1}</span>
                    <span>
                      <SplitBlurTypeText
                        text={item}
                        triggerCount={principleTriggers[idx] ?? 0}
                      />
                    </span>
                    <motion.span
                      className={styles.sweepLine}
                      initial={false}
                      animate={{ scaleX: isHovered ? 1 : 0 }}
                      transition={{ duration: 0.38, ease: EASE_ZAGA }}
                      aria-hidden="true"
                    />
                  </li>
                );
              })}
            </ul>

            <KineticButton
              href="/servicios"
              label="Explorar servicios"
              variant="navy"
            />
          </div>
        </div>
      </section>

      {/* ==================== 4. CIERRE EDITORIAL + TELÓN AL FOOTER ==================== */}
      <section
        className={styles.closingSection}
        data-nav-theme="light"
        aria-label="Trabaja con ZAGA"
      >
        <div className={styles.container}>
          <div className={styles.closingInner}>
            <span className={styles.sectionKicker}>03 · Siguiente paso</span>

            <BlurScatterText
              as="h2"
              mode="word"
              className={styles.closingTitle}
              lines={['¿Construimos', 'tu marca juntos?']}
              accentLastChar
              accentClassName={styles.accentDot}
              duration={0.88}
              spread={0.48}
            />

            <p className={styles.closingLead}>
              Cuéntanos en qué etapa está tu proyecto y armamos una propuesta
              clara sin rodeos.
            </p>

            <div className={styles.closingActions}>
              <KineticButton
                href="/contacto"
                label="Iniciar proyecto"
                variant="fuchsia"
              />
              <KineticButton
                href={whatsappHref}
                external
                label="WhatsApp directo"
                variant="navy"
              />
            </div>
          </div>
        </div>

        <div className={styles.bottomHem} aria-hidden="true" />
      </section>
    </div>
  );
}