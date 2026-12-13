'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { CheckCircle2, Circle, Loader2 } from 'lucide-react';
import { toggleLessonProgressAction } from '@/app/(classroom)/curso/aula/actions';
import styles from './ClassroomContent.module.scss';

export function LessonCompleteButton({
  lessonId,
  initialCompleted,
}: {
  lessonId: string;
  initialCompleted: boolean;
}) {
  const router = useRouter();
  const [completed, setCompleted] = useState(initialCompleted);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleToggle() {
    if (loading) return;
    setLoading(true);
    setError(null);
    const nextState = !completed;

    try {
      const res = await toggleLessonProgressAction(lessonId, nextState);
      if (res.ok) {
        setCompleted(nextState);
        router.refresh();
      } else {
        setError(res.error ?? 'No se pudo actualizar el progreso.');
      }
    } catch {
      setError('Error de conexión. Intenta de nuevo.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '0.35rem' }}>
      <button
        type="button"
        onClick={handleToggle}
        disabled={loading}
        className={`${styles.completeBtn} ${
          completed ? styles.completeBtnDone : ''
        }`}
      >
        {loading ? (
          <Loader2 size={15} strokeWidth={2.2} className={styles.spinIcon} />
        ) : completed ? (
          <CheckCircle2 size={16} strokeWidth={2.2} />
        ) : (
          <Circle size={16} strokeWidth={2} />
        )}
        <span>{completed ? 'Clase completada' : 'Marcar como vista'}</span>
      </button>
      {error && (
        <span role="alert" style={{ fontSize: '0.78rem', color: '#f0325a' }}>
          {error}
        </span>
      )}
    </div>
  );
}
