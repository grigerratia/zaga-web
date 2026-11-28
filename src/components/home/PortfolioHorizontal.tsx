'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import {
  motion,
  type MotionValue,
  useMotionValueEvent,
  useScroll,
  useTransform,
} from 'framer-motion';
import { BlurScatterText } from '@/components/motion/MotionPrimitives';
import { KineticButton } from '@/components/ui/KineticButton';
import styles from './PortfolioHorizontal.module.scss';

interface PortfolioProject {
  id: string;
  num: string;
  title: string;
  category: string;
  desc: string;
  href: string;
  image: string;
}

const PROJECTS: PortfolioProject[] = [
  {
    id: 'nordic-studio',
    num: '01',
    title: 'Nordic Studio',
    category: 'Redes Sociales & Dirección Visual',
    desc: 'Rediseño editorial, grilla en Notion y crecimiento orgánico constante en Instagram.',
    href: '/portafolio',
    image:
      'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1400&q=85',
  },
  {
    id: 'vela-beauty',
    num: '02',
    title: 'Vela Beauty',
    category: 'Pauta Publicitaria & Creativos',
    desc: 'Campañas en Meta Ads con piezas de alto contraste pensadas para multiplicar consultas.',
    href: '/portafolio',
    image:
      'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=1400&q=85',
  },
  {
    id: 'kora-cafe',
    num: '03',
    title: 'Kora Café',
    category: 'Contenido + Flujo con IA',
    desc: 'Guiones de Reels, identidad de lanzamientos y calendario automatizado para su comunidad.',
    href: '/portafolio',
    image:
      'https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?auto=format&fit=crop&w=1400&q=85',
  },
  {
    id: 'alba-arquitectura',
    num: '04',
    title: 'Alba Arquitectura',
    category: 'ZAGA In House',
    desc: 'Instalación y capacitación del departamento interno de contenido con estándar de estudio.',
    href: '/portafolio',
    image:
      'https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=1400&q=85',
  },
];

// 6 paneles exactos de 50vw = 300vw
const PANEL_VW = 50;
const TOTAL_TRACK_VW = (PROJECTS.length + 2) * PANEL_VW;

function clamp01(v: number): number {
  return Math.min(Math.max(v, 0), 1);
}

/**
 * Rango [pStart, pArrive] para subir desde abajo hasta asentarse en el centro (0vh):
 * - Panel 1 (visible a la derecha en progress=0): arranca en 0 y llega al centro al avanzar.
 * - Resto de paneles y cierre: arrancan al asomar por el borde derecho (100vw)
 *   y se detienen en 0vh al alcanzar el centro horizontal, sin subir nunca más arriba.
 */
function getRiseRange(panelIndex: number): [number, number] {
  const panelLeftVw = panelIndex * PANEL_VW;
  const pStart = panelIndex === 1 ? 0 : (panelLeftVw - 100) / TOTAL_TRACK_VW;
  const pArrive = (panelLeftVw - 20) / TOTAL_TRACK_VW;
  return [pStart, pArrive];
}

function getCrossingRange(panelIndex: number): [number, number] {
  const panelLeftVw = panelIndex * PANEL_VW;
  return [
    (panelLeftVw - 100) / TOTAL_TRACK_VW,
    (panelLeftVw + PANEL_VW) / TOTAL_TRACK_VW,
  ];
}

function ProjectSlide({
  project,
  panelIndex,
  progress,
  isDesktop,
}: {
  project: PortfolioProject;
  panelIndex: number;
  progress: MotionValue<number>;
  isDesktop: boolean;
}) {
  const [riseStart, riseEnd] = getRiseRange(panelIndex);
  const [crossStart, crossEnd] = getCrossingRange(panelIndex);
  const startOffsetVh = panelIndex === 1 ? 10 : 20;

  // Sube con frenado suave (ease-out) desde abajo y queda clavado en 0vh (nunca sube más del centro)
  const cardY = useTransform(progress, (p) => {
    const t = clamp01((p - riseStart) / (riseEnd - riseStart));
    const remaining = Math.pow(1 - t, 2);
    return `${(startOffsetVh * remaining).toFixed(2)}vh`;
  });

  // Paralaje horizontal interno sutil mientras la tarjeta recorre la pantalla
  const imgX = useTransform(progress, [crossStart, crossEnd], ['-4%', '4%']);

  return (
    <article className={styles.projectPanel}>
      <span className={styles.crosshairTop} aria-hidden="true">
        +
      </span>

      <motion.div
        className={styles.projectInner}
        style={isDesktop ? { y: cardY } : undefined}
      >
        <Link href={project.href} className={styles.projectMediaLink}>
          <motion.div
            className={styles.projectParallaxWrap}
            style={isDesktop ? { x: imgX } : undefined}
          >
            <img
              src={project.image}
              alt={project.title}
              className={styles.projectImg}
              loading="lazy"
            />
          </motion.div>
        </Link>

        <div className={styles.projectMeta}>
          <div className={styles.projectInfo}>
            <div className={styles.projectTag}>
              <span>{project.num}</span> · {project.category}
            </div>
            <h3 className={styles.projectTitle}>{project.title}</h3>
            <p className={styles.projectDesc}>{project.desc}</p>
          </div>

          <div className={styles.projectCta}>
            <KineticButton
              href={project.href}
              label="Explorar proyecto"
              variant="navy"
            />
          </div>
        </div>
      </motion.div>
    </article>
  );
}

export function PortfolioHorizontal() {
  const sectionRef = useRef<HTMLElement | null>(null);
  const trackRef = useRef<HTMLDivElement | null>(null);
  const [trackWidth, setTrackWidth] = useState(0);
  const [isDesktop, setIsDesktop] = useState(true);
  const [lockLightNav, setLockLightNav] = useState(true);

  useEffect(() => {
    function measure() {
      const desktop = window.innerWidth > 900;
      setIsDesktop(desktop);
      if (!desktop || !trackRef.current) {
        setTrackWidth(0);
        return;
      }
      setTrackWidth(trackRef.current.scrollWidth);
    }

    const rafId = window.requestAnimationFrame(measure);
    const ro = new ResizeObserver(measure);
    if (trackRef.current) ro.observe(trackRef.current);
    window.addEventListener('resize', measure);

    return () => {
      window.cancelAnimationFrame(rafId);
      ro.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, []);

  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ['start start', 'end end'],
  });

  // Sin useSpring (Lenis ya suaviza). Termina en 0.94 y corre 80px extra para sacar la × y la sombra
  const trackProgress = useTransform(scrollYProgress, [0, 0.94], [0, 1]);
  const x = useTransform(trackProgress, [0, 1], [0, -(trackWidth + 80)]);

  // Cierre final: sube desde abajo y frena exacto en el centro (0vh)
  const [outroStart, outroEnd] = getRiseRange(PROJECTS.length + 1);
  const outroY = useTransform(trackProgress, (p) => {
    const t = clamp01((p - outroStart) / (outroEnd - outroStart));
    const remaining = Math.pow(1 - t, 2);
    return `${(20 * remaining).toFixed(2)}vh`;
  });

  useMotionValueEvent(trackProgress, 'change', (v) => {
    const shouldLockLight = v < 0.72;
    setLockLightNav((prev) =>
      prev === shouldLockLight ? prev : shouldLockLight
    );
  });

  return (
    <section
      ref={sectionRef}
      className={styles.section}
      aria-label="Portafolio seleccionado de ZAGA"
    >
      <div
        className={styles.sticky}
        data-nav-theme={lockLightNav ? 'light-lock' : undefined}
      >
        <motion.div
          ref={trackRef}
          className={styles.track}
          style={isDesktop ? { x } : undefined}
        >
          {/* Panel 0: Apertura fija en el centro vertical */}
          <div className={styles.introPanel}>
            <span className={styles.crosshairTop} aria-hidden="true">
              +
            </span>

            <div className={styles.introInner}>
              <span className={styles.kicker}>Portafolio ZAGA</span>

              <BlurScatterText
                as="h2"
                mode="word"
                className={styles.introTitle}
                lines={['Trabajo', 'seleccionado.']}
                accentLastChar
                accentClassName={styles.accentDot}
                duration={0.9}
                spread={0.55}
              />

              <div className={styles.introAction}>
                <KineticButton
                  href="/portafolio"
                  label="Ver todos los proyectos"
                  variant="navy"
                />
              </div>
            </div>
          </div>

          {/* Paneles 1–4: Cada proyecto sube al entrar y se estaciona en 0vh */}
          {PROJECTS.map((project, idx) => (
            <ProjectSlide
              key={project.id}
              project={project}
              panelIndex={idx + 1}
              progress={trackProgress}
              isDesktop={isDesktop}
            />
          ))}

          {/* Panel 5: Cierre sube hasta el centro y sale horizontalmente revelando el Curso */}
          <div className={styles.outroPanel}>
            <motion.div
              className={styles.outroInner}
              style={isDesktop ? { y: outroY } : undefined}
            >
              <p className={styles.outroTitle}>
                Descubre nuestra colección completa de marcas, contenido y
                sistemas creativos.
              </p>
              <KineticButton
                href="/portafolio"
                label="Ver todos los proyectos"
                variant="fuchsia"
              />
            </motion.div>

            <span className={styles.edgeCross} aria-hidden="true">
              ×
            </span>
          </div>
        </motion.div>
      </div>
    </section>
  );
}