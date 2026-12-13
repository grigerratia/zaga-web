'use client';

import { useEffect, useRef, useState } from 'react';
import {
  motion,
  type MotionValue,
  useMotionValueEvent,
  useScroll,
  useTransform,
} from 'framer-motion';
import { BlurScatterText } from '@/components/motion/MotionPrimitives';
import { KineticButton } from '@/components/ui/KineticButton';
import styles from './ServicesShowcase.module.scss';

const STACK_LINES = ['REDES', 'PAUTA', 'IN HOUSE', 'ASESORÍAS'];

// Factor inverso al font-size: 2.5em de .stackCharHiRes (2.5 * 0.4 = 1.0 exacto)
const BASE_HIRES_SCALE = 0.4;

interface ServiceOrbitDef {
  id: string;
  num: string;
  href: string;
  title: string;
  desc: string;
  side: 'left' | 'right';
  desktopRange: [number, number];
  mobileRange: [number, number];
  glyph: 'bars' | 'arcs' | 'rings' | 'waves';
}

const ORBIT_SERVICES: ServiceOrbitDef[] = [
  {
    id: 'redes',
    num: '01',
    href: '/servicios/gestion-redes-sociales',
    title: 'Gestión de redes sociales',
    desc: 'Estrategia, dirección visual, edición y calendario mensual en Notion para construir una marca coherente.',
    side: 'left',
    desktopRange: [0.16, 0.42],
    mobileRange: [0.14, 0.29],
    glyph: 'bars',
  },
  {
    id: 'pauta',
    num: '02',
    href: '/servicios/pauta-publicitaria',
    title: 'Pauta publicitaria',
    desc: 'Campañas en Meta Ads estructuradas para convertir atención en consultas calificadas y retorno real.',
    side: 'right',
    desktopRange: [0.16, 0.42],
    mobileRange: [0.26, 0.41],
    glyph: 'arcs',
  },
  {
    id: 'inhouse',
    num: '03',
    href: '/servicios/zaga-in-house',
    title: 'ZAGA IN HOUSE',
    desc: 'Instalamos y entrenamos el departamento de contenido directamente dentro de tu empresa con procesos probados.',
    side: 'left',
    desktopRange: [0.39, 0.66],
    mobileRange: [0.38, 0.53],
    glyph: 'rings',
  },
  {
    id: 'asesorias',
    num: '04',
    href: '/servicios/asesorias-1-1',
    title: 'Asesorías 1:1',
    desc: 'Sesiones estratégicas personalizadas para destrabar tu posicionamiento, oferta y ritmo de publicación.',
    side: 'right',
    desktopRange: [0.39, 0.66],
    mobileRange: [0.5, 0.65], 
    glyph: 'waves',
  },
];

const SHUTTER_COUNT = 6;

function hash(seed: number): number {
  const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453123;
  return x - Math.floor(x);
}

function clamp01(v: number): number {
  return Math.min(Math.max(v, 0), 1);
}

function ServiceGlyph({ type }: { type: ServiceOrbitDef['glyph'] }) {
  if (type === 'bars') {
    return (
      <svg width="54" height="54" viewBox="0 0 56 56" fill="none" aria-hidden="true">
        {[6, 14, 22, 30, 38, 46].map((x, i) => (
          <line
            key={x}
            x1={x}
            y1={i % 2 === 0 ? 6 : 12}
            x2={x}
            y2={i % 2 === 0 ? 50 : 44}
            stroke={i === 4 ? '#F0325A' : 'currentColor'}
            strokeWidth="1.35"
          />
        ))}
      </svg>
    );
  }
  if (type === 'arcs') {
    return (
      <svg width="54" height="54" viewBox="0 0 56 56" fill="none" aria-hidden="true">
        <path d="M6 10C18 18 18 38 6 46" stroke="currentColor" strokeWidth="1.3" />
        <path d="M14 14C23 20 23 36 14 42" stroke="#00C8F0" strokeWidth="1.3" />
        <path d="M50 10C38 18 38 38 50 46" stroke="currentColor" strokeWidth="1.3" />
        <path d="M42 14C33 20 33 36 42 42" stroke="#F0325A" strokeWidth="1.3" />
      </svg>
    );
  }
  if (type === 'rings') {
    return (
      <svg width="54" height="54" viewBox="0 0 56 56" fill="none" aria-hidden="true">
        <circle cx="28" cy="28" r="22" stroke="currentColor" strokeWidth="1.2" />
        <circle cx="28" cy="28" r="15" stroke="currentColor" strokeWidth="1.2" />
        <circle cx="28" cy="28" r="8" stroke="#00C8F0" strokeWidth="1.3" />
        <circle cx="28" cy="28" r="2.5" fill="#F0325A" />
      </svg>
    );
  }
  return (
    <svg width="54" height="54" viewBox="0 0 56 56" fill="none" aria-hidden="true">
      <path d="M8 18C18 8 38 8 48 18" stroke="currentColor" strokeWidth="1.3" />
      <path d="M8 28C18 18 38 18 48 28" stroke="#00C8F0" strokeWidth="1.3" />
      <path d="M8 38C18 48 38 48 48 38" stroke="#F0325A" strokeWidth="1.5" />
    </svg>
  );
}

/**
 * Explosión 3D nítida (supersampled a 2.5x):
 * - Arranca en scale 0.4 y las letras que se acercan llegan hasta ~1.25 (3x visual, sin pixelarse)
 * - Opacidad continua de 1 a 0 a lo largo del scroll
 */
function ShatterChar({
  char,
  globalIndex,
  progress,
}: {
  char: string;
  globalIndex: number;
  progress: MotionValue<number>;
}) {
  const h1 = hash(globalIndex * 3.1 + 1.7);
  const h2 = hash(globalIndex * 7.3 + 4.9);
  const h3 = hash(globalIndex * 11.9 + 2.3);
  const h4 = hash(globalIndex * 17.7 + 8.1);
  const h5 = hash(globalIndex * 23.3 + 5.4);
  const h6 = hash(globalIndex * 29.1 + 9.2);

  const isForegroundShard = h5 > 0.78;
  const isThinSliver = !isForegroundShard && h5 < 0.28;

  const breakStart = h6 * 0.028;
  const breakEnd = breakStart + 0.16 + h3 * 0.035;

  const targetX = isForegroundShard
    ? (h1 * 2 - 1) * 32
    : (h1 * 2 - 1) * 56;
  const targetY = isForegroundShard
    ? (h2 * 2 - 0.65) * 42
    : (h2 * 2 - 1) * 60;

  // Profundidad moderada en Z + escala supersampled para máxima nitidez
  const targetZ = isForegroundShard
    ? 140 + h3 * 120
    : isThinSliver
      ? -120 - h3 * 220
      : (h3 * 2 - 1) * 180;

  const targetScale = isForegroundShard
    ? 0.92 + h4 * 0.36
    : isThinSliver
      ? 0.22 + h4 * 0.24
      : 0.18 + h4 * 0.34;

  const targetRotX = isForegroundShard
    ? (h2 - 0.5) * 65
    : isThinSliver
      ? (h2 > 0.5 ? 1 : -1) * (150 + h1 * 165)
      : (h2 - 0.5) * 300;

  const targetRotY = isForegroundShard
    ? (h1 - 0.5) * 60
    : isThinSliver
      ? (h1 > 0.5 ? 1 : -1) * (140 + h4 * 175)
      : (h1 - 0.5) * 310;

  const targetRotZ = isForegroundShard
    ? (h4 - 0.5) * 48
    : (h4 - 0.5) * 320;

  // 1 solo useTransform compuesto en lugar de 7 individuales + color heredado del contenedor (0 repaints por carácter)
  const transform = useTransform(progress, (p) => {
    const t = clamp01((p - breakStart) / (breakEnd - breakStart));
    if (t <= 0) {
      return `scale(${BASE_HIRES_SCALE})`;
    }
    const tx = targetX * t;
    const ty = targetY * t;
    const tz = targetZ * t;
    const sc = BASE_HIRES_SCALE + (targetScale - BASE_HIRES_SCALE) * t;
    const rx = targetRotX * t;
    const ry = targetRotY * t;
    const rz = targetRotZ * t;
    return `translate3d(${tx.toFixed(2)}vw, ${ty.toFixed(2)}vh, ${tz.toFixed(1)}px) scale(${sc.toFixed(3)}) rotateX(${rx.toFixed(1)}deg) rotateY(${ry.toFixed(1)}deg) rotateZ(${rz.toFixed(1)}deg)`;
  });

  // Opacidad progresiva de 1 a 0 mientras el usuario hace scroll
  const opacity = useTransform(progress, [breakStart + 0.01, breakEnd], [1, 0]);

  if (char === ' ') {
    return <span style={{ display: 'inline-block', width: '0.28em' }}>&nbsp;</span>;
  }

  return (
    <span className={styles.stackCharSlot}>
      <span className={styles.stackCharGhost} aria-hidden="true">
        {char}
      </span>
      <span className={styles.stackCharAnchor}>
        <motion.span
          className={styles.stackCharHiRes}
          style={{
            transform,
            opacity,
          }}
        >
          {char}
        </motion.span>
      </span>
    </span>
  );
}

/**
 * Órbita real en media luna (sin mezcla de unidades ni saltos):
 * - Desktop: curva semicircular real calculada con sin/cos (izq abajo→arriba, der arriba→abajo)
 * - Móvil: desplazamiento vertical puro en vh sin saltos
 */
function CrescentServiceItem({
  item,
  progress,
  isMobile,
}: {
  item: ServiceOrbitDef;
  progress: MotionValue<number>;
  isMobile: boolean;
}) {
  const [start, end] = isMobile ? item.mobileRange : item.desktopRange;
  const isLeft = item.side === 'left';

  const transform = useTransform(progress, (p) => {
    const t = clamp01((p - start) / (end - start));
    const arch = Math.sin(t * Math.PI);
    const sc = 0.92 + arch * 0.08;
    if (isMobile) {
      const valY = (0.5 - t) * 108;
      return `translate3d(0vw, ${valY.toFixed(2)}vh, 0) scale(${sc.toFixed(3)})`;
    }
    const angleX = (t - 0.5) * Math.PI;
    const curve = (1 - Math.cos(angleX)) * 12;
    const shiftX = isLeft ? -curve : curve;
    const angleY = isLeft ? (0.5 - t) * Math.PI : (t - 0.5) * Math.PI;
    const valY = Math.sin(angleY) * 52;
    const rot = Math.sin(angleY) * 5.5;
    return `translate3d(${shiftX.toFixed(2)}vw, ${valY.toFixed(2)}vh, 0) rotate(${rot.toFixed(2)}deg) scale(${sc.toFixed(3)})`;
  });

  const opacity = useTransform(progress, (p) => {
    if (p <= start || p >= end) return 0;
    const t = (p - start) / (end - start);
    if (t < 0.22) return clamp01(t / 0.22);
    if (t > 0.76) return clamp01((1 - t) / 0.24);
    return 1;
  });

  const pointerEvents = useTransform(opacity, (o) => (o > 0.08 ? 'auto' : 'none'));

  return (
    <div
      className={`${styles.orbitAnchor} ${
        isMobile
          ? styles['orbitAnchor--mobile']
          : isLeft
            ? styles['orbitAnchor--left']
            : styles['orbitAnchor--right']
      }`}
    >
      <motion.article
        className={styles.orbitCard}
        style={{ transform, opacity, pointerEvents }}
      >
        <div className={styles.orbitInner}>
          <div>
            <span className={styles.orbitNum}>{item.num}</span>
            <h3 className={styles.orbitTitle}>{item.title}</h3>
            <p className={styles.orbitDesc}>{item.desc}</p>
            <div className={styles.orbitAction}>
              <KineticButton
                href={item.href}
                label="Explorar servicio"
                variant="light"
              />
            </div>
          </div>

          <div className={styles.orbitGlyph}>
            <ServiceGlyph type={item.glyph} />
          </div>
        </div>
      </motion.article>
    </div>
  );
}

function ShutterSlat({
  index,
  total,
  progress,
}: {
  index: number;
  total: number;
  progress: MotionValue<number>;
}) {
  const reverseIndex = total - 1 - index;
const step = 0.07 / Math.max(total - 1, 1);
const start = 0.66 + reverseIndex * step;
const end = start + 0.055;
  const scaleY = useTransform(progress, [start, end], [0, 1]);

  return (
    <div className={styles.shutterSlatWrap}>
      <motion.div className={styles.shutterSlat} style={{ scaleY }} />
    </div>
  );
}

export function ServicesShowcase() {
  const trackRef = useRef<HTMLElement | null>(null);
  const [isMobile, setIsMobile] = useState(false);
  const [isDarkHud, setIsDarkHud] = useState(false);
  const [isInView, setIsInView] = useState(false);
  const [showStack, setShowStack] = useState(true);

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 960px)');
    const sync = () => setIsMobile(mq.matches);
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);

  useEffect(() => {
    const el = trackRef.current;
    if (!el) return;
    const io = new IntersectionObserver(
      (entries) => setIsInView(entries[0]?.isIntersecting ?? false),
      { threshold: 0.01 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const { scrollYProgress } = useScroll({
    target: trackRef,
    offset: ['start start', 'end end'],
  });

  const smooth = scrollYProgress;
  const darkOpacity = useTransform(smooth, [0, 0.095], [0, 1]);
  const stackColor = useTransform(smooth, [0, 0.075], ['#1b1b6b', '#ffffff']);

  useMotionValueEvent(smooth, 'change', (v) => {
    const dark = v > 0.035 && v < 0.77;
    setIsDarkHud((prev) => (prev === dark ? prev : dark));
    const stackActive = v < 0.27;
    setShowStack((prev) => (prev === stackActive ? prev : stackActive));
  });

  const monolithOpacity = useTransform(
    smooth,
    isMobile ? [0.01, 0.1, 0.17, 0.68] : [0.01, 0.11, 0.67, 0.74],
    isMobile ? [0, 0.95, 0.35, 0.35] : [0, 1, 1, 0.8]
  );
  const monolithScale = useTransform(smooth, [0.01, 0.18, 0.72], [0.58, 1, 1.06]);
  const monolithRotate = useTransform(smooth, [0.01, 0.2, 0.72], [-6, 0, 2]);
  const photoTwoOpacity = useTransform(smooth, [0.37, 0.46], [0, 1]);

  const stackVisibility = useTransform(smooth, [0.22, 0.25], [1, 0]);

  let runningCharIdx = 0;

  return (
    <section
      ref={trackRef}
      className={styles.sceneTrack}
      aria-label="Servicios de ZAGA Estudio Creativo"
    >
      <div className={styles.sticky} data-nav-theme={isDarkHud ? 'dark' : 'light'}>
        {/* 1. Fondo oscuro ahumado */}
        <motion.div
          className={styles.darkBackdrop}
          data-paused={isInView ? 'false' : 'true'}
          style={{ opacity: darkOpacity }}
          aria-hidden="true"
        >
          <div className={styles.smokeOne} />
          <div className={styles.smokeTwo} />
        </motion.div>

        {/* 2. Monolito central editorial (imagen limpia sin la Z) */}
        <div className={styles.monolithWrap} aria-hidden="true">
          <motion.div
            className={styles.monolith}
            style={{
              opacity: monolithOpacity,
              scale: monolithScale,
              rotate: monolithRotate,
            }}
          >
            <img
              src="https://images.unsplash.com/photo-1558655146-9f40138edfeb?auto=format&fit=crop&w=900&q=85"
              alt=""
              className={styles.monolithPhoto}
              loading="lazy"
            />
            <motion.img
              src="https://images.unsplash.com/photo-1522071820081-009f0129c71c?auto=format&fit=crop&w=900&q=85"
              alt=""
              className={styles.monolithPhoto}
              style={{ opacity: photoTwoOpacity }}
              loading="lazy"
            />
            <div className={styles.monolithVignette} />

            <div className={styles.monolithIndex}>
              <span>ZAGA STUDIO</span>
              <span>04 DISCIPLINAS</span>
            </div>
          </motion.div>
        </div>

        {/* 3. Tipografía gigante 3D nítida (supersampled) */}
        <motion.div
          className={styles.stackStage}
          style={{
            opacity: stackVisibility,
            color: stackColor,
            visibility: showStack ? 'visible' : 'hidden',
          }}
          aria-hidden="true"
        >
          {STACK_LINES.map((line, rowIdx) => (
            <div key={line} className={styles.stackRow}>
              {Array.from(line).map((char, charIdx) => {
                const idx = ++runningCharIdx;
                return (
                  <ShatterChar
                    key={`${rowIdx}-${charIdx}`}
                    char={char}
                    globalIndex={idx}
                    progress={smooth}
                  />
                );
              })}
            </div>
          ))}
        </motion.div>

        {/* 4. Servicios en media luna real / subida limpia en móvil */}
        <div className={styles.orbitStage}>
          {ORBIT_SERVICES.map((service) => (
            <CrescentServiceItem
              key={service.id}
              item={service}
              progress={smooth}
              isMobile={isMobile}
            />
          ))}
        </div>

        {/* 5. HUD único interactivo */}
        <div
          className={`${styles.hudLayer} ${
            isDarkHud ? styles.hudDark : styles.hudLight
          }`}
        >
          <div className={styles.hudTop}>
            <BlurScatterText
              as="div"
              mode="char"
              lines={['Nuestros servicios']}
              duration={0.85}
              spread={0.45}
            />
          </div>

          <div className={styles.hudBottom}>
            <div className={styles.hudTagline}>
              {isDarkHud
                ? 'Cuatro disciplinas. Un mismo estándar creativo.'
                : 'Estrategia con intención. Hecho para convertir.'}
            </div>
            <div className={styles.hudCta}>
              <KineticButton
                href="/servicios"
                label="Ver servicios"
                variant={isDarkHud ? 'light' : 'navy'}
              />
            </div>
          </div>
        </div>

        {/* 6. Transición de rendijas */}
        <div className={styles.shutterOverlay} aria-hidden="true">
          {Array.from({ length: SHUTTER_COUNT }).map((_, idx) => (
            <ShutterSlat
              key={idx}
              index={idx}
              total={SHUTTER_COUNT}
              progress={smooth}
            />
          ))}
        </div>
      </div>
    </section>
  );
}