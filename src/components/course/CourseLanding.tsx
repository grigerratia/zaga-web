'use client';

import { useEffect, useRef, useState } from 'react';
import {
  animate,
  AnimatePresence,
  motion,
  useInView,
} from 'framer-motion';
import { ArrowDownRight, Check, Plus } from 'lucide-react';
import {
  AnimatedCurve,
  BlurScatterText,
  EASE_ZAGA,
  FadeUp,
} from '@/components/motion/MotionPrimitives';
import { ClothImage } from '@/components/ui/ChothImage';
import { KineticButton } from '@/components/ui/KineticButton';
import { SplitBlurTypeText } from '@/components/ui/SplitBlurTypeText';
import styles from './CourseLanding.module.scss';

export interface CourseModuleItem {
  id: string;
  title: string;
  position: number;
  description?: string | null;
  lessonTitles?: string[];
}

export interface CourseLandingProps {
  slug?: string;
  title: string;
  lead: string;
  coverImage: string;
  price: number;
  comparePrice: number;
  launchDate?: string | null;
  isLaunchActive: boolean;
  modules: CourseModuleItem[];
  whatsapp: string;
  spotsRemaining?: number | null;
  showCatalogLink?: boolean;
}

const OUTCOMES = [
  {
    num: '01',
    title: 'Estrategia antes de publicar',
    desc: 'Dejas de improvisar posts de último minuto. Defines pilares, audiencia real y objetivos claros para cada semana.',
  },
  {
    num: '02',
    title: 'IA con criterio editorial',
    desc: 'Aprendes a entrenar prompts con el tono de tu marca para generar ideas, guiones y copys que no suenan a plantilla genérica.',
  },
  {
    num: '03',
    title: 'Producción visual en menos tiempo',
    desc: 'Combinas Canva y herramientas de IA para sostener un feed coherente, limpio y reconocible sin depender de largas jornadas.',
  },
  {
    num: '04',
    title: 'Sistema replicable en Notion',
    desc: 'Te llevas el mismo flujo de calendario, aprobación y métricas mensuales que usamos internamente en ZAGA.',
  },
];

const MODULE_DETAILS: Array<{ desc: string; topics: string[] }> = [
  {
    desc: 'Bases claras para que la inteligencia artificial trabaje sobre una estrategia real y no sobre ocurrencias.',
    topics: [
      'Diagnóstico de perfil, propuesta de valor y audiencia objetivo',
      'Construcción de pilares de contenido que conectan y venden',
      'Guía práctica de tono de voz para entrenar tus prompts',
    ],
  },
  {
    desc: 'Convierte un mes de publicaciones en una sesión enfocada usando prompts estructurados.',
    topics: [
      'Generación de bancos de ideas filtrados por intención',
      'Armado de calendario mensual balanceado (alcance, autoridad, venta)',
      'Sistemas para reciclar piezas ganadoras sin repetirte',
    ],
  },
  {
    desc: 'Redacción directa para Reels, carruseles y descripciones que retienen atención desde la primera línea.',
    topics: [
      'Ganchos de apertura y estructura narrativa para video corto',
      'Prompts editables para carruseles educativos y comerciales',
      'Edición humana: cómo pulir resultados de IA en minutos',
    ],
  },
  {
    desc: 'Acelera el diseño diario manteniendo coherencia tipográfica, jerarquía visual y estilo de estudio.',
    topics: [
      'Configuración de kit de marca y plantillas modulares en Canva',
      'Uso práctico de funciones de IA dentro del flujo de diseño',
      'Criterios de composición, aire visual y legibilidad móvil',
    ],
  },
  {
    desc: 'Ordena toda tu producción en un tablero centralizado listo para trabajar solo o con equipo.',
    topics: [
      'Instalación y adaptación de la plantilla de Notion de ZAGA',
      'Estados de producción: idea, guion, diseño, programación',
      'Control semanal para cumplir sin saturarte',
    ],
  },
  {
    desc: 'Interpreta los números que importan para ajustar el mes siguiente con criterio real.',
    topics: [
      'Qué métricas mirar según formato (Reels, carruseles, historias)',
      'Cómo apoyar el análisis de reportes mensuales con IA',
      'Decisiones prácticas para escalar lo que ya funciona',
    ],
  },
  {
    desc: 'Recursos descargables y análisis real de cómo aplicamos todo el flujo en marcas activas.',
    topics: [
      'Biblioteca de prompts listos para copiar y adaptar',
      'Plantillas editables de Notion y reportes mensuales',
      'Recorrido paso a paso por casos reales del estudio',
    ],
  },
];

const INCLUDED_ITEMS = [
  '7 módulos grabados en video HD, sin relleno y directos al grano',
  'Acceso vitalicio al Aula Virtual de ZAGA y futuras actualizaciones',
  'Plantilla completa de calendario y flujo de trabajo en Notion',
  'Biblioteca de prompts editoriales para ideas, guiones y copys',
  'Casos reales comentados desde el criterio del estudio',
  'Ritmo 100% flexible: avanzas desde cualquier dispositivo',
];

const FAQS = [
  {
    q: '¿Necesito experiencia previa con herramientas de inteligencia artificial?',
    a: 'No. Empezamos desde los fundamentos estratégicos y te mostramos paso a paso cómo estructurar prompts claros y reutilizables, incluso si nunca has trabajado con IA para redes.',
  },
  {
    q: '¿Las clases son en vivo o grabadas?',
    a: 'El curso es 100% grabado en lecciones concisas dentro del Aula Virtual de ZAGA, para que avances a tu ritmo y vuelvas a consultar cada módulo cuando lo necesites.',
  },
  {
    q: '¿Por cuánto tiempo tengo acceso al contenido y a las plantillas?',
    a: 'El pago es único y te da acceso de por vida a los 7 módulos, a las plantillas descargables y a las actualizaciones que vayamos incorporando al programa.',
  },
  {
    q: '¿Sirve si manejo mi propia marca o si trabajo como community manager?',
    a: 'Funciona para ambos. Si gestionas tu emprendimiento te ahorra horas cada semana; si llevas cuentas de clientes, puedes replicar el sistema de Notion y los flujos de IA para escalar tu trabajo.',
  },
  {
    q: '¿Cómo funciona la inscripción y el acceso al Aula Virtual?',
    a: 'Completas tu registro en el enlace de inscripción, confirmas tu pago y recibes tus credenciales para entrar directamente al Aula Virtual desde el menú superior de esta web.',
  },
];

function pad2(n: number): string {
  return String(Math.max(0, Math.floor(n))).padStart(2, '0');
}

function computeRemaining(targetMs: number) {
  const diff = Math.max(0, targetMs - Date.now());
  return {
    days: pad2(Math.floor(diff / (1000 * 60 * 60 * 24))),
    hours: pad2(Math.floor((diff / (1000 * 60 * 60)) % 24)),
    mins: pad2(Math.floor((diff / (1000 * 60)) % 60)),
    secs: pad2(Math.floor((diff / 1000) % 60)),
  };
}

function formatPrice(val: number): string {
  return Number.isInteger(val) ? String(val) : val.toFixed(2);
}

function AnimatedPrice({
  value,
  className,
}: {
  value: number;
  className: string;
}) {
  const ref = useRef<HTMLSpanElement | null>(null);
  const isInView = useInView(ref, { once: true, amount: 0.4 });
  const [display, setDisplay] = useState(value);

  useEffect(() => {
    if (!isInView) return;
    const isInt = Number.isInteger(value);
    const controls = animate(0, value, {
      duration: 1.05,
      ease: EASE_ZAGA,
      onUpdate: (latest) =>
        setDisplay(isInt ? Math.round(latest) : Math.round(latest * 100) / 100),
    });
    return () => controls.stop();
  }, [isInView, value]);

  return (
    <span ref={ref} className={className}>
      ${formatPrice(display)} USD
    </span>
  );
}

function RollingDigit({ value, label }: { value: string; label: string }) {
  return (
    <div className={styles.countUnit}>
      <div className={styles.digitSlot}>
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.span
            key={value}
            className={styles.digitValue}
            initial={{ y: '85%', opacity: 0, filter: 'blur(4px)' }}
            animate={{ y: '0%', opacity: 1, filter: 'blur(0px)' }}
            exit={{ y: '-85%', opacity: 0, filter: 'blur(4px)' }}
            transition={{ duration: 0.3, ease: EASE_ZAGA }}
          >
            {value}
          </motion.span>
        </AnimatePresence>
      </div>
      <span className={styles.countLabel}>{label}</span>
    </div>
  );
}

function CourseLandingCountdown({ launchDate }: { launchDate: string }) {
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const isInView = useInView(wrapRef, { amount: 0.1 });
  const [timeLeft, setTimeLeft] = useState({
    days: '--',
    hours: '--',
    mins: '--',
    secs: '--',
  });

  useEffect(() => {
    if (!isInView) return;
    const targetMs = new Date(launchDate).getTime();
    if (Number.isNaN(targetMs)) return;

    const tick = () => {
      if (document.hidden) return;
      setTimeLeft(computeRemaining(targetMs));
    };
    const init = window.setTimeout(tick, 0);
    const interval = window.setInterval(tick, 1000);
    return () => {
      window.clearTimeout(init);
      window.clearInterval(interval);
    };
  }, [launchDate, isInView]);

  return (
    <div
      ref={wrapRef}
      className={styles.countdown}
      aria-label="Cuenta regresiva de lanzamiento"
    >
      <RollingDigit value={timeLeft.days} label="Días" />
      <span className={styles.countSep} aria-hidden="true">
        :
      </span>
      <RollingDigit value={timeLeft.hours} label="Hrs" />
      <span className={styles.countSep} aria-hidden="true">
        :
      </span>
      <RollingDigit value={timeLeft.mins} label="Min" />
      <span className={styles.countSep} aria-hidden="true">
        :
      </span>
      <RollingDigit value={timeLeft.secs} label="Seg" />
    </div>
  );
}

export function CourseLanding({
  slug,
  title,
  lead,
  coverImage,
  price,
  comparePrice,
  launchDate,
  isLaunchActive,
  modules,
  whatsapp,
  spotsRemaining = null,
}: CourseLandingProps) {
  const [hoveredOutcome, setHoveredOutcome] = useState<number | null>(null);
  const [outcomeTriggers, setOutcomeTriggers] = useState<number[]>(() =>
    OUTCOMES.map(() => 0)
  );

  const [hoveredModule, setHoveredModule] = useState<number | null>(null);
  const [openModuleIdx, setOpenModuleIdx] = useState<number | null>(0);
  const [moduleTriggers, setModuleTriggers] = useState<number[]>(() =>
    modules.map(() => 0)
  );

  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0);

  const ledgerRef = useRef<HTMLDivElement | null>(null);
  const ledgerInView = useInView(ledgerRef, { once: true, amount: 0.3 });

  const savingsPct =
    comparePrice > price
      ? Math.round(((comparePrice - price) / comparePrice) * 100)
      : 0;

  const cleanWa = whatsapp.replace(/\D/g, '') || '584120837354';
  const whatsappCourseHref = `https://wa.me/${cleanWa}?text=${encodeURIComponent(
    `Hola ZAGA, tengo una consulta sobre el curso "${title}".`
  )}`;
  const registerHref = slug ? `/curso/${slug}/registro` : '/curso/registro';
  const isSoldOut = spotsRemaining !== null && spotsRemaining <= 0;

  const dynamicIncludedItems = [
    `${modules.length} módulos grabados en video HD, sin relleno y directos al grano`,
    ...INCLUDED_ITEMS.slice(1),
  ];

  function handleOutcomeEnter(idx: number) {
    setHoveredOutcome(idx);
    setOutcomeTriggers((prev) => prev.map((c, i) => (i === idx ? c + 1 : c)));
  }

  function handleModuleEnter(idx: number) {
    setHoveredModule(idx);
    setModuleTriggers((prev) => {
      const base =
        prev.length === modules.length ? prev : modules.map(() => 0);
      return base.map((c, i) => (i === idx ? c + 1 : c));
    });
  }

  return (
    <div className={styles.pageWrap}>
      {/* ==================== 1. HERO OSCURO EDITORIAL ==================== */}
      <section
        className={styles.heroSection}
        data-nav-theme="dark"
        aria-label="Presentación del curso"
      >
        <div className={styles.container}>
          <div className={styles.topSpecBar}>
            <span>
              <span className={styles.specAccent}>00</span> · Academia ZAGA
            </span>
            <span>Modalidad 100% grabada · Acceso vitalicio</span>
          </div>

          <div className={styles.heroGrid}>
            <div className={styles.heroLeft}>
              <span className={styles.heroKicker}>Formación oficial</span>

              <BlurScatterText
                as="h1"
                mode="word"
                className={styles.heroTitle}
                lines={[`${title.replace(/\.$/, '')}.`]}
                accentLastChar
                accentClassName={styles.accentDot}
                duration={0.92}
                spread={0.55}
              />

              <FadeUp delay={0.12}>
                <p className={styles.heroLead}>{lead}</p>
              </FadeUp>

              <FadeUp delay={0.18}>
                <div className={styles.specGrid}>
                  <div className={styles.specCell}>
                    <span className={styles.specValue}>
                      {pad2(modules.length)}
                    </span>
                    <span className={styles.specLabel}>Módulos</span>
                  </div>
                  <div className={styles.specCell}>
                    <span className={styles.specValue}>100%</span>
                    <span className={styles.specLabel}>A tu ritmo</span>
                  </div>
                  <div className={styles.specCell}>
                    <span className={styles.specValue}>Notion</span>
                    <span className={styles.specLabel}>Plantillas</span>
                  </div>
                  <div className={styles.specCell}>
                    <span className={styles.specValue}>Vitalicio</span>
                    <span className={styles.specLabel}>Acceso aula</span>
                  </div>
                </div>
              </FadeUp>

              <FadeUp delay={0.24}>
                <div className={styles.heroActions}>
                  <KineticButton
                    href={isSoldOut ? whatsappCourseHref : registerHref}
                    external={isSoldOut}
                    label={isSoldOut ? 'Entrar a lista de espera' : 'Inscribirme ahora'}
                    variant="lightFuchsia"
                  />
                  <a href="#temario" className={styles.anchorLink}>
                    <span>Explorar temario</span>
                    <ArrowDownRight size={15} strokeWidth={2} />
                  </a>
                </div>
              </FadeUp>
            </div>

            <div className={styles.heroRight}>
              <div className={styles.frameShell}>
                <span className={styles.cornerTL} aria-hidden="true" />
                <span className={styles.cornerBR} aria-hidden="true" />
                <div className={styles.clothBox}>
                  <ClothImage
                    src={coverImage}
                    alt={title}
                    angleMode="interactive"
                    baseAmplitude={0.02}
                    frequency={4.6}
                    borderRadius={6}
                  />
                </div>
                <div className={styles.clothCaption}>
                  <span>ZAGA · Sistema de contenido + IA</span>
                  <strong>Mueve el cursor</strong>
                </div>
              </div>

              <div className={styles.heroPriceStrip}>
                <div className={styles.priceMeta}>
                  <div className={styles.priceTagRow}>
                    <span>
                      {isLaunchActive
                        ? 'Preventa · Pago único'
                        : 'Acceso completo · Pago único'}
                    </span>
                    {savingsPct > 0 && (
                      <span className={styles.discountTag}>-{savingsPct}%</span>
                    )}
                  </div>
                  <div className={styles.priceNumbers}>
                    <AnimatedPrice value={price} className={styles.priceMain} />
                    {comparePrice > price && (
                      <span className={styles.priceOldWrap}>
                        ${comparePrice}
                        <motion.span
                          className={styles.priceStrike}
                          initial={{ scaleX: 0 }}
                          animate={{ scaleX: 1 }}
                          transition={{
                            duration: 0.65,
                            delay: 0.5,
                            ease: EASE_ZAGA,
                          }}
                        />
                      </span>
                    )}
                  </div>
                </div>

                {isLaunchActive && launchDate && (
                  <CourseLandingCountdown launchDate={launchDate} />
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ==================== 2. ENFOQUE DEL SISTEMA (CLARO) ==================== */}
      <section
        className={styles.lightSection}
        data-nav-theme="light"
        aria-label="Qué vas a dominar en el curso"
      >
        <div className={styles.container}>
          <div className={styles.splitGrid}>
            <div className={styles.stickyLeft}>
              <span className={styles.sectionKicker}>01 · El enfoque</span>
              <BlurScatterText
                as="h2"
                mode="word"
                className={styles.sectionTitle}
                lines={['Menos improvisación,', 'más sistema.']}
                accentLastChar
                accentClassName={styles.accentDot}
                duration={0.9}
                spread={0.55}
              />
              <div className={styles.curveWrap}>
                <AnimatedCurve width={165} delay={0.2} />
              </div>
              <p className={styles.sectionLead}>
                Este programa no trata de coleccionar cien herramientas de moda,
                sino de instalar un flujo limpio que puedas ejecutar cada semana
                sin sacrificar la estética ni la voz de tu marca.
              </p>
            </div>

            <div
              className={styles.outcomesList}
              onMouseLeave={() => setHoveredOutcome(null)}
            >
              {OUTCOMES.map((item, idx) => {
                const isActive = hoveredOutcome === idx;
                return (
                  <article
                    key={item.num}
                    className={styles.outcomeItem}
                    onMouseEnter={() => handleOutcomeEnter(idx)}
                  >
                    <motion.span
                      className={styles.outcomeSweep}
                      initial={false}
                      animate={{ scaleX: isActive ? 1 : 0 }}
                      transition={{ duration: 0.42, ease: EASE_ZAGA }}
                      aria-hidden="true"
                    />
                    <span className={styles.outcomeNum}>{item.num}</span>
                    <div className={styles.outcomeBody}>
                      <h3>
                        <SplitBlurTypeText
                          text={item.title}
                          triggerCount={outcomeTriggers[idx] ?? 0}
                        />
                      </h3>
                      <p>{item.desc}</p>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* ==================== 3. TEMARIO INTERACTIVO ==================== */}
      <section
        id="temario"
        className={`${styles.lightSection} ${styles.lightSectionDivider}`}
        data-nav-theme="light"
        aria-label="Temario completo del curso"
      >
        <div className={styles.container}>
          <div className={styles.topDivider} aria-hidden="true">
            <span className={styles.dividerLine} />
            <span className={styles.dividerPlus}>+</span>
          </div>

          <div className={styles.curriculumHeader}>
            <div>
              <span className={styles.sectionKicker}>02 · Programa</span>
              <BlurScatterText
                as="h2"
                mode="word"
                className={styles.sectionTitle}
                lines={['Temario completo.']}
                accentLastChar
                accentClassName={styles.accentDot}
                duration={0.9}
                spread={0.55}
              />
            </div>
            <span className={styles.curriculumStats}>
              {pad2(modules.length)} Módulos · Haz clic en cada uno para ver el
              detalle
            </span>
          </div>

          <div
            className={styles.moduleList}
            onMouseLeave={() => setHoveredModule(null)}
          >
            {modules.map((mod, idx) => {
              const num = pad2(idx + 1);
              const isHovered = hoveredModule === idx;
              const isOpen = openModuleIdx === idx;
              const fallbackDetail =
                MODULE_DETAILS[idx] ??
                MODULE_DETAILS[MODULE_DETAILS.length - 1];
              const modDescription =
                mod.description?.trim() ||
                (mod.lessonTitles && mod.lessonTitles.length > 0
                  ? 'Lecciones prácticas grabadas en video con recursos descargables.'
                  : fallbackDetail.desc);
              const modTopics =
                mod.lessonTitles && mod.lessonTitles.length > 0
                  ? mod.lessonTitles
                  : fallbackDetail.topics;
              const panelId = `course-module-panel-${mod.id}`;

              return (
                <div
                  key={mod.id}
                  className={styles.moduleRow}
                  onMouseEnter={() => handleModuleEnter(idx)}
                >
                  <motion.span
                    className={styles.moduleSweep}
                    initial={false}
                    animate={{ scaleX: isHovered || isOpen ? 1 : 0 }}
                    transition={{ duration: 0.42, ease: EASE_ZAGA }}
                    aria-hidden="true"
                  />

                  <button
                    type="button"
                    className={styles.moduleTrigger}
                    aria-expanded={isOpen}
                    aria-controls={panelId}
                    onClick={() => setOpenModuleIdx(isOpen ? null : idx)}
                  >
                    <span className={styles.moduleNumWrap} aria-hidden="true">
                      <span
                        className={`${styles.moduleNumTrack} ${
                          isHovered || isOpen ? styles.active : ''
                        }`}
                      >
                        <span className={styles.moduleNumBase}>{num}</span>
                        <span className={styles.moduleNumActive}>{num}</span>
                      </span>
                    </span>

                    <span className={styles.moduleTitle}>
                      <SplitBlurTypeText
                        text={mod.title}
                        triggerCount={moduleTriggers[idx] ?? 0}
                      />
                    </span>

                    <span
                      className={`${styles.moduleToggleIcon} ${
                        isOpen ? styles.open : ''
                      }`}
                      aria-hidden="true"
                    >
                      <Plus size={16} strokeWidth={2} />
                    </span>
                  </button>

                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <motion.div
                        id={panelId}
                        className={styles.moduleContentWrap}
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.38, ease: EASE_ZAGA }}
                      >
                        <div className={styles.moduleContent}>
                          <p className={styles.moduleDesc}>{modDescription}</p>
                          <ul className={styles.moduleTopics}>
                            {modTopics.map((topic) => (
                              <li key={topic}>{topic}</li>
                            ))}
                          </ul>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ==================== 4. INVERSIÓN Y ACCESO (OSCURO) ==================== */}
      <section
        className={styles.pricingSection}
        data-nav-theme="dark"
        aria-label="Inscripción e inversión del curso"
      >
        <div className={styles.container}>
          <div className={styles.pricingGrid}>
            <div>
              <span className={styles.pricingKicker}>
                03 · Todo lo que incluye
              </span>
              <BlurScatterText
                as="h2"
                mode="word"
                className={styles.pricingTitle}
                lines={['Un solo pago.', 'Acceso permanente.']}
                accentLastChar
                accentClassName={styles.accentDot}
                duration={0.92}
                spread={0.55}
              />

              <ul className={styles.includeList}>
                {dynamicIncludedItems.map((item) => (
                  <li key={item}>
                    <Check size={16} strokeWidth={2.2} aria-hidden="true" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div ref={ledgerRef} className={styles.pricingLedger}>
              <span className={styles.cornerTL} aria-hidden="true" />
              <span className={styles.cornerBR} aria-hidden="true" />

              <div className={styles.ledgerHeader}>
                <span>
                  {isLaunchActive ? 'Precio de preventa' : 'Inversión única'}
                </span>
                {savingsPct > 0 && (
                  <span className={styles.discountTag}>
                    Ahorras {savingsPct}%
                  </span>
                )}
              </div>

              <div className={styles.priceNumbers}>
                <AnimatedPrice
                  value={price}
                  className={styles.ledgerPriceBig}
                />
                {comparePrice > price && (
                  <span className={styles.priceOldWrap}>
                    ${comparePrice}
                    <motion.span
                      className={styles.priceStrike}
                      initial={{ scaleX: 0 }}
                      animate={ledgerInView ? { scaleX: 1 } : { scaleX: 0 }}
                      transition={{
                        duration: 0.65,
                        delay: 0.35,
                        ease: EASE_ZAGA,
                      }}
                    />
                  </span>
                )}
              </div>

              {isLaunchActive && launchDate && (
                <CourseLandingCountdown launchDate={launchDate} />
              )}

              <p className={styles.ledgerNote}>
                Sin mensualidades ni cargos ocultos. Al completar tu registro y
                validar tu pago recibes acceso inmediato al Aula Virtual de
                ZAGA.
              </p>

              <div className={styles.ledgerActions}>
                <KineticButton
                  href={isSoldOut ? whatsappCourseHref : registerHref}
                  external={isSoldOut}
                  label={isSoldOut ? 'Entrar a lista de espera' : 'Inscribirme ahora'}
                  variant="lightFuchsia"
                />
                <KineticButton
                  href={whatsappCourseHref}
                  external
                  label="Consultar por WhatsApp"
                  variant="light"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ==================== 5. PREGUNTAS FRECUENTES + TELÓN ==================== */}
      <section
        className={styles.faqSection}
        data-nav-theme="light"
        aria-label="Preguntas frecuentes del curso"
      >
        <div className={styles.container}>
          <div className={styles.splitGrid}>
            <div className={styles.stickyLeft}>
              <span className={styles.sectionKicker}>04 · Dudas clave</span>
              <BlurScatterText
                as="h2"
                mode="word"
                className={styles.sectionTitle}
                lines={['Preguntas', 'frecuentes.']}
                accentLastChar
                accentClassName={styles.accentDot}
                duration={0.9}
                spread={0.55}
              />
              <div className={styles.curveWrap}>
                <AnimatedCurve width={150} delay={0.2} />
              </div>
              <p className={styles.sectionLead}>
                ¿Tienes alguna duda puntual sobre pagos o sobre si el temario
                encaja con tu proyecto? Escríbenos directo.
              </p>
            </div>

            <div className={styles.faqList}>
              {FAQS.map((item, idx) => {
                const isOpen = openFaqIdx === idx;
                return (
                  <div key={item.q} className={styles.faqRow}>
                    <button
                      type="button"
                      className={styles.faqTrigger}
                      aria-expanded={isOpen}
                      onClick={() => setOpenFaqIdx(isOpen ? null : idx)}
                    >
                      <span>{item.q}</span>
                      <span
                        className={`${styles.moduleToggleIcon} ${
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
                          className={styles.moduleContentWrap}
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: 'auto', opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          transition={{ duration: 0.34, ease: EASE_ZAGA }}
                        >
                          <p className={styles.faqAnswer}>{item.a}</p>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        <div className={styles.bottomHem} aria-hidden="true" />
      </section>
    </div>
  );
}