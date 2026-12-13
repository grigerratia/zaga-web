'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AnimatePresence,
  motion,
  useMotionValue,
  useMotionValueEvent,
  useScroll,
  useSpring,
  useTransform,
} from 'framer-motion';
import { ArrowDown } from 'lucide-react';
import {
  AnimatedCurve,
  BlurScatterText,
  EASE_ZAGA,
} from '@/components/motion/MotionPrimitives';
import { KineticButton } from '@/components/ui/KineticButton';
import styles from './KineticHero.module.scss';

const ROTATING_WORDS = ['dirección', 'criterio', 'impacto'];

const SHOWCASE_SCENES = [
  {
    id: '01',
    label: '01 · Dirección visual',
    headline: 'Identidad editorial que detiene el scroll.',
    src: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=1400&q=80',
  },
  {
    id: '02',
    label: '02 · Sistemas + IA',
    headline: 'Contenido estratégico ordenado en Notion.',
    src: 'https://images.unsplash.com/photo-1558655146-9f40138edfeb?auto=format&fit=crop&w=1400&q=80',
  },
  {
    id: '03',
    label: '03 · ZAGA In House',
    headline: 'Estándar de estudio dentro de tu equipo.',
    src: 'https://images.unsplash.com/photo-1600508774634-4e11d34730e2?auto=format&fit=crop&w=1400&q=80',
  },
];

interface InsetsPct {
  top: number;
  right: number;
  bottom: number;
  left: number;
}

function clamp01(v: number): number {
  return Math.min(Math.max(v, 0), 1);
}

export function KineticHero() {
  const [wordIndex, setWordIndex] = useState(0);
  const [sceneIndex, setSceneIndex] = useState(0);
  const [isLightExit, setIsLightExit] = useState(false);
  const [portalInteractive, setPortalInteractive] = useState(false);

  const trackRef = useRef<HTMLElement | null>(null);
  const stickyRef = useRef<HTMLDivElement | null>(null);
  const slotRef = useRef<HTMLDivElement | null>(null);
  const stickyRectRef = useRef<{ left: number; top: number; width: number; height: number } | null>(null);
  const lastClipFullRef = useRef(false);
  const isHeroVisibleRef = useRef(true);

  const slotInsetsRef = useRef<InsetsPct>({
    top: 17,
    right: 5,
    bottom: 13,
    left: 44,
  });

  const portalClip = useMotionValue('inset(17% 5% 13% 44%)');

  // Foco interactivo en píxeles (movido solo con transform -> 100% GPU)
  const orbX = useMotionValue(920);
  const orbY = useMotionValue(260);
  const smoothOrbX = useSpring(orbX, { stiffness: 120, damping: 26, mass: 0.35 });
  const smoothOrbY = useSpring(orbY, { stiffness: 120, damping: 26, mass: 0.35 });

  // Micro-paralaje ligero de la fotografía con el cursor
  const normX = useMotionValue(0.2);
  const normY = useMotionValue(-0.1);
  const mediaParallaxX = useSpring(useTransform(normX, [-1, 1], [12, -12]), {
    stiffness: 110,
    damping: 26,
  });
  const mediaParallaxY = useSpring(useTransform(normY, [-1, 1], [9, -9]), {
    stiffness: 110,
    damping: 26,
  });

  useEffect(() => {
    const track = trackRef.current;
    let io: IntersectionObserver | null = null;
    if (track) {
      io = new IntersectionObserver(
        (entries) => {
          isHeroVisibleRef.current = entries[0]?.isIntersecting ?? false;
        },
        { threshold: 0.01 }
      );
      io.observe(track);
    }

    const id = window.setInterval(() => {
      if (!isHeroVisibleRef.current || document.hidden) return;
      setWordIndex((prev) => (prev + 1) % ROTATING_WORDS.length);
      setSceneIndex((prev) => (prev + 1) % SHOWCASE_SCENES.length);
    }, 3800);

    return () => {
      window.clearInterval(id);
      io?.disconnect();
    };
  }, []);

  // Sin useSpring encima: Lenis ya entrega el scroll suavizado sin retraso extra
  const { scrollYProgress } = useScroll({
    target: trackRef,
    offset: ['start start', 'end end'],
  });

  const updatePortalClip = useCallback(
    (progress: number) => {
      // Expansión inmediata y ágil (arranca desde 0 y completa al 44% del recorrido)
      const raw = clamp01(progress / 0.34);
      const eased = 1 - Math.pow(1 - raw, 3);
      const inv = 1 - eased;

      if (inv <= 0.001) {
        if (!lastClipFullRef.current) {
          lastClipFullRef.current = true;
          portalClip.set('inset(0% 0% 0% 0%)');
        }
        return;
      }

      lastClipFullRef.current = false;
      const { top, right, bottom, left } = slotInsetsRef.current;
      portalClip.set(
        `inset(${(top * inv).toFixed(2)}% ${(right * inv).toFixed(2)}% ${(bottom * inv).toFixed(2)}% ${(left * inv).toFixed(2)}%)`
      );
    },
    [portalClip]
  );

  useEffect(() => {
    function measureSlot() {
      const sticky = stickyRef.current;
      const slot = slotRef.current;
      if (!sticky || !slot) return;

      const sRect = sticky.getBoundingClientRect();
      const pRect = slot.getBoundingClientRect();
      if (sRect.width <= 0 || sRect.height <= 0) return;

      stickyRectRef.current = {
        left: sRect.left,
        top: sRect.top,
        width: sRect.width,
        height: sRect.height,
      };

      slotInsetsRef.current = {
        top: clamp01((pRect.top - sRect.top) / sRect.height) * 100,
        right: clamp01((sRect.right - pRect.right) / sRect.width) * 100,
        bottom: clamp01((sRect.bottom - pRect.bottom) / sRect.height) * 100,
        left: clamp01((pRect.left - sRect.left) / sRect.width) * 100,
      };

      orbX.set(sRect.width * 0.72);
      orbY.set(sRect.height * 0.36);

      const initialV = scrollYProgress.get();
      updatePortalClip(initialV);
      setIsLightExit(initialV > 0.94);
      setPortalInteractive(initialV > 0.32 && initialV < 0.56);
    }

    const rafId = window.requestAnimationFrame(measureSlot);
    const ro = new ResizeObserver(measureSlot);
    if (stickyRef.current) ro.observe(stickyRef.current);
    if (slotRef.current) ro.observe(slotRef.current);

    return () => {
      window.cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, [scrollYProgress, updatePortalClip, orbX, orbY]);

  useMotionValueEvent(scrollYProgress, 'change', (v) => {
    updatePortalClip(v);

    const light = v > 0.94;
    setIsLightExit((prev) => (prev === light ? prev : light));

    const interactive = v > 0.32 && v < 0.56;
    setPortalInteractive((prev) => (prev === interactive ? prev : interactive));
  });

  function handlePointerMove(e: React.PointerEvent<HTMLDivElement>) {
    const rect = stickyRectRef.current ?? e.currentTarget.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    orbX.set(x);
    orbY.set(y);
    normX.set((x / rect.width) * 2 - 1);
    normY.set((y / rect.height) * 2 - 1);
  }

  // 1. Retirada rápida del titular al empezar a bajar
const copyX = useTransform(scrollYProgress, [0, 0.22], ['0vw', '-7vw']);
const copyY = useTransform(scrollYProgress, [0, 0.22], ['0vh', '-3.5vh']);
const copyOpacity = useTransform(scrollYProgress, [0, 0.2], [1, 0]);
const slotChromeOpacity = useTransform(scrollYProgress, [0, 0.12], [1, 0]);

// 2. Profundidad del portal al abrirse
const mediaScale = useTransform(scrollYProgress, [0, 0.36, 0.95], [1.08, 1.0, 1.04]);
const scrimOpacity = useTransform(scrollYProgress, [0.12, 0.34], [0.22, 1]);

// 3. HUD del modo cine (desaparece justo cuando el Manifiesto sube desde abajo)
const hudOpacity = useTransform(scrollYProgress, [0.32, 0.4, 0.5, 0.62], [0, 1, 1, 0]);
const hudY = useTransform(scrollYProgress, [0.32, 0.4], [20, 0]);

  const currentScene = SHOWCASE_SCENES[sceneIndex];
  const currentWord = ROTATING_WORDS[wordIndex];

  return (
    <section
      ref={trackRef}
      className={styles.heroTrack}
      aria-label="ZAGA Estudio Creativo"
    >
      <div
        ref={stickyRef}
        className={styles.sticky}
        data-nav-theme={isLightExit ? 'light' : 'dark'}
        onPointerMove={handlePointerMove}
      >
        {/* 1. Fondo abisal + orbe luminoso movido en GPU */}
        <div className={styles.darkAtmosphere} aria-hidden="true" />
        <motion.div
          className={styles.cursorOrb}
          style={{ x: smoothOrbX, y: smoothOrbY }}
          aria-hidden="true"
        />

        <svg
          className={styles.ambientArc}
          viewBox="0 0 600 420"
          fill="none"
          aria-hidden="true"
        >
          <path
            d="M20 340C160 440 440 420 580 120"
            stroke="url(#zagaHeroArc)"
            strokeWidth="1.2"
          />
          <defs>
            <linearGradient id="zagaHeroArc" x1="0" y1="0" x2="600" y2="420">
              <stop offset="0%" stopColor="#F0325A" stopOpacity="0.28" />
              <stop offset="60%" stopColor="#00C8F0" stopOpacity="0.24" />
              <stop offset="100%" stopColor="#00C8F0" stopOpacity="0" />
            </linearGradient>
          </defs>
        </svg>

        {/* 2. Portal fotográfico vivo (nace a la derecha y se expande a fullscreen sin lag) */}
        <motion.div
          className={styles.portalLayer}
          style={{ clipPath: portalClip }}
          aria-hidden="true"
        >
          <motion.div
            className={styles.portalMedia}
            style={{
              scale: mediaScale,
              x: mediaParallaxX,
              y: mediaParallaxY,
            }}
          >
            <AnimatePresence mode="sync">
              <motion.img
                key={currentScene.src}
                src={currentScene.src}
                alt={currentScene.headline}
                className={styles.portalImg}
                fetchPriority={sceneIndex === 0 ? 'high' : 'auto'}
                decoding="async"
                initial={{ opacity: 0, scale: 1.06 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.75, ease: EASE_ZAGA }}
              />
            </AnimatePresence>
          </motion.div>

          <div className={styles.portalTint} />
          <motion.div
            className={styles.portalScrim}
            style={{ opacity: scrimOpacity }}
          />
        </motion.div>

        {/* 3. Escena editorial de primer impacto */}
        <div
          className={styles.heroContent}
          style={{ pointerEvents: portalInteractive ? 'none' : 'auto' }}
        >
          <div className={styles.heroPosterGrid}>
            <motion.div
              className={styles.copyLayer}
              style={{ x: copyX, y: copyY, opacity: copyOpacity }}
            >
              <motion.span
                className={styles.kicker}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.75, ease: EASE_ZAGA }}
              >
                Estudio creativo · Redes + IA
              </motion.span>

              <h1 className={styles.heroTitle}>
                <BlurScatterText
                  as="span"
                  mode="char"
                  immediate
                  lines={['Marcas con']}
                  delay={0.05}
                  duration={0.82}
                  spread={0.42}
                />

                <span className={styles.rotatingLine}>
                  <AnimatePresence mode="wait">
                    <motion.span
                      key={currentWord}
                      style={{ display: 'inline-flex', alignItems: 'baseline' }}
                      exit={{
                        opacity: 0,
                        filter: 'blur(8px)',
                        transition: { duration: 0.2, ease: EASE_ZAGA },
                      }}
                    >
                      {Array.from(currentWord).map((char, idx) => {
                        const scatter =
                          ((Math.sin((idx + 1) * 19.37 + wordIndex * 31.1) *
                            43758.5453) %
                            1 +
                            1) %
                          1;
                        return (
                          <motion.span
                            key={`${wordIndex}-${idx}`}
                            style={{ display: 'inline-block' }}
                            initial={{
                              opacity: 0,
                              filter: 'blur(12px)',
                              scale: 1.04,
                            }}
                            animate={{
                              opacity: 1,
                              filter: 'blur(0px)',
                              scale: 1,
                            }}
                            transition={{
                              duration: 0.65,
                              delay: 0.05 + scatter * 0.3,
                              ease: EASE_ZAGA,
                            }}
                          >
                            {char}
                          </motion.span>
                        );
                      })}
                      <motion.span
                        className={styles.heroDot}
                        initial={{ opacity: 0, filter: 'blur(8px)' }}
                        animate={{ opacity: 1, filter: 'blur(0px)' }}
                        transition={{
                          duration: 0.6,
                          delay: 0.3,
                          ease: EASE_ZAGA,
                        }}
                      >
                        .
                      </motion.span>
                    </motion.span>
                  </AnimatePresence>
                </span>
              </h1>

              <div className={styles.curveRow}>
                <AnimatedCurve
                  width={235}
                  immediate
                  delay={0.38}
                  className={styles.curveSvg}
                />
              </div>

              <motion.p
                className={styles.lead}
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.85, delay: 0.28, ease: EASE_ZAGA }}
              >
                Estrategia, dirección visual y sistemas con inteligencia
                artificial para marcas que eligen presencia sobre ruido.
              </motion.p>

              <motion.div
                className={styles.actions}
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.85, delay: 0.36, ease: EASE_ZAGA }}
              >
                <KineticButton
                  href="/curso"
                  label="Quiero el curso"
                  variant="lightFuchsia"
                />
                <KineticButton
                  href="/servicios"
                  label="Ver servicios"
                  variant="light"
                />
              </motion.div>
            </motion.div>

            <motion.div
              ref={slotRef}
              className={styles.portalStageSlot}
              style={{ opacity: slotChromeOpacity }}
              aria-hidden="true"
            >
              <span className={styles.cornerTL} />
              <span className={styles.cornerBR} />

              <div className={styles.slotHeader}>
                <span className={styles.slotBadge}>
                  ZAGA REEL · {currentScene.id} / 03
                </span>
              </div>

              <div className={styles.slotFooter}>
                <div className={styles.slotMeta}>
                  <span>{currentScene.label}</span>
                  <strong>{currentScene.headline}</strong>
                </div>
              </div>
            </motion.div>
          </div>
        </div>

        <motion.div
          className={styles.scrollHint}
          style={{ opacity: slotChromeOpacity }}
          aria-hidden="true"
        >
          <span className={styles.scrollLine} />
          <span>Desliza para expandir</span>
          <ArrowDown size={13} color="#00c8f0" />
        </motion.div>

        {/* 4. HUD en modo cine */}
        <motion.div
          className={styles.portalHud}
          style={{
            opacity: hudOpacity,
            y: hudY,
            pointerEvents: portalInteractive ? 'auto' : 'none',
          }}
        >
          <div className={styles.portalTopMeta}>
            <span className={styles.portalLiveDot}>Showreel editorial · ZAGA</span>
            <span>{currentScene.id} / 03</span>
          </div>

          <div className={styles.portalBottomMeta}>
            <div>
              <p className={styles.portalStatement}>{currentScene.headline}</p>
              <div className={styles.portalChapters}>
                {SHOWCASE_SCENES.map((scene, idx) => (
                  <button
                    key={scene.id}
                    type="button"
                    onClick={() => setSceneIndex(idx)}
                    className={`${styles.chapterBtn} ${
                      sceneIndex === idx ? styles.active : ''
                    }`}
                  >
                    {scene.label}
                  </button>
                ))}
              </div>
            </div>

            <KineticButton
              href="/portafolio"
              label="Ver portafolio"
              variant="light"
            />
          </div>
        </motion.div>
      </div>
    </section>
  );
}