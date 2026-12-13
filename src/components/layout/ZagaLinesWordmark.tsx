'use client';

import { useEffect, useRef } from 'react';

interface ScanSegment {
  x1: number;
  x2: number;
  y: number;
  energy: number;
  phase: number;
  direction: number;
  lastHit: number;
}

const LINE_COLOR = 'rgba(255, 255, 255, 0.19)';

export function ZagaLinesWordmark({ className }: { className?: string }) {
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const wrap = wrapRef.current;
    const canvas = canvasRef.current;
    if (!wrap || !canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = 0;
    let height = 0;
    let rowGap = 12;
    let segments: ScanSegment[] = [];
    let rafId: number | null = null;
    let prevPointer: { x: number; y: number } | null = null;
    let destroyed = false;
    let lastTs = performance.now();
    const reducedMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches;

    function drawFrame(ts: number = performance.now()) {
      if (!ctx || destroyed) return;
      const dtScale = Math.min((ts - lastTs) / 16.667, 2.5);
      lastTs = ts;

      ctx.clearRect(0, 0, width, height);
      ctx.lineCap = 'round';
      ctx.strokeStyle = LINE_COLOR;
      ctx.lineWidth = 1;

      let keepAnimating = false;

      // Agrupa todos los segmentos en un solo beginPath/stroke (1 draw call en vez de ~150)
      ctx.beginPath();
      for (let i = 0; i < segments.length; i++) {
        const seg = segments[i];
        const segLen = seg.x2 - seg.x1;

        if (reducedMotion || seg.energy < 0.004) {
          seg.energy = 0;
          ctx.moveTo(seg.x1, seg.y);
          ctx.lineTo(seg.x2, seg.y);
          continue;
        }

        keepAnimating = true;
        seg.phase += 0.2 * dtScale * seg.direction;
        seg.energy *= Math.pow(0.932, dtScale);

        // Onda sutil y contenida, sin cambiar grosor ni iluminar a blanco
        const maxAmp = Math.min(rowGap * 0.34, 4.4) * seg.energy;
        const cycles = Math.max(1.65, Math.min(3.4, segLen / 52));
        const steps = Math.max(24, Math.ceil(segLen / 4));

        for (let s = 0; s <= steps; s++) {
          const u = s / steps;
          const x = seg.x1 + segLen * u;
          const envelope = Math.pow(Math.sin(Math.PI * u), 1.25);
          const wave = Math.sin(u * Math.PI * 2 * cycles - seg.phase);
          const y = seg.y + envelope * wave * maxAmp;

          if (s === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
      }
      ctx.stroke();

      if (keepAnimating) {
        rafId = window.requestAnimationFrame(drawFrame);
      } else {
        rafId = null;
      }
    }

    function ensureLoop() {
      if (rafId === null && !destroyed && !reducedMotion) {
        lastTs = performance.now();
        rafId = window.requestAnimationFrame(drawFrame);
      }
    }

    function buildSegments() {
      if (!wrap || !canvas || !ctx || destroyed) return;

      const rect = wrap.getBoundingClientRect();
      if (rect.width < 40 || rect.height < 40) return;

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = Math.round(rect.width);
      height = Math.round(rect.height);

      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const off = document.createElement('canvas');
      off.width = width;
      off.height = height;
      const octx = off.getContext('2d', { willReadFrequently: true });
      if (!octx) return;

      const computedFont =
        window.getComputedStyle(wrap).fontFamily || 'sans-serif';
      const letters = ['Z', 'A', 'G', 'A'];
      const padY = 12;
      const usableH = Math.max(40, height - padY * 2);

      const probeSize = 200;
      octx.font = `800 ${probeSize}px ${computedFont}`;
      const letterWidths = letters.map((ch) => octx.measureText(ch).width);
      const rawTotal = letterWidths.reduce((acc, w) => acc + w, 0);
      const gapRatio = 0.085;
      const totalProbeWidth =
        rawTotal + probeSize * gapRatio * (letters.length - 1);

      const sizeByWidth = ((width * 0.985) / totalProbeWidth) * probeSize;
      const sizeByHeight = usableH / 0.74;
      const fontSize = Math.min(sizeByWidth, sizeByHeight);

      octx.clearRect(0, 0, width, height);
      octx.font = `800 ${fontSize}px ${computedFont}`;
      octx.fillStyle = '#ffffff';
      octx.textBaseline = 'middle';
      octx.textAlign = 'left';

      const scaledWidths = letters.map((ch) => octx.measureText(ch).width);
      const letterGap = fontSize * gapRatio;
      const wordWidth =
        scaledWidths.reduce((acc, w) => acc + w, 0) +
        letterGap * (letters.length - 1);

      let cursorX = (width - wordWidth) / 2;
      const centerY = height * 0.52;

      for (let i = 0; i < letters.length; i++) {
        octx.fillText(letters[i], cursorX, centerY);
        cursorX += scaledWidths[i] + letterGap;
      }

      const img = octx.getImageData(0, 0, width, height).data;

      let minY = height;
      let maxY = 0;
      for (let y = 0; y < height; y++) {
        for (let x = 0; x < width; x += 3) {
          if (img[(y * width + x) * 4 + 3] > 120) {
            if (y < minY) minY = y;
            if (y > maxY) maxY = y;
            break;
          }
        }
      }

      if (maxY <= minY) return;

      const totalRows = width < 640 ? 14 : 20;
      const topBound = Math.max(padY, minY + 2);
      const bottomBound = Math.min(height - padY, maxY - 2);
      rowGap = (bottomBound - topBound) / Math.max(1, totalRows - 1);

      const nextSegments: ScanSegment[] = [];

      for (let r = 0; r < totalRows; r++) {
        const y = Math.round(topBound + r * rowGap);
        let inRun = false;
        let runStart = 0;

        for (let x = 0; x < width; x++) {
          const alpha = img[(y * width + x) * 4 + 3];
          const solid = alpha > 120;

          if (solid && !inRun) {
            inRun = true;
            runStart = x;
          } else if (!solid && inRun) {
            inRun = false;
            if (x - runStart >= 8) {
              nextSegments.push({
                x1: runStart,
                x2: x,
                y,
                energy: 0,
                phase: 0,
                direction: 1,
                lastHit: 0,
              });
            }
          }
        }

        if (inRun && width - runStart >= 8) {
          nextSegments.push({
            x1: runStart,
            x2: width,
            y,
            energy: 0,
            phase: 0,
            direction: 1,
            lastHit: 0,
          });
        }
      }

      segments = nextSegments;
      drawFrame();
    }

    function handlePointerMove(e: PointerEvent) {
      if (!canvas || reducedMotion) return;
      const mx = e.offsetX;
      const my = e.offsetY;
      const prev = prevPointer ?? { x: mx, y: my };
      const dy = my - prev.y;
      const now = performance.now();
      const hitBand = Math.max(5, rowGap * 0.42);
      let triggered = false;

      for (let i = 0; i < segments.length; i++) {
        const seg = segments[i];
        if (mx < seg.x1 - 6 || mx > seg.x2 + 6) continue;

        const crossed =
          (prev.y <= seg.y && my >= seg.y) || (prev.y >= seg.y && my <= seg.y);
        const near = Math.abs(my - seg.y) <= hitBand;

        if ((crossed || near) && now - seg.lastHit > 160) {
          seg.energy = 1;
          seg.direction = dy >= 0 ? 1 : -1;
          seg.lastHit = now;
          triggered = true;
        }
      }

      prevPointer = { x: mx, y: my };
      if (triggered) ensureLoop();
    }

    function handlePointerLeave() {
      prevPointer = null;
    }

    canvas.addEventListener('pointermove', handlePointerMove);
    canvas.addEventListener('pointerleave', handlePointerLeave);

    const ro = new ResizeObserver(() => buildSegments());
    ro.observe(wrap);

    if (typeof document !== 'undefined' && document.fonts?.ready) {
      void document.fonts.ready.then(() => buildSegments());
    } else {
      buildSegments();
    }

    return () => {
      destroyed = true;
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      ro.disconnect();
      canvas.removeEventListener('pointermove', handlePointerMove);
      canvas.removeEventListener('pointerleave', handlePointerLeave);
    };
  }, []);

  return (
    <div ref={wrapRef} className={className} role="img" aria-label="ZAGA">
      <canvas
        ref={canvasRef}
        style={{ width: '100%', height: '100%', display: 'block' }}
      />
    </div>
  );
}