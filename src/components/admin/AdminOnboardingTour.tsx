'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { X } from 'lucide-react';
import styles from './AdminOnboardingTour.module.scss';

interface TourStep {
  tourId?: string;
  target?: string;
  title: string;
  body: string;
}

const TOUR_STEPS: TourStep[] = [
  {
    title: 'Bienvenido al estudio de control',
    body: 'En menos de un minuto te mostramos dónde gestionar tus cursos, alumnos, mensajes y equipo según tus permisos.',
  },
  {
    tourId: 'overview',
    target: '[data-tour="overview"]',
    title: 'Resumen general',
    body: 'Revisa registros pendientes por validar, alumnos activos con acceso al aula y mensajes nuevos.',
  },
  {
    tourId: 'courses',
    target: '[data-tour="courses"]',
    title: 'Cursos y Clases',
    body: 'Crea cursos, organiza módulos, vincula o sube videos de Bunny Stream y arma pruebas interactivas.',
  },
  {
    tourId: 'students',
    target: '[data-tour="students"]',
    title: 'Alumnos y Pagos',
    body: 'Al cambiar el estado de un alumno a Pagado, su acceso al aula y correo de bienvenida se envían automáticamente.',
  },
  {
    tourId: 'messages',
    target: '[data-tour="messages"]',
    title: 'Mensajes web',
    body: 'Consulta y da seguimiento a las solicitudes enviadas desde el formulario de contacto.',
  },
  {
    tourId: 'settings',
    target: '[data-tour="settings"]',
    title: 'Configuración y Equipo',
    body: 'Actualiza tu WhatsApp, métodos de pago y administra cuentas y permisos de tu equipo.',
  },
];

interface TargetRect {
  top: number;
  left: number;
  width: number;
  height: number;
}

export function AdminOnboardingTour({
  userId,
  allowedTourIds,
  isOpenExternal = false,
  onCloseExternal,
}: {
  userId: string;
  allowedTourIds?: string[];
  isOpenExternal?: boolean;
  onCloseExternal?: () => void;
}) {
  const storageKey = `zaga_admin_tour_v1_${userId}`;
  const [autoOpen, setAutoOpen] = useState(false);
  const [stepIndex, setStepIndex] = useState(0);
  const [targetRect, setTargetRect] = useState<TargetRect | null>(null);

  const visibleSteps = useMemo(() => {
    if (!allowedTourIds) return TOUR_STEPS;
    return TOUR_STEPS.filter(
      (s) => !s.tourId || allowedTourIds.includes(s.tourId)
    );
  }, [allowedTourIds]);

  const isOpen = isOpenExternal || autoOpen;
  const safeIndex = Math.min(stepIndex, Math.max(0, visibleSteps.length - 1));
  const step = visibleSteps[safeIndex] ?? visibleSteps[0];

  const handleDismiss = useCallback(() => {
    try {
      window.localStorage.setItem(storageKey, '1');
    } catch {
      // ignore storage errors
    }
    setAutoOpen(false);
    setStepIndex(0);
    onCloseExternal?.();
  }, [storageKey, onCloseExternal]);

  useEffect(() => {
    let timer: number | undefined;
    try {
      const seen = window.localStorage.getItem(storageKey);
      if (!seen) {
        timer = window.setTimeout(() => {
          setStepIndex(0);
          setAutoOpen(true);
        }, 250);
      }
    } catch {
      // ignore storage errors
    }
    return () => {
      if (timer) window.clearTimeout(timer);
    };
  }, [storageKey]);

  useEffect(() => {
    if (!isOpen || !step) return;

    function measure() {
      if (!step.target) {
        setTargetRect(null);
        return;
      }
      const el = document.querySelector(step.target);
      if (!el) {
        setTargetRect(null);
        return;
      }
      const rect = el.getBoundingClientRect();
      const visible =
        rect.width > 0 &&
        rect.height > 0 &&
        rect.left >= 0 &&
        rect.right <= window.innerWidth;
      setTargetRect(
        visible
          ? {
              top: rect.top - 4,
              left: rect.left - 4,
              width: rect.width + 8,
              height: rect.height + 8,
            }
          : null
      );
    }

    const rafId = window.requestAnimationFrame(measure);
    window.addEventListener('resize', measure);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') handleDismiss();
    };
    window.addEventListener('keydown', onKey);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', measure);
      window.removeEventListener('keydown', onKey);
    };
  }, [isOpen, step, handleDismiss]);

  if (!isOpen || !step) return null;

  const isLast = safeIndex === visibleSteps.length - 1;
  const floatingStyle = targetRect
    ? {
        top: Math.min(Math.max(16, targetRect.top), window.innerHeight - 250),
        left: Math.min(
          targetRect.left + targetRect.width + 18,
          window.innerWidth - 400
        ),
      }
    : undefined;

  return (
    <>
      {!targetRect && (
        <div
          className={styles.tourOverlay}
          onClick={handleDismiss}
          aria-hidden="true"
        />
      )}

      {targetRect && (
        <>
          <div
            className={styles.tourOverlay}
            style={{ background: 'transparent' }}
            onClick={handleDismiss}
            aria-hidden="true"
          />
          <div
            className={styles.spotlightBox}
            style={{
              top: targetRect.top,
              left: targetRect.left,
              width: targetRect.width,
              height: targetRect.height,
            }}
          />
        </>
      )}

      <div
        role="dialog"
        aria-modal="true"
        aria-label={step.title}
        className={`${styles.tourCard} ${
          !targetRect ? styles.tourCardCentered : ''
        }`}
        style={floatingStyle}
      >
        <div className={styles.tourTopRow}>
          <span className={styles.tourBadge}>
            Guía rápida · {safeIndex + 1} / {visibleSteps.length}
          </span>
          <button
            type="button"
            className={styles.tourCloseBtn}
            onClick={handleDismiss}
            aria-label="Cerrar guía"
          >
            <X size={14} strokeWidth={2} />
          </button>
        </div>

        <h3 className={styles.tourTitle}>{step.title}</h3>
        <p className={styles.tourBody}>{step.body}</p>

        <div className={styles.tourFooter}>
          <button
            type="button"
            className={styles.tourSkipBtn}
            onClick={handleDismiss}
          >
            Saltar
          </button>

          <div className={styles.tourActions}>
            {safeIndex > 0 && (
              <button
                type="button"
                className={styles.tourPrevBtn}
                onClick={() => setStepIndex((prev) => Math.max(0, prev - 1))}
              >
                Anterior
              </button>
            )}
            <button
              type="button"
              className={styles.tourNextBtn}
              onClick={() => {
                if (isLast) {
                  handleDismiss();
                } else {
                  setStepIndex((prev) => prev + 1);
                }
              }}
            >
              {isLast ? 'Entendido' : 'Siguiente'}
            </button>
          </div>
        </div>
      </div>
    </>
  );
}
