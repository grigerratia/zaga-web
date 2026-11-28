'use client';

import { useEffect, useRef } from 'react';

export function ScrollProgress() {
  const barRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    let raf = 0;

    function update() {
      const bar = barRef.current;
      if (!bar) return;
      const max =
        document.documentElement.scrollHeight - window.innerHeight || 1;
      const pct = Math.min(Math.max(window.scrollY / max, 0), 1);
      bar.style.transform = `scaleX(${pct.toFixed(4)})`;
    }

    function onScroll() {
      window.cancelAnimationFrame(raf);
      raf = window.requestAnimationFrame(update);
    }

    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      window.cancelAnimationFrame(raf);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, []);

  return (
    <div className="z-scroll-track" aria-hidden="true">
      <div ref={barRef} className="z-scroll-fill" />
    </div>
  );
}