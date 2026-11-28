'use client';

import { useEffect, useState } from 'react';
import styles from './Home.module.scss';

interface TimeLeft {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
}

function calcTimeLeft(deadlineIso: string): TimeLeft | null {
  const diff = new Date(deadlineIso).getTime() - Date.now();
  if (diff <= 0) return null;

  return {
    days: Math.floor(diff / (1000 * 60 * 60 * 24)),
    hours: Math.floor((diff / (1000 * 60 * 60)) % 24),
    minutes: Math.floor((diff / 1000 / 60) % 60),
    seconds: Math.floor((diff / 1000) % 60),
  };
}

export function Countdown({ deadline }: { deadline: string }) {
  const [time, setTime] = useState<TimeLeft | null>(null);

  useEffect(() => {
    const update = () => setTime(calcTimeLeft(deadline));
    update();
    const id = window.setInterval(update, 1000);
    return () => window.clearInterval(id);
  }, [deadline]);

  const items = [
    { label: 'días', value: time ? String(time.days).padStart(2, '0') : '--' },
    { label: 'hrs', value: time ? String(time.hours).padStart(2, '0') : '--' },
    { label: 'min', value: time ? String(time.minutes).padStart(2, '0') : '--' },
    { label: 'seg', value: time ? String(time.seconds).padStart(2, '0') : '--' },
  ];

  return (
    <div className={styles.countdown} aria-label="Tiempo restante de oferta">
      {items.map((item) => (
        <div key={item.label} className={styles.countdownItem}>
          <strong>{item.value}</strong>
          <span>{item.label}</span>
        </div>
      ))}
    </div>
  );
}