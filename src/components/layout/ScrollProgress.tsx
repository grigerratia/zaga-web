'use client';

import { useEffect, useRef } from 'react';

export function ScrollProgress() {
  const barRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    let raf = 0;
    let maxScroll = 1;

    function measure() {
      maxScroll = Math.max(
        1,
        document.documentElement.scrollHeight - window.innerHeight
      );
      update();
    }

    function update() {
      raf = 0;
      const bar = barRef.current;
      if (!bar) return;
      const pct = Math.min(Math.max(window.scrollY / maxScroll, 0), 1);
      bar.style.transform = `scaleX(${pct.toFixed(4)})`;
    }

    function onScroll() {
      if (raf !== 0) return;
      raf = window.requestAnimationFrame(update);
    }

    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(document.documentElement);
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', measure);

    return () => {
      if (raf !== 0) window.cancelAnimationFrame(raf);
      ro.disconnect();
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', measure);
    };
  }, []);

  return (
    <div className="z-scroll-track" aria-hidden="true">
      <div ref={barRef} className="z-scroll-fill" />
    </div>
  );
}
