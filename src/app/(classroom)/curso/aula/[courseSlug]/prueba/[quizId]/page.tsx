import { notFound } from 'next/navigation';
import { Award, CheckCircle2, Clock, FileQuestion } from 'lucide-react';
import { requireCourseAccess } from '@/lib/auth/guards';
import { createAdminClient } from '@/lib/supabase/admin';
import { isUuid } from '@/lib/security';
import {
  QuizRunner,
  type SafeQuizQuestion,
} from '@/components/classroom/QuizRunner';
import styles from '@/components/classroom/ClassroomContent.module.scss';

export default async function ClassroomQuizPage({
  params,
}: {
  params: Promise<{ courseSlug: string; quizId: string }>;
}) {
  const { courseSlug, quizId } = await params;
  if (!isUuid(quizId)) notFound();

  const { supabase, user, course, isSuperadmin } =
    await requireCourseAccess(courseSlug);

  let quizQuery = supabase
    .from('quizzes')
    .select('id, title, description, passing_score, modules!inner(course_id)')
    .eq('id', quizId)
    .eq('modules.course_id', course.id);

  if (!isSuperadmin) {
    quizQuery = quizQuery.eq('is_published', true);
  }

  const admin = createAdminClient();
  const [{ data: quiz }, { data: questions }, { data: attempts }] =
    await Promise.all([
      quizQuery.maybeSingle(),
      admin
        .from('quiz_questions')
        .select('id, question_type, question_text, options, position')
        .eq('quiz_id', quizId)
        .order('position', { ascending: true }),
      supabase
        .from('quiz_attempts')
        .select('score, passed, created_at')
        .eq('user_id', user.id)
        .eq('quiz_id', quizId)
        .order('score', { ascending: false })
        .limit(1),
    ]);

  if (!quiz) notFound();

  const bestAttempt = attempts?.[0];

  return (
    <div className={styles.pageStack}>
      <header className={styles.headerBar}>
        <div className={styles.headerText}>
          <span className={styles.kicker}>Evaluación · ZAGA</span>
          <h1 className={styles.title}>
            {quiz.title}
            <span className={styles.accentDot}>.</span>
          </h1>

          {quiz.description && (
            <p className={styles.subtitle}>{quiz.description}</p>
          )}

          <div className={styles.metaStrip}>
            <span className={styles.metaItem}>
              <Award size={15} strokeWidth={2} />
              Nota mínima: <strong>{quiz.passing_score}%</strong>
            </span>

            {bestAttempt && (
              <span
                className={`${styles.statusPill} ${
                  bestAttempt.passed
                    ? styles.statusPassed
                    : styles.statusPending
                }`}
              >
                {bestAttempt.passed ? (
                  <CheckCircle2 size={13} strokeWidth={2.2} />
                ) : (
                  <Clock size={13} strokeWidth={2.2} />
                )}
                Mejor puntaje: {bestAttempt.score}% ·{' '}
                {bestAttempt.passed ? 'Aprobada' : 'Pendiente'}
              </span>
            )}
          </div>
        </div>
      </header>

      {!questions || questions.length === 0 ? (
        <div className={styles.emptyNotice}>
          <FileQuestion size={18} strokeWidth={2} />
          <span>Esta evaluación aún no tiene preguntas cargadas.</span>
        </div>
      ) : (
        <QuizRunner
          quizId={quiz.id}
          passingScore={quiz.passing_score}
          questions={questions as SafeQuizQuestion[]}
        />
      )}
    </div>
  );
}
