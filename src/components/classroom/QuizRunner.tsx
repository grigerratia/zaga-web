'use client';

import { FormEvent, useState } from 'react';
import { useRouter } from 'next/navigation';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Loader2,
  XCircle,
} from 'lucide-react';
import {
  submitQuizAttemptAction,
  type QuestionFeedback,
  type StudentAnswerValue,
} from '@/app/(classroom)/curso/aula/actions';
import { EASE_ZAGA } from '@/components/motion/MotionPrimitives';
import styles from './ClassroomContent.module.scss';

export interface SafeQuizQuestion {
  id: string;
  question_type: 'single_choice' | 'multiple_choice' | 'true_false' | 'fill_blank';
  question_text: string;
  options: string[];
  position: number;
}

export function QuizRunner({
  quizId,
  passingScore,
  questions,
}: {
  quizId: string;
  passingScore: number;
  questions: SafeQuizQuestion[];
}) {
  const router = useRouter();
  const [answers, setAnswers] = useState<Record<string, StudentAnswerValue>>({});
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{
    score: number;
    passed: boolean;
    correctCount: number;
    totalQuestions: number;
    details: Record<string, QuestionFeedback>;
  } | null>(null);

  function toggleMultiOption(questionId: string, optIdx: number) {
    setResult(null);
    setAnswers((prev) => {
      const current = Array.isArray(prev[questionId])
        ? (prev[questionId] as number[])
        : [];
      const next = current.includes(optIdx)
        ? current.filter((i) => i !== optIdx)
        : [...current, optIdx];
      return { ...prev, [questionId]: next };
    });
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);

    const missing = questions.some((q) => {
      const val = answers[q.id];
      if (q.question_type === 'multiple_choice') {
        return !Array.isArray(val) || val.length === 0;
      }
      if (q.question_type === 'fill_blank') {
        return typeof val !== 'string' || val.trim().length === 0;
      }
      return typeof val !== 'number';
    });

    if (missing) {
      setError('Responde todas las preguntas antes de enviar.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await submitQuizAttemptAction(quizId, answers);

      if (!res.ok) {
        setError(res.error);
        return;
      }

      const detailMap: Record<string, QuestionFeedback> = {};
      for (const d of res.details) {
        detailMap[d.questionId] = d;
      }

      setResult({
        score: res.score,
        passed: res.passed,
        correctCount: res.correctCount,
        totalQuestions: res.totalQuestions,
        details: detailMap,
      });
      router.refresh();
    } catch {
      setError('Error de conexión al calificar tu prueba. Intenta de nuevo.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className={styles.quizForm}>
      <AnimatePresence mode="wait">
        {error ? (
          <motion.div
            key={`err-${error}`}
            className={styles.quizAlert}
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.24, ease: EASE_ZAGA }}
            role="alert"
          >
            <AlertCircle size={17} strokeWidth={2} />
            <span>{error}</span>
          </motion.div>
        ) : result ? (
          <motion.div
            key={`res-${result.score}-${result.correctCount}`}
            className={`${styles.quizAlert} ${
              result.passed ? styles.quizAlertPassed : ''
            }`}
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.28, ease: EASE_ZAGA }}
            role="status"
          >
            {result.passed ? (
              <CheckCircle2 size={18} strokeWidth={2.2} />
            ) : (
              <XCircle size={18} strokeWidth={2.2} />
            )}
            <span>
              <strong>
                {result.passed ? '¡Evaluación aprobada!' : 'Intenta nuevamente'}
              </strong>{' '}
              — Obtuviste {result.score}% ({result.correctCount} de{' '}
              {result.totalQuestions} correctas · mínimo requerido:{' '}
              {passingScore}%).
            </span>
          </motion.div>
        ) : null}
      </AnimatePresence>

      {questions.map((q, idx) => {
        const fb = result?.details[q.id];
        const qNum = String(idx + 1).padStart(2, '0');

        return (
          <article
            key={q.id}
            className={`${styles.questionCard} ${
              fb
                ? fb.isCorrect
                  ? styles.questionCorrect
                  : styles.questionWrong
                : ''
            }`}
          >
            <span className={styles.cornerTL} aria-hidden="true" />
            <span className={styles.cornerBR} aria-hidden="true" />

            <div className={styles.questionHead}>
              <span className={styles.questionNum}>{qNum}</span>
              <h3 className={styles.questionTitle}>{q.question_text}</h3>
            </div>

            {q.question_type === 'multiple_choice' && (
              <p className={styles.questionHint}>
                Selecciona todas las opciones que correspondan.
              </p>
            )}

            {(q.question_type === 'single_choice' ||
              q.question_type === 'true_false') && (
              <div className={styles.optionsStack}>
                {q.options.map((opt, optIdx) => {
                  const selected = answers[q.id] === optIdx;
                  return (
                    <label
                      key={optIdx}
                      className={`${styles.quizOption} ${
                        selected ? styles.quizOptionSelected : ''
                      }`}
                    >
                      <input
                        type="radio"
                        name={`q-${q.id}`}
                        checked={selected}
                        onChange={() => {
                          setResult(null);
                          setAnswers((prev) => ({ ...prev, [q.id]: optIdx }));
                        }}
                      />
                      <span>{opt}</span>
                    </label>
                  );
                })}
              </div>
            )}

            {q.question_type === 'multiple_choice' && (
              <div className={styles.optionsStack}>
                {q.options.map((opt, optIdx) => {
                  const selected =
                    Array.isArray(answers[q.id]) &&
                    (answers[q.id] as number[]).includes(optIdx);
                  return (
                    <label
                      key={optIdx}
                      className={`${styles.quizOption} ${
                        selected ? styles.quizOptionSelected : ''
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={selected}
                        onChange={() => toggleMultiOption(q.id, optIdx)}
                      />
                      <span>{opt}</span>
                    </label>
                  );
                })}
              </div>
            )}

            {q.question_type === 'fill_blank' && (
              <div className={styles.underlineField}>
                <input
                  type="text"
                  placeholder="Escribe tu respuesta aquí..."
                  value={
                    typeof answers[q.id] === 'string'
                      ? (answers[q.id] as string)
                      : ''
                  }
                  onChange={(e) => {
                    setResult(null);
                    setAnswers((prev) => ({ ...prev, [q.id]: e.target.value }));
                  }}
                  className={styles.cleanInput}
                />
              </div>
            )}

            {fb && (
              <div
                className={`${styles.feedbackRow} ${
                  fb.isCorrect ? styles.feedbackCorrect : styles.feedbackWrong
                }`}
              >
                {fb.isCorrect ? (
                  <CheckCircle2 size={15} strokeWidth={2.2} />
                ) : (
                  <XCircle size={15} strokeWidth={2.2} />
                )}
                <span>
                  <strong>{fb.isCorrect ? 'Correcta' : 'Incorrecta'}</strong>
                  {fb.explanation ? ` — ${fb.explanation}` : ''}
                </span>
              </div>
            )}
          </article>
        );
      })}

      <div className={styles.quizSubmitRow}>
        <button
          type="submit"
          disabled={submitting}
          className={styles.quizSubmitBtn}
        >
          {submitting ? (
            <>
              <Loader2 size={15} strokeWidth={2.2} className={styles.spinIcon} />
              Calificando...
            </>
          ) : (
            <>
              {result ? 'Enviar nuevo intento' : 'Enviar respuestas'}
              <ArrowRight size={15} strokeWidth={2.2} />
            </>
          )}
        </button>
      </div>
    </form>
  );
}