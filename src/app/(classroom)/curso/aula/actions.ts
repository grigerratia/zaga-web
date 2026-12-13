'use server';

import { revalidatePath } from 'next/cache';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { hasCourseAccessById } from '@/lib/auth/guards';
import { isUuid } from '@/lib/security';

export async function toggleLessonProgressAction(
  lessonId: string,
  completed: boolean
) {
  if (!isUuid(lessonId) || typeof completed !== 'boolean') {
    return { ok: false, error: 'Datos inválidos.' };
  }

  const admin = createAdminClient();
  const { data: lesson } = await admin
    .from('lessons')
    .select('id, is_published, modules!inner(course_id)')
    .eq('id', lessonId)
    .maybeSingle();

  if (!lesson) {
    return { ok: false, error: 'Clase no encontrada.' };
  }

  const mod = Array.isArray(lesson.modules) ? lesson.modules[0] : lesson.modules;
  const courseId = mod?.course_id;
  if (!courseId) {
    return { ok: false, error: 'Curso no encontrado.' };
  }

  const access = await hasCourseAccessById(courseId);
  if (!access.allowed || !access.userId || (!access.isSuperadmin && !lesson.is_published)) {
    return { ok: false, error: 'No tienes acceso a esta clase.' };
  }

  const supabase = await createClient();

  if (completed) {
    const { error } = await supabase.from('lesson_progress').upsert(
      {
        user_id: access.userId,
        lesson_id: lessonId,
        completed: true,
        completed_at: new Date().toISOString(),
      },
      { onConflict: 'user_id,lesson_id' }
    );
    if (error) return { ok: false, error: 'No se pudo guardar tu progreso.' };
  } else {
    const { error } = await supabase
      .from('lesson_progress')
      .delete()
      .eq('user_id', access.userId)
      .eq('lesson_id', lessonId);
    if (error) return { ok: false, error: 'No se pudo actualizar tu progreso.' };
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
  if (!isUuid(quizId) || !answers || typeof answers !== 'object' || Array.isArray(answers)) {
    return { ok: false, error: 'Datos de evaluación inválidos.' };
  }

  const admin = createAdminClient();
  const { data: quiz, error: quizErr } = await admin
    .from('quizzes')
    .select('id, passing_score, is_published, modules!inner(course_id)')
    .eq('id', quizId)
    .maybeSingle();

  if (quizErr || !quiz) {
    return { ok: false, error: 'No tienes acceso a esta evaluación.' };
  }

  const mod = Array.isArray(quiz.modules) ? quiz.modules[0] : quiz.modules;
  const courseId = mod?.course_id;
  if (!courseId) {
    return { ok: false, error: 'Evaluación no vinculada a un curso.' };
  }

  const access = await hasCourseAccessById(courseId);
  if (!access.allowed || !access.userId || (!access.isSuperadmin && !quiz.is_published)) {
    return { ok: false, error: 'No tienes acceso a esta evaluación.' };
  }

  const { data: questions, error: qErr } = await admin
    .from('quiz_questions')
    .select('id, question_type, correct_answer, correct_option_index, explanation')
    .eq('quiz_id', quizId);

  if (qErr || !questions || questions.length === 0) {
    return { ok: false, error: 'Esta prueba no tiene preguntas configuradas.' };
  }

  // Sanitizar el mapa de respuestas para guardar solo IDs válidos de la prueba
  const sanitizedAnswers: Record<string, StudentAnswerValue> = {};
  let correctCount = 0;
  const details: QuestionFeedback[] = [];

  for (const q of questions) {
    const rawAns = answers[q.id];
    const expected = q.correct_answer ?? q.correct_option_index;
    let isCorrect = false;

    if (q.question_type === 'single_choice' || q.question_type === 'true_false') {
      if (typeof rawAns === 'number' && Number.isInteger(rawAns)) {
        sanitizedAnswers[q.id] = rawAns;
        isCorrect =
          expected !== null &&
          expected !== undefined &&
          rawAns === Number(expected);
      }
    } else if (q.question_type === 'multiple_choice') {
      const expectedArr = Array.isArray(expected)
        ? [...new Set(expected.map(Number))].sort((a, b) => a - b)
        : [];
      const studentArr = Array.isArray(rawAns)
        ? [...new Set(rawAns.map(Number).filter(Number.isInteger))].sort(
            (a, b) => a - b
          )
        : [];
      sanitizedAnswers[q.id] = studentArr;
      isCorrect =
        expectedArr.length > 0 &&
        expectedArr.length === studentArr.length &&
        expectedArr.every((v, idx) => v === studentArr[idx]);
    } else if (q.question_type === 'fill_blank') {
      const acceptedList = Array.isArray(expected)
        ? expected.map((s) => normalizeText(String(s)))
        : expected !== null && expected !== undefined
          ? [normalizeText(String(expected))]
          : [];
      const trimmedStr = typeof rawAns === 'string' ? rawAns.slice(0, 300) : '';
      sanitizedAnswers[q.id] = trimmedStr;
      const normalizedStudent = normalizeText(trimmedStr);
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
    user_id: access.userId,
    quiz_id: quizId,
    answers: sanitizedAnswers,
    score,
    passed,
  });

  if (saveErr) {
    console.error('[quiz_attempts insert error]:', saveErr);
    return { ok: false, error: 'No se pudo registrar tu intento.' };
  }

  revalidatePath('/curso/aula', 'layout');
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
