'use client';

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  AnimatePresence,
  motion,
  motionValue,
  type MotionValue,
  useInView,
  useTransform,
} from 'framer-motion';
import { ArrowDown, X } from 'lucide-react';
import {
  BlurScatterText,
  EASE_ZAGA,
} from '@/components/motion/MotionPrimitives';
import { ClothImage } from '@/components/ui/ChothImage';
import { KineticButton } from '@/components/ui/KineticButton';
import {
  HERO_FLOAT_CARDS,
  HERO_LOGO_IMAGE,
  PORTFOLIO_PROJECTS,
  type HeroFloatCard,
  type PortfolioProject,
} from '@/data/portfolio';
import styles from './PortfolioPageClient.module.scss';

interface Point {
  x: number;
  y: number;
}

interface ThreadSegment {
  paths: [string, string, string];
  startScroll: number;
  endScroll: number;
}

interface MeasuredLayout {
  width: number;
  height: number;
  maxHeroScroll: number;
  segments: ThreadSegment[];
}

/* Destello óptico profesional y discreto al conectar cada nodo */
function OpticalPulse() {
  return (
    <div className={styles.pulseWrap} aria-hidden="true">
      <motion.span
        className={styles.pulseBloom}
        initial={{ scale: 0.25, opacity: 0 }}
        animate={{ scale: [0.25, 1.15, 1.65], opacity: [0, 0.95, 0] }}
        transition={{ duration: 0.56, ease: EASE_ZAGA }}
      />
      <motion.span
        className={styles.pulseRingOuter}
        initial={{ scale: 0.35, opacity: 0 }}
        animate={{ scale: [0.35, 1.7, 2.35], opacity: [0, 0.72, 0] }}
        transition={{ duration: 0.62, ease: EASE_ZAGA }}
      />
      <motion.span
        className={styles.pulseRingInner}
        initial={{ scale: 0.4, opacity: 0 }}
        animate={{ scale: [0.4, 1.3, 1.75], opacity: [0, 0.85, 0] }}
        transition={{ duration: 0.48, ease: EASE_ZAGA }}
      />
      <motion.span
        className={styles.pulseFlareH}
        initial={{ scaleX: 0.15, opacity: 0 }}
        animate={{ scaleX: [0.15, 1.15, 0.6], opacity: [0, 0.95, 0] }}
        transition={{ duration: 0.45, ease: EASE_ZAGA }}
      />
      <motion.span
        className={styles.pulseFlareV}
        initial={{ scaleY: 0.15, opacity: 0 }}
        animate={{ scaleY: [0.15, 1.1, 0.5], opacity: [0, 0.85, 0] }}
        transition={{ duration: 0.45, ease: EASE_ZAGA }}
      />
    </div>
  );
}

/* Hilos por segmento: invisibles hasta empezar su tramo y trazados en GPU */
function ThreadSegmentGroup({
  paths,
  progress,
}: {
  paths: [string, string, string];
  progress: MotionValue<number>;
}) {
  const opacity = useTransform(progress, [0, 0.015], [0, 1]);

  return (
    <motion.g style={{ opacity }}>
      <motion.path
        d={paths[0]}
        stroke="rgba(0, 210, 243, 0.52)"
        strokeWidth="1.15"
        style={{ pathLength: progress }}
      />
      <motion.path
        d={paths[1]}
        stroke="rgba(255, 255, 255, 0.48)"
        strokeWidth="1.15"
        style={{ pathLength: progress }}
      />
      <motion.path
        d={paths[2]}
        stroke="rgba(240, 50, 90, 0.48)"
        strokeWidth="1.15"
        style={{ pathLength: progress }}
      />
    </motion.g>
  );
}

/* Tarjeta flotante: cruza en todas direcciones ~8s, desaparece por completo y reaparece */
function FloatingHeroCard({
  card,
  heroProgress,
}: {
  card: HeroFloatCard;
  heroProgress: MotionValue<number>;
}) {
  const [routeIdx, setRouteIdx] = useState(0);
  const route = card.routes[routeIdx] ?? card.routes[0];

  const [start, end] = card.absorbWindow;
  const pullScale = useTransform(heroProgress, [start, end], [1, 0.02]);
  const pullOpacity = useTransform(
    heroProgress,
    [start, end - 0.05, end],
    [1, 0.9, 0]
  );

  return (
    <motion.div
      className={styles.floatPullLayer}
      style={{ scale: pullScale, opacity: pullOpacity }}
    >
      <motion.div
        key={`${card.id}-${routeIdx}`}
        className={styles.floatCardShell}
        style={{ width: card.width }}
        initial={{
          x: route.fromX,
          y: route.fromY,
          opacity: 0,
          scale: 0.86,
        }}
        animate={{
          x: route.toX,
          y: route.toY,
          opacity: [0, 0.92, 0.92, 0],
          scale: [0.86, 1, 1, 0.88],
        }}
        transition={{
          duration: card.duration,
          delay: routeIdx === 0 ? card.initialDelay : 0.2,
          times: [0, 0.14, 0.84, 1],
          ease: 'linear',
        }}
        onAnimationComplete={() => {
          setRouteIdx((prev) => (prev + 1) % card.routes.length);
        }}
      >
        <div
          className={styles.floatCardInner}
          style={{ aspectRatio: card.aspect }}
        >
          <img
            src={card.image}
            alt={card.alt}
            loading={card.initialDelay === 0 ? 'eager' : 'lazy'}
            decoding="async"
          />
        </div>
      </motion.div>
    </motion.div>
  );
}

/* Tarjeta de proyecto: aparece con movimiento limpio hacia arriba sin cambio de opacidad */
function ConnectedProjectCard({
  project,
  isConnected,
  sparkKey,
  dotRef,
  mediaRef,
  onExplore,
}: {
  project: PortfolioProject;
  isConnected: boolean;
  sparkKey: number;
  dotRef: (el: HTMLDivElement | null) => void;
  mediaRef: (el: HTMLDivElement | null) => void;
  onExplore: (project: PortfolioProject) => void;
}) {
  const rowRef = useRef<HTMLDivElement | null>(null);
  const isNearCenter = useInView(rowRef, { margin: '10% 0px 10% 0px' });
  const showCloth = isConnected && isNearCenter;

  const alignClass =
    project.align === 'left'
      ? styles.alignLeft
      : project.align === 'right'
        ? styles.alignRight
        : styles.alignCenter;

  return (
    <div ref={rowRef} className={`${styles.projectRow} ${alignClass}`}>
      <article className={styles.projectCard}>
        <div ref={mediaRef} className={styles.mediaStage}>
          <div ref={dotRef} className={styles.anchorPoint}>
            <span
              className={`${styles.anchorDot} ${
                isConnected ? styles.connected : ''
              }`}
            />
            {sparkKey > 0 && <OpticalPulse key={sparkKey} />}
          </div>

          <div className={styles.projectMask}>
            <motion.div
              className={styles.projectReveal}
              initial={false}
              animate={{ y: isConnected ? '0%' : '108%' }}
              transition={{ duration: 0.88, ease: EASE_ZAGA }}
            >
              <div
                className={styles.mediaFrame}
                role="button"
                tabIndex={0}
                aria-label={`Explorar caso ${project.title}`}
                onClick={() => onExplore(project)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onExplore(project);
                  }
                }}
              >
                <img
                  src={project.image}
                  alt={project.title}
                  className={styles.staticImg}
                  loading="lazy"
                />

                <AnimatePresence>
                  {showCloth && (
                    <motion.div
                      key="cloth"
                      className={styles.clothOverlay}
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.55 }}
                    >
                      <ClothImage
                        src={project.image}
                        alt={project.title}
                        angleMode={project.angleMode}
                        baseAmplitude={0.04}
                        frequency={5.2}
                        borderRadius={9}
                      />
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              <div className={styles.projectMetaBar}>
                <div className={styles.projectText}>
                  <h2>{project.title}</h2>
                  <p>{project.summary}</p>
                </div>

                <div
                  className={styles.projectActionWrap}
                  onClickCapture={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    onExplore(project);
                  }}
                >
                  <KineticButton
                    href={`#caso-${project.slug}`}
                    label="Explorar caso"
                    variant="light"
                  />
                </div>
              </div>
            </motion.div>
          </div>
        </div>
      </article>
    </div>
  );
}

/* Genera 3 curvas Bézier continuas entre cada salida y el siguiente nodo superior */
function buildSegmentPaths(
  start: Point,
  end: Point,
  viewportWidth: number,
  segIndex: number
): [string, string, string] {
  const scale = Math.min(1, viewportWidth / 1280);
  const dy = Math.max(80, end.y - start.y);
  const dx = end.x - start.x;

  const spreads =
    segIndex === 0
      ? [-78 * scale, 0, 78 * scale]
      : [-105 * scale, 0, 105 * scale];

  return spreads.map((spread, strandIdx) => {
    const isSideExit = segIndex > 0 && Math.abs(dx) > 120;
    const cp1x = isSideExit
      ? start.x + dx * 0.42 + spread * 0.55
      : start.x + dx * 0.18 + spread;
    const cp1y = isSideExit
      ? start.y + dy * 0.14 + (strandIdx - 1) * 28 * scale
      : start.y + dy * 0.42;

    const cp2x = end.x - dx * 0.08 + spread * 0.58;
    const cp2y = end.y - dy * 0.36 + (strandIdx - 1) * 16 * scale;

    return `M ${start.x.toFixed(1)} ${start.y.toFixed(1)} C ${cp1x.toFixed(1)} ${cp1y.toFixed(1)}, ${cp2x.toFixed(1)} ${cp2y.toFixed(1)}, ${end.x.toFixed(1)} ${end.y.toFixed(1)}`;
  }) as [string, string, string];
}

export function PortfolioPageClient({ whatsapp }: { whatsapp: string }) {
  const pageWrapRef = useRef<HTMLDivElement | null>(null);
  const heroTrackRef = useRef<HTMLElement | null>(null);
  const heroStickyRef = useRef<HTMLDivElement | null>(null);
  const logoAnchorRef = useRef<HTMLDivElement | null>(null);

  const totalNodes = PORTFOLIO_PROJECTS.length + 1;
  const dotElsRef = useRef<Array<HTMLDivElement | null>>([]);
  const mediaElsRef = useRef<Array<HTMLDivElement | null>>([]);

  const [layout, setLayout] = useState<MeasuredLayout | null>(null);
  const layoutRef = useRef<MeasuredLayout | null>(null);

  const [connectedNodes, setConnectedNodes] = useState<boolean[]>(() =>
    Array.from({ length: totalNodes }, () => false)
  );
  const [sparkKeys, setSparkKeys] = useState<number[]>(() =>
    Array.from({ length: totalNodes }, () => 0)
  );
  const prevConnectedRef = useRef<boolean[]>(
    Array.from({ length: totalNodes }, () => false)
  );
  const [activeModal, setActiveModal] = useState<PortfolioProject | null>(null);

  const heroProgress = useMemo(() => motionValue(0), []);
  const segmentProgressList = useMemo(
    () => Array.from({ length: totalNodes }, () => motionValue(0)),
    [totalNodes]
  );

  const logoChargedOpacity = useTransform(heroProgress, [0.42, 0.8], [0, 1]);
  const logoAuraOpacity = useTransform(heroProgress, [0.45, 0.85], [0.05, 0.9]);
  const logoScale = useTransform(heroProgress, [0, 0.72, 1], [0.94, 1.07, 1.02]);
  const scrollHintOpacity = useTransform(heroProgress, [0, 0.14], [1, 0]);

  const syncScrollState = useCallback(() => {
    const m = layoutRef.current;
    if (!m) return;

    const sy = window.scrollY;
    const hp = m.maxHeroScroll > 0 ? Math.min(1, Math.max(0, sy / m.maxHeroScroll)) : 1;
    heroProgress.set(hp);

    let changed = false;
    const nextConnected = [...prevConnectedRef.current];
    const newlyTriggered: number[] = [];

    for (let i = 0; i < m.segments.length; i += 1) {
      const seg = m.segments[i];
      const span = Math.max(1, seg.endScroll - seg.startScroll);
      const p = Math.min(1, Math.max(0, (sy - seg.startScroll) / span));
      segmentProgressList[i]?.set(p);

      const shouldConnect = p >= 0.985;
      if (shouldConnect !== nextConnected[i]) {
        changed = true;
        if (shouldConnect) newlyTriggered.push(i);
        nextConnected[i] = shouldConnect;
      }
    }

    if (changed) {
      prevConnectedRef.current = nextConnected;
      setConnectedNodes(nextConnected);
      if (newlyTriggered.length > 0) {
        setSparkKeys((prev) =>
          prev.map((k, idx) => (newlyTriggered.includes(idx) ? k + 1 : k))
        );
      }
    }
  }, [heroProgress, segmentProgressList]);

  const measureLayout = useCallback(() => {
    const pageEl = pageWrapRef.current;
    const heroTrackEl = heroTrackRef.current;
    const heroStickyEl = heroStickyRef.current;
    const logoEl = logoAnchorRef.current;
    if (!pageEl || !heroTrackEl || !heroStickyEl || !logoEl) return;

    const pageRect = pageEl.getBoundingClientRect();
    const heroTrackRect = heroTrackEl.getBoundingClientRect();
    const heroStickyRect = heroStickyEl.getBoundingClientRect();
    const logoRect = logoEl.getBoundingClientRect();

    const vh = window.innerHeight;
    const vw = window.innerWidth;
    const isMobile = vw < 768;

    const pageTopDoc = pageRect.top + window.scrollY;
    const heroTrackTopInPage = heroTrackRect.top - pageRect.top;
    const maxHeroScroll = Math.max(
      1,
      pageTopDoc + heroTrackTopInPage + heroTrackRect.height - vh
    );
    const logoBottomInSticky = logoRect.bottom - heroStickyRect.top;

    const logoExitPoint: Point = {
      x: logoRect.left - pageRect.left + logoRect.width / 2,
      y: heroTrackTopInPage + (heroTrackRect.height - vh) + logoBottomInSticky - 8,
    };

    const dotPoints: Point[] = [];
    const exitPoints: Point[] = [];

    for (let i = 0; i < totalNodes; i += 1) {
      const dotEl = dotElsRef.current[i];
      if (!dotEl) return;
      const dr = dotEl.getBoundingClientRect();
      dotPoints.push({
        x: dr.left - pageRect.left + dr.width / 2,
        y: dr.top - pageRect.top + dr.height / 2,
      });

      if (i < PORTFOLIO_PROJECTS.length) {
        const mediaEl = mediaElsRef.current[i];
        const mr = mediaEl?.getBoundingClientRect();
        const align = PORTFOLIO_PROJECTS[i].align;
        if (mr) {
          if (isMobile || align === 'center') {
            exitPoints.push({
              x: mr.left - pageRect.left + mr.width / 2,
              y: mr.bottom - pageRect.top - 4,
            });
          } else if (align === 'left') {
            exitPoints.push({
              x: mr.right - pageRect.left - 4,
              y: mr.top - pageRect.top + mr.height * 0.42,
            });
          } else {
            exitPoints.push({
              x: mr.left - pageRect.left + 4,
              y: mr.top - pageRect.top + mr.height * 0.42,
            });
          }
        }
      }
    }

    const connectScrolls = dotPoints.map((pt) =>
      Math.max(maxHeroScroll + 120, pageTopDoc + pt.y - vh * 0.5)
    );

    const segments: ThreadSegment[] = [];
    for (let i = 0; i < totalNodes; i += 1) {
      const startPt = i === 0 ? logoExitPoint : exitPoints[i - 1];
      const endPt = dotPoints[i];
      const startScroll = i === 0 ? maxHeroScroll : connectScrolls[i - 1];
      const endScroll = Math.max(startScroll + 120, connectScrolls[i]);

      segments.push({
        paths: buildSegmentPaths(startPt, endPt, vw, i),
        startScroll,
        endScroll,
      });
    }

    const nextLayout: MeasuredLayout = {
      width: pageRect.width,
      height: pageRect.height,
      maxHeroScroll,
      segments,
    };

    layoutRef.current = nextLayout;
    setLayout(nextLayout);
    syncScrollState();
  }, [syncScrollState, totalNodes]);

  useEffect(() => {
    const pageEl = pageWrapRef.current;
    if (!pageEl) return;

    const rafId = window.requestAnimationFrame(measureLayout);
    const observer = new ResizeObserver(() => measureLayout());
    observer.observe(pageEl);
    window.addEventListener('resize', measureLayout);
    window.addEventListener('scroll', syncScrollState, { passive: true });

    return () => {
      window.cancelAnimationFrame(rafId);
      observer.disconnect();
      window.removeEventListener('resize', measureLayout);
      window.removeEventListener('scroll', syncScrollState);
    };
  }, [measureLayout, syncScrollState]);

  useEffect(() => {
    if (!activeModal) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setActiveModal(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeModal]);

  function handleHeroScrollDown() {
    const firstEnd = layoutRef.current?.segments[0]?.endScroll;
    const targetY =
      typeof firstEnd === 'number' ? firstEnd + 10 : window.innerHeight * 1.45;
    window.scrollTo({ top: targetY, behavior: 'smooth' });
  }

  const ctaIndex = PORTFOLIO_PROJECTS.length;
  const ctaConnected = connectedNodes[ctaIndex] ?? false;
  const ctaSparkKey = sparkKeys[ctaIndex] ?? 0;

  return (
    <div ref={pageWrapRef} className={styles.pageWrap} data-nav-theme="dark">
      {/* ==================== SVG UNIFICADO DE 3 HILOS ==================== */}
      {layout && (
        <svg
          className={styles.unifiedThreadsSvg}
          viewBox={`0 0 ${layout.width} ${layout.height}`}
          preserveAspectRatio="none"
          fill="none"
          aria-hidden="true"
        >
          {layout.segments.map((seg, segIdx) => {
            const prog = segmentProgressList[segIdx];
            if (!prog) return null;
            return (
              <ThreadSegmentGroup
                key={`seg-${segIdx}`}
                paths={seg.paths}
                progress={prog}
              />
            );
          })}
        </svg>
      )}

      {/* ==================== 1. HERO CON 20 IMÁGENES EN RECORRIDO RANDOM ==================== */}
      <section
        ref={heroTrackRef}
        className={styles.heroTrack}
        data-nav-theme="dark"
        aria-label="Portafolio ZAGA Estudio Creativo"
      >
        <div ref={heroStickyRef} className={styles.heroSticky}>
          <div className={styles.floatOrigin} aria-hidden="true">
            {HERO_FLOAT_CARDS.map((card) => (
              <FloatingHeroCard
                key={card.id}
                card={card}
                heroProgress={heroProgress}
              />
            ))}
          </div>

          <div className={styles.heroCenter}>
            <div ref={logoAnchorRef} className={styles.logoAnchor}>
              <motion.div
                className={styles.logoStage}
                style={{ scale: logoScale }}
              >
                <motion.div
                  className={styles.logoAura}
                  style={{ opacity: logoAuraOpacity }}
                  aria-hidden="true"
                />
                <img
                  src={HERO_LOGO_IMAGE}
                  alt="ZAGA Estudio Creativo"
                  className={styles.logoImgBase}
                />
                <motion.img
                  src={HERO_LOGO_IMAGE}
                  alt=""
                  aria-hidden="true"
                  className={styles.logoImgCharged}
                  style={{ opacity: logoChargedOpacity }}
                />
              </motion.div>
            </div>

            <BlurScatterText
              as="h1"
              mode="char"
              className={styles.heroTitle}
              lines={['Nuestro trabajo.']}
              accentLastChar
              accentClassName={styles.accentDot}
              duration={0.92}
              spread={0.48}
            />

            <p className={styles.heroLead}>
              Una selección curada de dirección visual, contenido editorial,
              pauta publicitaria y sistemas con IA.
            </p>
          </div>

          <motion.button
            type="button"
            className={styles.scrollHintBtn}
            style={{ opacity: scrollHintOpacity }}
            onClick={handleHeroScrollDown}
            aria-label="Explorar proyectos"
          >
            <ArrowDown size={15} strokeWidth={2} />
          </motion.button>
        </div>
      </section>

      {/* ==================== 2. RECORRIDO DE PROYECTOS ==================== */}
      <section
        className={styles.journeySection}
        data-nav-theme="dark"
        aria-label="Casos destacados de ZAGA"
      >
        <div className={styles.projectsStack}>
          {PORTFOLIO_PROJECTS.map((project, idx) => (
            <ConnectedProjectCard
              key={project.slug}
              project={project}
              isConnected={connectedNodes[idx] ?? false}
              sparkKey={sparkKeys[idx] ?? 0}
              dotRef={(el) => {
                dotElsRef.current[idx] = el;
              }}
              mediaRef={(el) => {
                mediaElsRef.current[idx] = el;
              }}
              onExplore={setActiveModal}
            />
          ))}
        </div>

        {/* ==================== 3. CTA FINAL CONECTADO ==================== */}
        <div className={styles.ctaBlock}>
          <div className={styles.ctaAnchorWrap}>
            <div
              ref={(el) => {
                dotElsRef.current[ctaIndex] = el;
              }}
              className={styles.anchorPoint}
            >
              <span
                className={`${styles.anchorDot} ${
                  ctaConnected ? styles.connected : ''
                }`}
              />
              {ctaSparkKey > 0 && <OpticalPulse key={ctaSparkKey} />}
            </div>

            <div className={styles.ctaMask}>
              <motion.div
                initial={false}
                animate={{ y: ctaConnected ? '0%' : '108%' }}
                transition={{ duration: 0.85, ease: EASE_ZAGA }}
              >
                <div className={styles.ctaActionWrap}>
                  <KineticButton
                    href="/contacto"
                    label="Hablemos de tu marca"
                    variant="lightFuchsia"
                  />
                </div>

                <p className={styles.ctaStatement}>
                  Hemos impulsado marcas con dirección visual, pauta estratégica
                  y sistemas con IA. Si quieres ver casos afines a tu sector,
                  conversemos.
                </p>
              </motion.div>
            </div>
          </div>

          <div className={styles.ctaDivider} aria-hidden="true">
            <span />
            <span>+</span>
            <span />
          </div>
        </div>

        <div className={styles.bottomHem} aria-hidden="true" />
      </section>

      {/* ==================== MODAL DE DETALLE DEL CASO ==================== */}
      <AnimatePresence>
        {activeModal && (
          <motion.div
            className={styles.modalBackdrop}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            onClick={() => setActiveModal(null)}
            role="dialog"
            aria-modal="true"
            aria-label={activeModal.title}
          >
            <motion.div
              className={styles.modalCard}
              initial={{ opacity: 0, y: 22, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 14, scale: 0.98 }}
              transition={{ duration: 0.35, ease: EASE_ZAGA }}
              onClick={(e) => e.stopPropagation()}
            >
              <div className={styles.modalTop}>
                <span className={styles.modalKicker}>
                  {activeModal.num} · {activeModal.category} · {activeModal.year}
                </span>
                <button
                  type="button"
                  className={styles.modalClose}
                  aria-label="Cerrar caso"
                  onClick={() => setActiveModal(null)}
                >
                  <X size={16} strokeWidth={2} />
                </button>
              </div>

              <div className={styles.modalImgWrap}>
                <img src={activeModal.image} alt={activeModal.title} />
              </div>

              <div className={styles.modalGrid}>
                <div>
                  <h3 className={styles.modalTitle}>{activeModal.title}</h3>
                  <p className={styles.modalSummary}>{activeModal.summary}</p>
                  <div className={styles.modalImpact}>{activeModal.impact}</div>
                </div>

                <div>
                  <h4 className={styles.modalListTitle}>Entregables</h4>
                  <ul className={styles.modalList}>
                    {activeModal.deliverables.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className={styles.modalActions}>
                <KineticButton
                  href={`/contacto?servicio=${activeModal.serviceSlug}`}
                  label="Quiero algo así para mi marca"
                  variant="lightFuchsia"
                />
                <KineticButton
                  href={`https://wa.me/${whatsapp}?text=${encodeURIComponent(
                    `Hola ZAGA, vi el caso "${activeModal.title}" en su portafolio y quiero conversar sobre un proyecto similar.`
                  )}`}
                  external
                  label="WhatsApp directo"
                  variant="light"
                />
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}