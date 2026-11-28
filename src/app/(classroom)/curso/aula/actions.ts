'use server';

import { revalidatePath } from 'next/cache';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';

export async function toggleLessonProgressAction(
  lessonId: string,
  completed: boolean
) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { ok: false, error: 'Sesión expirada.' };

  if (completed) {
    const { error } = await supabase.from('lesson_progress').upsert({
      user_id: user.id,
      lesson_id: lessonId,
      completed: true,
      completed_at: new Date().toISOString(),
    });
    if (error) return { ok: false, error: error.message };
  } else {
    const { error } = await supabase
      .from('lesson_progress')
      .delete()
      .eq('user_id', user.id)
      .eq('lesson_id', lessonId);
    if (error) return { ok: false, error: error.message };
  }

  revalidatePath('/curso/aula', 'layout');
  return { ok: true };
}

export type StudentAnswerValue = number | number[] | string;

export interface QuestionFeedback {
  questionId: string;
  isCorrect: boolean;
  explanation: string | null;
}

function normalizeText(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, ' ');
}

export async function submitQuizAttemptAction(
  quizId: string,
  answers: Record<string, StudentAnswerValue>
): Promise<
  | {
      ok: true;
      score: number;
      passed: boolean;
      correctCount: number;
      totalQuestions: number;
      passingScore: number;
      details: QuestionFeedback[];
    }
  | { ok: false; error: string }
> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { ok: false, error: 'No autenticado.' };

  const { data: quiz, error: quizErr } = await supabase
    .from('quizzes')
    .select('id, passing_score')
    .eq('id', quizId)
    .single();

  if (quizErr || !quiz) {
    return { ok: false, error: 'No tienes acceso a esta evaluación.' };
  }

  const admin = createAdminClient();
  const { data: questions, error: qErr } = await admin
    .from('quiz_questions')
    .select('id, question_type, correct_answer, correct_option_index, explanation')
    .eq('quiz_id', quizId);

  if (qErr || !questions || questions.length === 0) {
    return { ok: false, error: 'Esta prueba no tiene preguntas configuradas.' };
  }

  let correctCount = 0;
  const details: QuestionFeedback[] = [];

  for (const q of questions) {
    const studentAns = answers[q.id];
    const expected = q.correct_answer ?? q.correct_option_index;
    let isCorrect = false;

    if (q.question_type === 'single_choice' || q.question_type === 'true_false') {
      isCorrect = typeof studentAns === 'number' && studentAns === Number(expected);
    } else if (q.question_type === 'multiple_choice') {
      const expectedArr = Array.isArray(expected)
        ? [...new Set(expected.map(Number))].sort((a, b) => a - b)
        : [];
      const studentArr = Array.isArray(studentAns)
        ? [...new Set(studentAns.map(Number))].sort((a, b) => a - b)
        : [];
      isCorrect =
        expectedArr.length > 0 &&
        expectedArr.length === studentArr.length &&
        expectedArr.every((v, idx) => v === studentArr[idx]);
    } else if (q.question_type === 'fill_blank') {
      const acceptedList = Array.isArray(expected)
        ? expected.map((s) => normalizeText(String(s)))
        : [normalizeText(String(expected ?? ''))];
      const normalizedStudent =
        typeof studentAns === 'string' ? normalizeText(studentAns) : '';
      isCorrect =
        normalizedStudent.length > 0 && acceptedList.includes(normalizedStudent);
    }

    if (isCorrect) correctCount++;
    details.push({
      questionId: q.id,
      isCorrect,
      explanation: q.explanation ?? null,
    });
  }

  const score = Math.round((correctCount / questions.length) * 100);
  const passed = score >= quiz.passing_score;

  const { error: saveErr } = await admin.from('quiz_attempts').insert({
    user_id: user.id,
    quiz_id: quizId,
    answers,
    score,
    passed,
  });

  if (saveErr) return { ok: false, error: saveErr.message };

  revalidatePath(`/curso/aula/prueba/${quizId}`);
  return {
    ok: true,
    score,
    passed,
    correctCount,
    totalQuestions: questions.length,
    passingScore: quiz.passing_score,
    details,
  };
}