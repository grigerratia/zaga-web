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

  async function handleToggle() {
    setLoading(true);
    const nextState = !completed;
    const res = await toggleLessonProgressAction(lessonId, nextState);
    setLoading(false);
    if (res.ok) {
      setCompleted(nextState);
      router.refresh();
    }
  }

  return (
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
  );
}