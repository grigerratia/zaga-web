'use client';

import { useRef, useState } from 'react';
import {
  motion,
  type MotionValue,
  useMotionValueEvent,
  useScroll,
  useTransform,
} from 'framer-motion';
import { ArrowDown } from 'lucide-react';
import {
  BlurScatterText,
  EASE_ZAGA,
} from '@/components/motion/MotionPrimitives';
import { ClothImage, type ClothAnglePreset } from '@/components/ui/ChothImage';
import { KineticButton } from '@/components/ui/KineticButton';
import { SplitBlurTypeText } from '@/components/ui/SplitBlurTypeText';
import styles from './ServicesPageClient.module.scss';

interface ServiceBlock {
  slug: string;
  num: string;
  title: string;
  micro: string;
  description: string;
  leftTheme: 'light' | 'dark';
  image: string;
  angleMode: ClothAnglePreset;
  capabilities: string[];
}

const SERVICES_DATA: ServiceBlock[] = [
  {
    slug: 'gestion-redes-sociales',
    num: '01',
    title: 'Gestión de redes sociales',
    micro: 'Sistema visual continuo para marcas que buscan presencia real.',
    description:
      'Dirigimos tu comunicación digital con estética de estudio, estrategia semanal y consistencia editorial sin improvisar.',
    leftTheme: 'light',
    image:
      'https://images.unsplash.com/photo-1611162617474-5b21e879e113?auto=format&fit=crop&w=1400&q=85',
    angleMode: 'interactive',
    capabilities: [
      'Estrategia y pilares de contenido',
      'Dirección visual y estética de feed',
      'Guiones y redacción editorial',
      'Producción de Reels y carruseles',
      'Calendario y flujo en Notion',
      'Métricas y reporte mensual',
    ],
  },
  {
    slug: 'pauta-publicitaria',
    num: '02',
    title: 'Pauta publicitaria',
    micro: 'Inversión medible, creativos que retienen y conversión real.',
    description:
      'Diseñamos y optimizamos campañas en Meta Ads enfocadas en atraer prospectos calificados y sostener resultados constantes.',
    leftTheme: 'dark',
    image:
      'https://images.unsplash.com/photo-1551288049-bebda4e38f71?auto=format&fit=crop&w=1400&q=85',
    angleMode: 'diag-bl-tr',
    capabilities: [
      'Arquitectura de campañas en Meta Ads',
      'Creativos diseñados para convertir',
      'Segmentación y audiencias activas',
      'Pruebas A/B de anuncios y copys',
      'Optimización continua de presupuesto',
      'Reportes claros orientados a retorno',
    ],
  },
  {
    slug: 'zaga-in-house',
    num: '03',
    title: 'ZAGA IN HOUSE',
    micro: 'Tu equipo creativo integrado sin estructura pesada.',
    description:
      'Nos sumamos a tu operación como dirección creativa y producción dedicada para marcas con lanzamientos activos y alto volumen visual.',
    leftTheme: 'light',
    image:
      'https://images.unsplash.com/photo-1542744173-8e7e53415bb0?auto=format&fit=crop&w=1400&q=85',
    angleMode: 'bottom-top',
    capabilities: [
      'Dirección creativa continua',
      'Jornadas de producción audiovisual',
      'Sistemas de diseño y plantillas de marca',
      'Acompañamiento en lanzamientos clave',
      'Integración directa con tu equipo comercial',
    ],
  },
  {
    slug: 'asesorias-1-1',
    num: '04',
    title: 'Asesorías 1:1',
    micro: 'Claridad estratégica en sesiones directas y accionables.',
    description:
      'Auditamos tus canales, ordenamos tu mensaje e instalamos flujos de contenido con IA adaptados a tu ritmo para que escales con criterio.',
    leftTheme: 'dark',
    image:
      'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=1400&q=85',
    angleMode: 'interactive',
    capabilities: [
      'Auditoría completa de perfil y mensaje',
      'Hoja de ruta de contenido trimestral',
      'Implementación de flujos con IA',
      'Revisión de pauta y embudo comercial',
      'Sistema operativo en Notion',
    ],
  },
];

const PROCESS_STEPS = [
  {
    step: 'PASO - 1',
    title: 'Diagnóstico',
    body: 'Comenzamos escuchando. Entender tu marca, audiencia y punto de partida nos permite definir el enfoque correcto antes de crear.',
    range: [0.04, 0.22] as [number, number],
    lineRange: [0.1, 0.28] as [number, number],
  },
  {
    step: 'PASO - 2',
    title: 'Dirección y Producción',
    body: 'Traducimos la estrategia en sistemas visuales, contenido editorial, pauta y flujos de trabajo con IA ejecutados con precisión.',
    range: [0.26, 0.44] as [number, number],
    lineRange: [0.32, 0.5] as [number, number],
  },
  {
    step: 'PASO - 3',
    title: 'Optimización y Escala',
    body: 'Medimos cada ciclo con datos reales para pulir lo que funciona, sostener la estética de tu marca y multiplicar resultados.',
    range: [0.48, 0.66] as [number, number],
    lineRange: [0.54, 0.7] as [number, number],
  },
];

const BLIND_SLATS = [0, 1, 2, 3, 4, 5, 6, 7];

function WipeSlat({
  index,
  total,
  progress,
  windowStart,
  windowEnd,
  className,
}: {
  index: number;
  total: number;
  progress: MotionValue<number>;
  windowStart: number;
  windowEnd: number;
  className: string;
}) {
  // Persiana escalonada desde abajo hacia arriba (franjas inferiores crecen primero)
  const reverseOrder = total - 1 - index;
  const span = windowEnd - windowStart;
  const start = windowStart + (reverseOrder / total) * (span * 0.48);
  const end = Math.min(windowEnd, start + span * 0.56);
  const scaleY = useTransform(progress, [start, end], [0, 1]);

  return (
    <motion.div
      className={className}
      style={{ scaleY }}
      aria-hidden="true"
    />
  );
}

function ProcessStepColumn({
  item,
  index,
  progress,
}: {
  item: (typeof PROCESS_STEPS)[number];
  index: number;
  progress: MotionValue<number>;
}) {
  const opacity = useTransform(progress, item.range, [0, 1]);
  const y = useTransform(progress, item.range, [28, 0]);
  const lineScale = useTransform(progress, item.lineRange, [0, 1]);
  const endPlusRotate = useTransform(progress, item.lineRange, [45, 0]);

  return (
    <motion.article className={styles.stepCard} style={{ opacity, y }}>
      <div>
        <span className={styles.stepKicker}>{item.step}</span>
        <h3 className={styles.stepHeading}>{item.title}</h3>
        <p className={styles.stepBody}>{item.body}</p>
      </div>

      <div className={styles.stepRuleRow} aria-hidden="true">
        <span className={styles.stepPlus}>+</span>
        <span className={styles.stepLineTrack}>
          <motion.span
            className={styles.stepLineFill}
            style={{ scaleX: lineScale }}
          />
        </span>
        {index === PROCESS_STEPS.length - 1 && (
          <motion.span
            className={styles.stepPlus}
            style={{ rotate: endPlusRotate }}
          >
            +
          </motion.span>
        )}
      </div>
    </motion.article>
  );
}

function ServiceSplitRow({
  service,
  isFirst,
}: {
  service: ServiceBlock;
  isFirst: boolean;
}) {
  const [hoveredCap, setHoveredCap] = useState<number | null>(null);
  const [capTriggers, setCapTriggers] = useState<number[]>(() =>
    service.capabilities.map(() => 0)
  );

  function handleCapEnter(idx: number) {
    setHoveredCap(idx);
    setCapTriggers((prev) => prev.map((c, i) => (i === idx ? c + 1 : c)));
  }

  return (
    <article
      className={`${styles.serviceBand} ${
        isFirst ? styles.serviceBandFirst : ''
      }`}
    >
      {!isFirst && (
        <span className={styles.intersectionCross} aria-hidden="true">
          +
        </span>
      )}

      {/* Izquierda 50%: Escenario visual fijo alternando claro/oscuro */}
      <div
        className={`${styles.leftCol} ${
          service.leftTheme === 'dark'
            ? styles.leftColDark
            : styles.leftColLight
        }`}
      >
        <div className={styles.leftSticky}>
          <p className={styles.leftMicro}>{service.micro}</p>

          <div className={styles.visualFrame}>
            <span className={styles.cornerTL} aria-hidden="true" />
            <span className={styles.cornerBR} aria-hidden="true" />
            <div className={styles.clothWrap}>
              <ClothImage
                src={service.image}
                alt={service.title}
                angleMode={service.angleMode}
                baseAmplitude={0.018}
                frequency={4.5}
                borderRadius={5}
              />
            </div>
            <div className={styles.frameMeta}>
              <span>ZAGA · {service.title}</span>
              <strong>{service.num}</strong>
            </div>
          </div>
        </div>
      </div>

      {/* Derecha 50%: Contenido limpio + lista de capacidades interactivas */}
      <div className={styles.rightCol}>
        <div className={styles.rightInner}>
          <span className={styles.serviceNumTag}>
            {service.num} · Especialidad
          </span>

          <BlurScatterText
            as="h2"
            mode="word"
            className={styles.serviceTitle}
            lines={[service.title]}
            duration={0.85}
            spread={0.48}
          />

          <p className={styles.serviceDesc}>{service.description}</p>

          <h3 className={styles.capLabel}>Capacidades clave</h3>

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
                  <SplitBlurTypeText
                    text={cap}
                    triggerCount={capTriggers[idx] ?? 0}
                  />
                  {idx < service.capabilities.length - 1 && (
                    <motion.span
                      className={styles.capSweep}
                      initial={false}
                      animate={{ scaleX: isHovered ? 1 : 0 }}
                      transition={{ duration: 0.38, ease: EASE_ZAGA }}
                      aria-hidden="true"
                    />
                  )}
                </li>
              );
            })}
          </ul>

          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '1.25rem 2rem' }}>
          <KineticButton
            href={`/servicios/${service.slug}`}
            label="Ver detalle"
            variant="navy"
          />
          <KineticButton
            href={`/contacto?servicio=${service.slug}`}
            label="Solicitar servicio"
            variant="fuchsia"
          />
        </div>
        </div>
      </div>
    </article>
  );
}

export function ServicesPageClient({ whatsapp }: { whatsapp: string }) {
  const openingRef = useRef<HTMLElement | null>(null);
  const processRef = useRef<HTMLElement | null>(null);

  const [openingNavTheme, setOpeningNavTheme] = useState<'dark' | 'light'>(
    'dark'
  );
  const [processNavTheme, setProcessNavTheme] = useState<'light' | 'dark'>(
    'light'
  );

  // Scroll Actos 1-3 + Persiana a Claro
  const { scrollYProgress: openProgress } = useScroll({
    target: openingRef,
    offset: ['start start', 'end end'],
  });

  useMotionValueEvent(openProgress, 'change', (v) => {
    const next = v >= 0.9 ? 'light' : 'dark';
    setOpeningNavTheme((prev) => (prev === next ? prev : next));
  });

  // Transformaciones del fondo orbital a lo largo de los 3 actos oscuros
  const orbitRotate = useTransform(openProgress, [0, 0.8], [0, 38]);
  const orbitScale = useTransform(openProgress, [0, 0.38, 0.72], [1, 1.18, 0.96]);
  const orbitOpacity = useTransform(openProgress, [0, 0.72, 0.86], [0.95, 0.85, 0.2]);

  // Acto 1: Titular principal
  const act1Opacity = useTransform(openProgress, [0, 0.18, 0.28], [1, 1, 0]);
  const act1Y = useTransform(openProgress, [0, 0.28], [0, -48]);
  const act1Pointer = useTransform(openProgress, (v) =>
    v < 0.25 ? 'auto' : 'none'
  );

  // Acto 2: Manifiesto central + botones
  const act2Opacity = useTransform(
    openProgress,
    [0.24, 0.34, 0.5, 0.58],
    [0, 1, 1, 0]
  );
  const act2Y = useTransform(openProgress, [0.24, 0.36, 0.58], [42, 0, -42]);
  const act2Pointer = useTransform(openProgress, (v) =>
    v >= 0.27 && v <= 0.56 ? 'auto' : 'none'
  );

  // Acto 3: Banda horizontal cinética
  const act3Opacity = useTransform(
    openProgress,
    [0.54, 0.63, 0.82, 0.9],
    [0, 1, 1, 0]
  );
  const marqueeX = useTransform(openProgress, [0.52, 0.88], ['16%', '-42%']);

  // Scroll Acto 5: Cómo trabajamos + Persiana final al Footer
  const { scrollYProgress: processProgress } = useScroll({
    target: processRef,
    offset: ['start start', 'end end'],
  });

  useMotionValueEvent(processProgress, 'change', (v) => {
    const next = v >= 0.86 ? 'dark' : 'light';
    setProcessNavTheme((prev) => (prev === next ? prev : next));
  });

  const whatsappHref = `https://wa.me/${whatsapp}?text=${encodeURIComponent(
    'Hola ZAGA Estudio Creativo, vengo desde /servicios y quiero conversar sobre mi marca.'
  )}`;

  return (
    <div className={styles.pageWrap}>
      {/* ==================== ACTOS 1-3: APERTURA OSCURA + PERSIANA A CLARO ==================== */}
      <section
        ref={openingRef}
        className={styles.openingTrack}
        data-nav-theme={openingNavTheme}
        aria-label="Áreas de especialidad de ZAGA"
      >
        <div className={styles.openingSticky}>
          {/* Anillos orbitales + geometría sutil */}
          <motion.div
            className={styles.orbitalStage}
            style={{
              rotate: orbitRotate,
              scale: orbitScale,
              opacity: orbitOpacity,
            }}
            aria-hidden="true"
          >
            <svg
              className={styles.orbitalSvg}
              viewBox="0 0 1120 640"
              fill="none"
            >
              <defs>
                <linearGradient id="zagaRimA" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#00D2F3" stopOpacity="0.65" />
                  <stop offset="50%" stopColor="#ffffff" stopOpacity="0.16" />
                  <stop offset="100%" stopColor="#F0325A" stopOpacity="0.55" />
                </linearGradient>
                <linearGradient id="zagaRimB" x1="100%" y1="0%" x2="0%" y2="100%">
                  <stop offset="0%" stopColor="#F0325A" stopOpacity="0.6" />
                  <stop offset="55%" stopColor="#ffffff" stopOpacity="0.12" />
                  <stop offset="100%" stopColor="#00D2F3" stopOpacity="0.45" />
                </linearGradient>
              </defs>

              <ellipse cx="560" cy="320" rx="450" ry="205" className={styles.orbitRing} />
              <ellipse cx="560" cy="320" rx="395" ry="170" className={styles.orbitRing} />
              <ellipse cx="560" cy="320" rx="340" ry="135" className={styles.orbitRing} />

              {/* Pieza 1: Arcos concéntricos (arriba izquierda) */}
              <g transform="translate(220 110) rotate(-18)">
                {[18, 30, 42, 54].map((r) => (
                  <path
                    key={r}
                    d={`M ${60 - r} 60 A ${r} ${r} 0 1 1 ${60 + r} 60`}
                    stroke="url(#zagaRimA)"
                    strokeWidth="2.4"
                    fill="none"
                  />
                ))}
              </g>

              {/* Pieza 2: Doble onda simétrica (arriba derecha) */}
              <g transform="translate(675 72) rotate(22)">
                {[16, 28, 40].map((r) => (
                  <g key={r}>
                    <path
                      d={`M ${50 - r} 46 A ${r} ${r} 0 0 1 ${50 + r} 46`}
                      stroke="url(#zagaRimB)"
                      strokeWidth="2.2"
                      fill="none"
                    />
                    <path
                      d={`M ${50 - r} 58 A ${r} ${r} 0 0 0 ${50 + r} 58`}
                      stroke="rgba(255,255,255,0.22)"
                      strokeWidth="2"
                      fill="none"
                    />
                  </g>
                ))}
              </g>

              {/* Pieza 3: Cuadrados concéntricos en perspectiva (derecha) */}
              <g transform="translate(915 240) rotate(36)">
                {[16, 30, 44, 58, 72].map((s) => (
                  <rect
                    key={s}
                    x={-s / 2}
                    y={-s / 2}
                    width={s}
                    height={s}
                    stroke="url(#zagaRimA)"
                    strokeWidth="1.8"
                    fill="none"
                  />
                ))}
              </g>

              {/* Pieza 4: Rejilla diagonal (izquierda) */}
              <g transform="translate(155 340) rotate(-28)">
                {[-36, -24, -12, 0, 12, 24, 36].map((y) => (
                  <line
                    key={y}
                    x1="-44"
                    y1={y}
                    x2="44"
                    y2={y}
                    stroke="url(#zagaRimB)"
                    strokeWidth="2.2"
                  />
                ))}
              </g>

              {/* Pieza 5: Anillos radiales (abajo derecha) */}
              <g transform="translate(835 475)">
                {[14, 26, 38, 50].map((r) => (
                  <circle
                    key={r}
                    cx="0"
                    cy="0"
                    r={r}
                    stroke="rgba(255,255,255,0.2)"
                    strokeWidth="2"
                    fill="none"
                  />
                ))}
                <circle
                  cx="0"
                  cy="0"
                  r="58"
                  stroke="url(#zagaRimA)"
                  strokeWidth="1.4"
                  fill="none"
                />
              </g>

              {/* Pieza 6: Barras escalonadas (abajo centro-izquierda) */}
              <g transform="translate(475 510) rotate(-8)">
                {[-48, -36, -24, -12, 0, 12, 24, 36, 48].map((y) => (
                  <line
                    key={y}
                    x1="-16"
                    y1={y}
                    x2="16"
                    y2={y}
                    stroke="rgba(255,255,255,0.28)"
                    strokeWidth="2.6"
                  />
                ))}
              </g>
            </svg>
          </motion.div>

          {/* ACTO 1: Áreas de especialidad */}
          <motion.div
            className={styles.actLayer}
            style={{
              opacity: act1Opacity,
              y: act1Y,
              pointerEvents: act1Pointer,
            }}
          >
            <span className={styles.actKicker}>
              <span>✦</span> Lo que hacemos mejor
            </span>

            <BlurScatterText
              as="h1"
              mode="char"
              className={styles.heroTitle}
              lines={['Áreas de especialidad.']}
              accentLastChar
              accentClassName={styles.accentDot}
              duration={0.95}
              spread={0.5}
            />

            <div className={styles.heroBottomMeta}>
              <div className={styles.disciplineTags}>
                <span>Gestión de redes sociales</span>
                <span>Pauta publicitaria</span>
                <span>ZAGA IN HOUSE</span>
                <span>Asesorías 1:1</span>
                <span>Sistemas con IA</span>
              </div>
            </div>

            <div className={styles.scrollCircle} aria-hidden="true">
              <ArrowDown size={14} strokeWidth={1.8} />
            </div>
          </motion.div>

          {/* ACTO 2: Disciplinas enfocadas + botones */}
          <motion.div
            className={styles.actLayer}
            style={{
              opacity: act2Opacity,
              y: act2Y,
              pointerEvents: act2Pointer,
            }}
          >
            <h2 className={styles.manifestoTitle}>
              Disciplinas enfocadas donde estrategia, estética y sistemas con IA
              trabajan como uno<span className={styles.accentDot}>.</span>
            </h2>

            <div className={styles.manifestoActions}>
              <KineticButton
                href="/portafolio"
                label="Ver portafolio"
                variant="light"
              />
              <KineticButton
                href={whatsappHref}
                external
                label="Hablemos"
                variant="lightFuchsia"
              />
            </div>
          </motion.div>

          {/* ACTO 3: Marquee cinético horizontal */}
          <motion.div
            className={`${styles.actLayer} ${styles.marqueeAct}`}
            style={{ opacity: act3Opacity, pointerEvents: 'none' }}
          >
            <motion.div
              className={styles.marqueeTrack}
              style={{ x: marqueeX }}
            >
              <span className={styles.marqueeWord}>Estrategia</span>
              <span className={styles.marqueePlus}>+</span>
              <span className={styles.marqueeWord}>Contenido</span>
              <span className={styles.marqueePlus}>+</span>
              <span className={styles.marqueeWord}>Pauta</span>
              <span className={styles.marqueePlus}>+</span>
              <span className={styles.marqueeWord}>In House</span>
              <span className={styles.marqueePlus}>+</span>
              <span className={styles.marqueeWord}>Sistemas IA</span>
            </motion.div>

            <span className={styles.marqueeCaption}>
              <span>✦</span> Capacidades diseñadas para escalar tu marca.
            </span>
          </motion.div>

          {/* PERSIANA HORIZONTAL: Oscuro -> Claro */}
          <div className={styles.blindsLayer} aria-hidden="true">
            {BLIND_SLATS.map((idx) => (
              <WipeSlat
                key={`to-light-${idx}`}
                index={idx}
                total={BLIND_SLATS.length}
                progress={openProgress}
                windowStart={0.78}
                windowEnd={0.98}
                className={styles.blindSlatLight}
              />
            ))}
          </div>
        </div>
      </section>

      {/* ==================== ACTO 4: VITRINA 50/50 POR SERVICIO ==================== */}
      <section
        className={styles.showcaseSection}
        data-nav-theme="light"
        aria-label="Detalle de servicios de ZAGA"
      >
        {SERVICES_DATA.map((service, idx) => (
          <ServiceSplitRow
            key={service.slug}
            service={service}
            isFirst={idx === 0}
          />
        ))}
      </section>

      {/* ==================== ACTO 5: CÓMO TRABAJAMOS + PERSIANA AL FOOTER ==================== */}
      <section
        ref={processRef}
        className={styles.processTrack}
        data-nav-theme={processNavTheme}
        aria-label="Cómo trabajamos en ZAGA"
      >
        <div className={styles.processSticky}>
          <div className={styles.container}>
            <div className={styles.processLayout}>
              <span className={styles.processRailLabel}>Nuestro proceso</span>

              <div className={styles.processMain}>
                <BlurScatterText
                  as="h2"
                  mode="word"
                  className={styles.processTitle}
                  lines={['Cómo trabajamos.']}
                  accentLastChar
                  accentClassName={styles.accentDot}
                  duration={0.9}
                  spread={0.5}
                />

                <p className={styles.processSub}>
                  Un método claro y replicable aplicado a cada marca.
                </p>

                <div className={styles.stepsGrid}>
                  {PROCESS_STEPS.map((item, idx) => (
                    <ProcessStepColumn
                      key={item.step}
                      item={item}
                      index={idx}
                      progress={processProgress}
                    />
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* PERSIANA HORIZONTAL FINAL: Claro -> Oscuro abriendo al Footer */}
          <div className={styles.blindsLayer} aria-hidden="true">
            {BLIND_SLATS.map((idx) => (
              <WipeSlat
                key={`to-footer-${idx}`}
                index={idx}
                total={BLIND_SLATS.length}
                progress={processProgress}
                windowStart={0.74}
                windowEnd={0.98}
                className={styles.blindSlatDark}
              />
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}