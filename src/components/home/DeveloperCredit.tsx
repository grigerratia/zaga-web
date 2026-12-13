'use client';

import { useEffect, useRef, useState } from 'react';
import { ArrowUpRight } from 'lucide-react';
import styles from './DeveloperCredit.module.scss';

type SurfaceTone = 'dark' | 'light';

function parseOpaqueLuminance(color: string): number | null {
  const match = color.match(
    /rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)(?:[\s,/]+([\d.]+))?\s*\)/
  );
  if (!match) return null;
  const alpha = match[4] !== undefined ? parseFloat(match[4]) : 1;
  if (alpha < 0.45) return null;

  const r = Number(match[1]);
  const g = Number(match[2]);
  const b = Number(match[3]);
  return 0.299 * r + 0.587 * g + 0.114 * b;
}

export function DeveloperCredit() {
  const linkRef = useRef<HTMLAnchorElement | null>(null);
  const [tone, setTone] = useState<SurfaceTone>('dark');

  useEffect(() => {
    let rafId: number | null = null;
    let timerId: number | null = null;
    let lastSampleTs = 0;
    let cachedSample = { x: 24, y: 0 };

    function measureSamplePoint() {
      const el = linkRef.current;
      if (!el || window.innerWidth <= 1024) return;
      const rect = el.getBoundingClientRect();
      cachedSample = {
        x: Math.max(4, Math.round(rect.left + rect.width / 2)),
        y: Math.min(
          window.innerHeight - 8,
          Math.max(8, Math.round(rect.top + rect.height / 2))
        ),
      };
    }

    function detectSurface() {
      rafId = null;
      const el = linkRef.current;
      if (!el || window.innerWidth <= 1024) return;
      if (cachedSample.y === 0) measureSamplePoint();

      lastSampleTs = performance.now();
      const stack = document.elementsFromPoint(cachedSample.x, cachedSample.y);
      let resolved: SurfaceTone | null = null;

      for (const node of stack) {
        if (!(node instanceof HTMLElement)) continue;
        if (el.contains(node)) continue;

        const style = window.getComputedStyle(node);
        if (style.visibility === 'hidden' || parseFloat(style.opacity) < 0.25) {
          continue;
        }

        const lum = parseOpaqueLuminance(style.backgroundColor);
        if (lum !== null) {
          resolved = lum > 145 ? 'light' : 'dark';
          break;
        }

        const navTheme = node.getAttribute('data-nav-theme');
        if (navTheme) {
          resolved = navTheme.startsWith('light') ? 'light' : 'dark';
          break;
        }
      }

      if (resolved) {
        setTone((prev) => (prev === resolved ? prev : resolved));
      }
    }

    function schedule() {
      const elapsed = performance.now() - lastSampleTs;
      if (elapsed >= 120) {
        if (rafId === null) {
          rafId = window.requestAnimationFrame(detectSurface);
        }
      } else if (timerId === null) {
        timerId = window.setTimeout(() => {
          timerId = null;
          if (rafId === null) {
            rafId = window.requestAnimationFrame(detectSurface);
          }
        }, 120 - elapsed);
      }
    }

    function onResize() {
      measureSamplePoint();
      schedule();
    }

    measureSamplePoint();
    detectSurface();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', onResize);

    return () => {
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      if (timerId !== null) window.clearTimeout(timerId);
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', onResize);
    };
  }, []);

  return (
    <a
      ref={linkRef}
      href="https://grigerdev.com"
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Desarrollado por grigerdev — visitar grigerdev.com"
      className={`${styles.credit} ${
        tone === 'light' ? styles.onLight : styles.onDark
      }`}
    >
      <span className={styles.arrow} aria-hidden="true">
        <ArrowUpRight size={11} strokeWidth={2.2} />
      </span>

      <span className={styles.label}>
        Desarrollado por <span className={styles.brand}>grigerdev</span>
      </span>

      <span className={styles.line} aria-hidden="true">
        <span className={styles.lineFill} />
      </span>
    </a>
  );
}
