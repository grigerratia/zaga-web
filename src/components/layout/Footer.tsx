'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import {
  motion,
  useMotionValue,
  useMotionValueEvent,
  useScroll,
  useTransform,
} from 'framer-motion';
import {
  BlurScatterText,
  EASE_ZAGA,
} from '@/components/motion/MotionPrimitives';
import { KineticButton } from '@/components/ui/KineticButton';
import { SplitBlurTypeText } from '@/components/ui/SplitBlurTypeText';
import { ZagaLinesWordmark } from './ZagaLinesWordmark';
import styles from './Footer.module.scss';

function clamp01(v: number): number {
  return Math.min(Math.max(v, 0), 1);
}

function formatWhatsapp(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('58')) {
    return `+${digits.slice(0, 2)} ${digits.slice(2, 5)} ${digits.slice(5, 8)} ${digits.slice(8)}`;
  }
  return `+${digits}`;
}

function FooterBlurLink({
  href,
  label,
  prefix,
  external = false,
}: {
  href: string;
  label: string;
  prefix?: string;
  external?: boolean;
}) {
  const [hovered, setHovered] = useState(false);
  const [triggerCount, setTriggerCount] = useState(0);

  function handleEnter() {
    setHovered(true);
    setTriggerCount((c) => c + 1);
  }

  const content = (
    <>
      {prefix && <span className={styles.linkPrefix}>{prefix}</span>}
      <span className={styles.linkText}>
        <SplitBlurTypeText text={label} triggerCount={triggerCount} />
      </span>
      <motion.span
        className={styles.linkSweepLine}
        initial={false}
        animate={{ scaleX: hovered ? 1 : 0 }}
        transition={{ duration: 0.4, ease: EASE_ZAGA }}
        aria-hidden="true"
      />
    </>
  );

  if (external) {
    return (
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        className={styles.footerLink}
        onMouseEnter={handleEnter}
        onMouseLeave={() => setHovered(false)}
      >
        {content}
      </a>
    );
  }

  return (
    <Link
      href={href}
      className={styles.footerLink}
      onMouseEnter={handleEnter}
      onMouseLeave={() => setHovered(false)}
    >
      {content}
    </Link>
  );
}

export function Footer({ whatsapp }: { whatsapp: string }) {
  const footerRef = useRef<HTMLElement | null>(null);
  const metricsRef = useRef({ maxScroll: 1, footerHeight: 680 });
  const [titleRevealKey, setTitleRevealKey] = useState(0);
  const hasRevealedRef = useRef(false);

  const revealProgress = useMotionValue(1);
  const { scrollY } = useScroll();

  const updateProgress = useCallback(
    (y: number) => {
      if (typeof window === 'undefined') return;
      if (window.innerWidth <= 900) {
        revealProgress.set(1);
        return;
      }
      const { maxScroll, footerHeight } = metricsRef.current;
      if (footerHeight <= 0 || maxScroll <= 0) {
        revealProgress.set(1);
        return;
      }
      const start = Math.max(0, maxScroll - footerHeight);
      const progress = clamp01((y - start) / footerHeight);
      revealProgress.set(progress);

      if (progress >= 0.16 && !hasRevealedRef.current) {
        hasRevealedRef.current = true;
        setTitleRevealKey((k) => k + 1);
      } else if (progress < 0.04 && hasRevealedRef.current) {
        hasRevealedRef.current = false;
      }
    },
    [revealProgress]
  );

  useEffect(() => {
    function measure() {
      const footerEl = footerRef.current;
      if (!footerEl) return;
      const docHeight = document.documentElement.scrollHeight;
      const vh = window.innerHeight;
      metricsRef.current = {
        maxScroll: Math.max(1, docHeight - vh),
        footerHeight: Math.max(1, footerEl.offsetHeight),
      };
      updateProgress(window.scrollY);
    }

    const rafId = window.requestAnimationFrame(measure);
    const ro = new ResizeObserver(measure);
    ro.observe(document.documentElement);
    if (footerRef.current) ro.observe(footerRef.current);
    window.addEventListener('resize', measure);

    return () => {
      window.cancelAnimationFrame(rafId);
      ro.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, [updateProgress]);

  useMotionValueEvent(scrollY, 'change', (latest) => {
    updateProgress(latest);
  });

  const shadeOpacity = useTransform(revealProgress, [0, 0.85], [0.65, 0]);

  const whatsappHref = `https://wa.me/${whatsapp}?text=${encodeURIComponent(
    'Hola ZAGA Estudio Creativo, vengo desde la web y quiero conversar sobre mi proyecto.'
  )}`;

  return (
    <footer ref={footerRef} className={styles.footer} data-nav-theme="dark">
      <motion.div
        className={styles.curtainShade}
        style={{ opacity: shadeOpacity }}
        aria-hidden="true"
      />

      <div className={styles.inner}>
        {/* Fila superior: Titular BlurScatterText en tono sobrio + KineticButtons */}
        <div className={styles.topRow}>
          <BlurScatterText
            key={titleRevealKey}
            as="h2"
            mode="char"
            className={styles.headline}
            lines={['¿Listo para crear', 'algo memorable?']}
            duration={0.95}
            spread={0.55}
          />

          <div className={styles.topActions}>
            <KineticButton
              href="/contacto"
              label="Hablar de tu proyecto"
              variant="lightFuchsia"
            />
            <KineticButton
              href={whatsappHref}
              external
              label="Agendar por WhatsApp"
              variant="light"
            />
          </div>
        </div>

        {/* Fila intermedia: Copyright + Enlaces en una sola línea con SplitBlurTypeText */}
        <div className={styles.midRow}>
          <div className={styles.metaCol}>
            <span className={styles.copyright}>
              © ZAGA {new Date().getFullYear()}
            </span>
            <span className={styles.linesHint}>
              Pasa el cursor por las líneas
            </span>
          </div>

          <div className={styles.linksGrid}>
            <div className={styles.colGroup}>
              <h3 className={styles.colLabel}>Consultas</h3>
              <div className={styles.contactStack}>
                <FooterBlurLink
                  href="mailto:hola@zagaestudio.com"
                  prefix="E."
                  label="hola@zagaestudio.com"
                  external
                />
                <FooterBlurLink
                  href={whatsappHref}
                  prefix="W."
                  label={formatWhatsapp(whatsapp)}
                  external
                />
              </div>
            </div>

            <div className={styles.colGroup}>
              <h3 className={styles.colLabel}>Estudio & Social</h3>
              <div className={styles.socialGrid}>
                <FooterBlurLink
                  href="https://instagram.com/zaga_estudio"
                  label="Instagram"
                  external
                />
                <FooterBlurLink href="/servicios" label="Servicios" />
                <FooterBlurLink href="/portafolio" label="Portafolio" />
                <FooterBlurLink href="/curso" label="Curso IA" />
                <FooterBlurLink href="/login" label="Aula Virtual" />
                <FooterBlurLink href="/nosotros" label="Nosotros" />
              </div>
            </div>
          </div>
        </div>

        {/* Firma monumental ZAGA en líneas horizontales con onda sutil */}
        <div className={styles.wordmarkStage}>
          <ZagaLinesWordmark className={styles.wordmarkCanvasWrap} />

          <div className={styles.legalRow}>
            <span>ZAGA Estudio Creativo · Todos los derechos reservados.</span>
            <div className={styles.legalLinks}>
              <Link href="/terminos">Términos del curso</Link>
              <Link href="/privacidad">Privacidad</Link>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}