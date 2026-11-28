'use client';

import { useRef, useState } from 'react';
import Link from 'next/link';
import {
  AnimatePresence,
  motion,
  type MotionValue,
  useScroll,
  useTransform,
} from 'framer-motion';
import { ArrowLeft, ArrowRight, Plus } from 'lucide-react';
import {
  AnimatedCurve,
  BlurScatterText,
  EASE_ZAGA,
  FadeUp,
} from '@/components/motion/MotionPrimitives';
import { ClothImage } from '@/components/ui/ChothImage';
import { KineticButton } from '@/components/ui/KineticButton';
import { SplitBlurTypeText } from '@/components/ui/SplitBlurTypeText';
import type { ServiceItem } from '@/data/services';
import styles from './ServiceDetailClient.module.scss';

const HORIZONTAL_SLATS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];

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

export function ServiceDetailClient({
  service,
  nextService,
  whatsapp,
}: {
  service: ServiceItem;
  nextService: ServiceItem;
  whatsapp: string;
}) {
  const heroRef = useRef<HTMLElement | null>(null);
  const overviewRef = useRef<HTMLElement | null>(null);

  const { scrollYProgress: heroProgress } = useScroll({
    target: heroRef,
    offset: ['start start', 'end start'],
  });
  const heroMediaY = useTransform(heroProgress, [0, 1], [0, -52]);

  const { scrollYProgress: blindsProgress } = useScroll({
    target: overviewRef,
    offset: ['start end', 'start 5%'],
  });

  const [hoveredCap, setHoveredCap] = useState<number | null>(null);
  const [capTriggers, setCapTriggers] = useState<number[]>(() =>
    service.capabilities.map(() => 0)
  );
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0);
  const [nextHover, setNextHover] = useState(false);
  const [nextTrigger, setNextTrigger] = useState(0);

  function handleCapEnter(idx: number) {
    setHoveredCap(idx);
    setCapTriggers((prev) => prev.map((c, i) => (i === idx ? c + 1 : c)));
  }

  const whatsappHref = `https://wa.me/${whatsapp}?text=${encodeURIComponent(
    `Hola ZAGA Estudio Creativo, vengo desde /servicios/${service.slug} y quiero conversar sobre ${service.title}.`
  )}`;

  return (
    <div className={styles.pageWrap}>
      {/* ==================== 1. HERO OSCURO 100SVH ==================== */}
      <section
        ref={heroRef}
        className={styles.heroSection}
        data-nav-theme="dark"
        aria-label={service.title}
      >
        <div className={styles.container}>
          <Link href="/servicios" className={styles.backLink}>
            <ArrowLeft size={14} strokeWidth={2} />
            <span>Todos los servicios</span>
          </Link>

          <div className={styles.heroGrid}>
            <div className={styles.heroLeft}>
              <span className={styles.heroKicker}>
                {service.num} · Servicio ZAGA
              </span>

              <BlurScatterText
                as="h1"
                mode="word"
                className={styles.heroTitle}
                lines={[`${service.title}.`]}
                accentLastChar
                accentClassName={styles.accentDot}
                duration={0.92}
                spread={0.5}
              />

              <div className={styles.heroCurve}>
                <AnimatedCurve width={165} delay={0.3} />
              </div>

              <FadeUp delay={0.14}>
                <p className={styles.heroTagline}>{service.tagline}</p>
              </FadeUp>

              <FadeUp delay={0.22}>
                <div className={styles.heroActions}>
                  <KineticButton
                    href={`/contacto?servicio=${service.slug}`}
                    label="Solicitar propuesta"
                    variant="lightFuchsia"
                  />
                  <KineticButton
                    href={whatsappHref}
                    external
                    label="WhatsApp directo"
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
                    src={service.heroImage}
                    alt={service.title}
                    angleMode={service.angleMode}
                    baseAmplitude={0.019}
                    frequency={4.5}
                    borderRadius={5}
                  />
                </div>
                <div className={styles.frameMeta}>
                  <span>ZAGA · {service.shortTitle}</span>
                  <strong>{service.num}</strong>
                </div>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* ==================== 2. PERSIANA HORIZONTAL + FICHA Y RESULTADOS ==================== */}
      <section
        ref={overviewRef}
        className={styles.overviewSection}
        data-nav-theme="light"
        aria-label="Enfoque y ficha del servicio"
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
          <div className={styles.specBar}>
            {service.specs.map((spec) => (
              <div key={spec.label} className={styles.specCell}>
                <span className={styles.specLabel}>{spec.label}</span>
                <span className={styles.specValue}>{spec.value}</span>
              </div>
            ))}
          </div>

          <div className={styles.outcomesHeader}>
            <div>
              <span className={styles.sectionKicker}>01 · Qué resuelve</span>
              <BlurScatterText
                as="h2"
                mode="word"
                className={styles.sectionTitle}
                lines={['Lo que cambia', 'en tu marca.']}
                accentLastChar
                accentClassName={styles.accentDot}
                duration={0.9}
                spread={0.48}
              />
            </div>

            <p className={styles.sectionLead}>{service.description}</p>
          </div>

          <div className={styles.outcomesGrid}>
            {service.outcomes.map((item) => (
              <article key={item.num} className={styles.outcomeCard}>
                <div>
                  <span className={styles.outcomeNum}>{item.num}</span>
                  <h3>{item.title}</h3>
                  <p>{item.desc}</p>
                </div>
                <div className={styles.outcomeRule} aria-hidden="true">
                  <span>+</span>
                  <span />
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* ==================== 3. QUÉ INCLUYE (50/50 FIJO) ==================== */}
      <section
        className={styles.includesSection}
        data-nav-theme="light"
        aria-label="Entregables del servicio"
      >
        <div className={styles.includesLeft}>
          <div className={styles.includesSticky}>
            <p className={styles.includesMicro}>{service.micro}</p>

            <div className={`${styles.darkFrame} ${styles.detailVisualFrame}`}>
              <span className={styles.cornerTL} aria-hidden="true" />
              <span className={styles.cornerBR} aria-hidden="true" />
              <div className={styles.detailClothBox}>
                <ClothImage
                  src={service.detailImage}
                  alt={`Proceso de ${service.title}`}
                  angleMode="interactive"
                  baseAmplitude={0.018}
                  frequency={4.4}
                  borderRadius={5}
                />
              </div>
              <div className={styles.frameMeta}>
                <span>Alcance & Entregables</span>
                <strong>Mueve el cursor</strong>
              </div>
            </div>
          </div>
        </div>

        <div className={styles.includesRight}>
          <div className={styles.includesInner}>
            <span className={styles.sectionKicker}>02 · Qué incluye</span>
            <BlurScatterText
              as="h2"
              mode="word"
              className={styles.sectionTitle}
              lines={['Entregables claros.']}
              accentLastChar
              accentClassName={styles.accentDot}
              duration={0.85}
              spread={0.48}
            />

            <ul
              className={styles.capList}
              onMouseLeave={() => setHoveredCap(null)}
            >
              {service.capabilities.map((cap, idx) => {
                const isHovered = hoveredCap === idx;
                return (
                  <li
                    key={cap}
                    className={styles.capItem}
                    onMouseEnter={() => handleCapEnter(idx)}
                  >
                    <span className={styles.capIndex}>0{idx + 1}</span>
                    <span>
                      <SplitBlurTypeText
                        text={cap}
                        triggerCount={capTriggers[idx] ?? 0}
                      />
                    </span>
                    <motion.span
                      className={styles.capSweep}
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
              href={`/contacto?servicio=${service.slug}`}
              label={`Cotizar ${service.shortTitle}`}
              variant="fuchsia"
            />
          </div>
        </div>
      </section>

      {/* ==================== 4. DUDAS CLAVE + SIGUIENTE SERVICIO ==================== */}
      <section
        className={styles.closingSection}
        data-nav-theme="light"
        aria-label="Preguntas frecuentes y siguiente servicio"
      >
        <div className={styles.container}>
          <div className={styles.faqGrid}>
            <div>
              <span className={styles.sectionKicker}>03 · Dudas clave</span>
              <BlurScatterText
                as="h2"
                mode="word"
                className={styles.sectionTitle}
                lines={['Antes de', 'arrancar.']}
                accentLastChar
                accentClassName={styles.accentDot}
                duration={0.88}
                spread={0.48}
              />
            </div>

            <div className={styles.faqList}>
              {service.faqs.map((faq, idx) => {
                const isOpen = openFaqIdx === idx;
                return (
                  <div key={faq.q} className={styles.faqRow}>
                    <button
                      type="button"
                      className={styles.faqTrigger}
                      aria-expanded={isOpen}
                      onClick={() => setOpenFaqIdx(isOpen ? null : idx)}
                    >
                      <span>{faq.q}</span>
                      <span
                        className={`${styles.faqIcon} ${
                          isOpen ? styles.open : ''
                        }`}
                        aria-hidden="true"
                      >
                        <Plus size={15} strokeWidth={2} />
                      </span>
                    </button>

                    <AnimatePresence initial={false}>
                      {isOpen && (
                        <motion.div
                          className={styles.faqBodyWrap}
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: 'auto', opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          transition={{ duration: 0.34, ease: EASE_ZAGA }}
                        >
                          <p className={styles.faqAnswer}>{faq.a}</p>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                );
              })}
            </div>
          </div>

          <Link
            href={`/servicios/${nextService.slug}`}
            className={styles.nextBand}
            onMouseEnter={() => {
              setNextHover(true);
              setNextTrigger((c) => c + 1);
            }}
            onMouseLeave={() => setNextHover(false)}
          >
            <motion.span
              className={styles.capSweep}
              initial={false}
              animate={{ scaleX: nextHover ? 1 : 0 }}
              transition={{ duration: 0.45, ease: EASE_ZAGA }}
              aria-hidden="true"
            />
            <span className={styles.nextMeta}>
              <span className={styles.nextKicker}>
                <span>{nextService.num}</span> · Siguiente servicio
              </span>
              <span className={styles.nextTitle}>
                <SplitBlurTypeText
                  text={nextService.title}
                  triggerCount={nextTrigger}
                />
              </span>
            </span>

            <ArrowRight
              size={28}
              strokeWidth={1.6}
              className={styles.nextArrow}
              aria-hidden="true"
            />
          </Link>
        </div>

        <div className={styles.bottomHem} aria-hidden="true" />
      </section>
    </div>
  );
}