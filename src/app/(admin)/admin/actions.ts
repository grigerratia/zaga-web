'use server';

import { revalidatePath } from 'next/cache';
import { requireSuperadmin } from '@/lib/auth/guards';
import {
  ALL_ADMIN_PERMISSIONS,
  resolveAdminAccess,
  type AdminPermission,
} from '@/lib/auth/permissions';
import { createAdminClient } from '@/lib/supabase/admin';
import {
  deleteBunnyVideo,
  getBunnyVideoDetails,
  getSignedEmbedUrl,
  listBunnyVideos,
  type BunnyLibraryVideo,
} from '@/lib/bunny/stream';
import {
  sendAdminInviteEmail,
  sendClassroomAccessEmail,
  sendCourseUnlockedEmail,
} from '@/lib/email/resend';
import { getSafeSiteUrl, isUuid } from '@/lib/security';
import {
  adminInviteSchema,
  courseSchema,
  enrollmentStatusSchema,
  leadStatusSchema,
  lessonSchema,
  moduleSchema,
  quizQuestionSchema,
  quizSchema,
  reorderSchema,
  siteSettingsSchema,
  updateAdminPermissionsSchema,
  updateModuleSchema,
  updateQuizSchema,
} from '@/lib/validators/admin';

type ActionResult<T = undefined> =
  | { ok: true; data?: T; message?: string }
  | { ok: false; error: string };

async function deleteBunnyVideosIfUnreferenced(
  supabase: Awaited<ReturnType<typeof requireSuperadmin>>['supabase'],
  videoIds: Array<string | null | undefined>
) {
  const uniqueIds = Array.from(
    new Set(videoIds.filter((vid): vid is string => Boolean(vid && isUuid(vid))))
  );
  if (uniqueIds.length === 0) return;

  await Promise.allSettled(
    uniqueIds.map(async (vid) => {
      const { count } = await supabase
        .from('lessons')
        .select('id', { count: 'exact', head: true })
        .eq('bunny_video_id', vid);
      if ((count ?? 0) === 0) {
        await deleteBunnyVideo(vid);
      }
    })
  );
}

// ============================================================
// 1. CURSOS (Precios, fecha límite y datos editables)
// ============================================================
export async function upsertCourseAction(
  input: unknown
): Promise<ActionResult<{ id: string }>> {
  try {
    const { supabase } = await requireSuperadmin('courses');
    const parsed = courseSchema.safeParse(input);
    if (!parsed.success) {
      return { ok: false, error: parsed.error.issues[0]?.message ?? 'Datos inválidos' };
    }

    const { id, launch_deadline, ...rest } = parsed.data;
    const payload = {
      ...rest,
      launch_deadline: launch_deadline ? new Date(launch_deadline).toISOString() : null,
    };

    const query = id
      ? supabase.from('courses').update(payload).eq('id', id).select('id, slug').single()
      : supabase.from('courses').insert(payload).select('id, slug').single();

    const { data, error } = await query;
    if (error) return { ok: false, error: error.message };

    revalidatePath('/admin/cursos');
    revalidatePath('/curso');
    revalidatePath(`/curso/${data.slug}`);
    revalidatePath('/curso/aula', 'layout');
    revalidatePath('/');
    return { ok: true, data: { id: data.id }, message: 'Curso guardado correctamente.' };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Error inesperado' };
  }
}

export async function deleteCourseAction(courseId: string): Promise<ActionResult> {
  try {
    const { supabase } = await requireSuperadmin('courses');
    if (!isUuid(courseId)) {
      return { ok: false, error: 'Curso inválido.' };
    }

    const { data: lessons } = await supabase
      .from('lessons')
      .select('bunny_video_id, modules!inner(course_id)')
      .eq('modules.course_id', courseId);

    const { error } = await supabase.from('courses').delete().eq('id', courseId);
    if (error) return { ok: false, error: error.message };

    await deleteBunnyVideosIfUnreferenced(
      supabase,
      (lessons ?? []).map((l) => l.bunny_video_id)
    );

    revalidatePath('/admin/cursos');
    revalidatePath('/curso', 'layout');
    revalidatePath('/curso/aula', 'layout');
    revalidatePath('/');
    return { ok: true, message: 'Curso eliminado.' };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Error inesperado' };
  }
}

export async function toggleCoursePublishedAction(
  courseId: string,
  isPublished: boolean
): Promise<ActionResult> {
  try {
    const { supabase } = await requireSuperadmin('courses');
    if (!isUuid(courseId) || typeof isPublished !== 'boolean') {
      return { ok: false, error: 'Datos de curso inválidos.' };
    }

    const { data, error } = await supabase
      .from('courses')
      .update({ is_published: isPublished })
      .eq('id', courseId)
      .select('slug')
      .single();

    if (error) return { ok: false, error: error.message };

    revalidatePath('/admin/cursos');
    revalidatePath('/curso');
    if (data?.slug) revalidatePath(`/curso/${data.slug}`);
    revalidatePath('/curso/aula', 'layout');
    revalidatePath('/');
    revalidatePath('/sitemap.xml');

    return {
      ok: true,
      message: isPublished
        ? 'Curso activado y visible en la web.'
        : 'Curso desactivado (oculto en la web pública).',
    };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Error inesperado' };
  }
}

// ============================================================
// 2. MÓDULOS
// ============================================================
export async function createModuleAction(input: unknown): Promise<ActionResult> {
  try {
    const { supabase } = await requireSuperadmin('courses');
    const parsed = moduleSchema.safeParse(input);
    if (!parsed.success) {
      return { ok: false, error: parsed.error.issues[0]?.message ?? 'Datos inválidos' };
    }

    const { error } = await supabase.from('modules').insert(parsed.data);
    if (error) return { ok: false, error: error.message };

    revalidatePath('/admin/cursos');
    revalidatePath('/curso', 'layout');
    revalidatePath('/curso/aula', 'layout');
    revalidatePath('/');
    return { ok: true, message: 'Módulo creado.' };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Error inesperado' };
  }
}

export async function updateModuleAction(input: unknown): Promise<ActionResult> {
  try {
    const { supabase } = await requireSuperadmin('courses');
    const parsed = updateModuleSchema.safeParse(input);
    if (!parsed.success) {
      return { ok: false, error: parsed.error.issues[0]?.message ?? 'Datos inválidos' };
    }

    const { error } = await supabase
      .from('modules')
      .update({ title: parsed.data.title })
      .eq('id', parsed.data.id);

    if (error) return { ok: false, error: error.message };

    revalidatePath('/admin/cursos');
    revalidatePath('/curso', 'layout');
    revalidatePath('/curso/aula', 'layout');
    revalidatePath('/');
    return { ok: true, message: 'Módulo actualizado.' };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Error inesperado' };
  }
}

export async function reorderModulesAction(input: unknown): Promise<ActionResult> {
  try {
    const { supabase } = await requireSuperadmin('courses');
    const parsed = reorderSchema.safeParse(input);
    if (!parsed.success) {
      return { ok: false, error: 'Orden de módulos inválido.' };
    }

    const { parent_id, ordered_ids } = parsed.data;
    const results = await Promise.all(
      ordered_ids.map((id, idx) =>
        supabase
          .from('modules')
          .update({ position: idx + 1 })
          .eq('id', id)
          .eq('course_id', parent_id)
      )
    );

    const failed = results.find((r) => r.error);
    if (failed?.error) return { ok: false, error: failed.error.message };

    revalidatePath('/admin/cursos');
    revalidatePath('/curso', 'layout');
    revalidatePath('/curso/aula', 'layout');
    revalidatePath('/');
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Error inesperado' };
  }
}

export async function deleteModuleAction(moduleId: string): Promise<ActionResult> {
  try {
    const { supabase } = await requireSuperadmin('courses');
    if (!isUuid(moduleId)) {
      return { ok: false, error: 'Módulo inválido.' };
    }

    // Obtener IDs de video antes de eliminar en BD, pero borrar en Bunny SOLO tras éxito en BD
    const { data: lessons } = await supabase
      .from('lessons')
      .select('bunny_video_id')
      .eq('module_id', moduleId);

    const { error } = await supabase.from('modules').delete().eq('id', moduleId);
    if (error) return { ok: false, error: error.message };

    await deleteBunnyVideosIfUnreferenced(
      supabase,
      (lessons ?? []).map((l) => l.bunny_video_id)
    );

    revalidatePath('/admin/cursos');
    revalidatePath('/curso', 'layout');
    revalidatePath('/curso/aula', 'layout');
    revalidatePath('/');
    return { ok: true, message: 'Módulo eliminado.' };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Error inesperado' };
  }
}

// ============================================================
// 3. CLASES / LECCIONES (Video Bunny + Canva + Notion + Tarea)
// ============================================================
export async function upsertLessonAction(input: unknown): Promise<ActionResult> {
  try {
    const { supabase } = await requireSuperadmin('courses');
    const parsed = lessonSchema.safeParse(input);
    if (!parsed.success) {
      return { ok: false, error: parsed.error.issues[0]?.message ?? 'Datos inválidos' };
    }

    const { id, ...rest } = parsed.data;
    const newVideoId = rest.bunny_video_id || null;
    let oldVideoId: string | null = null;

    if (id) {
      const { data: prev } = await supabase
        .from('lessons')
        .select('bunny_video_id')
        .eq('id', id)
        .single();

      if (prev?.bunny_video_id && prev.bunny_video_id !== newVideoId) {
        oldVideoId = prev.bunny_video_id;
      }
    }

    const payload = {
      ...rest,
      bunny_video_id: newVideoId,
      canva_template_url: rest.canva_template_url || null,
      notion_template_url: rest.notion_template_url || null,
      extra_resource_url: rest.extra_resource_url || null,
    };

    const { error } = id
      ? await supabase.from('lessons').update(payload).eq('id', id)
      : await supabase.from('lessons').insert(payload);

    if (error) return { ok: false, error: error.message };

    // Borrar el video anterior en Bunny únicamente si ninguna otra clase lo referencia
    if (oldVideoId && isUuid(oldVideoId)) {
      await deleteBunnyVideosIfUnreferenced(supabase, [oldVideoId]);
    }

    revalidatePath('/admin/cursos');
    revalidatePath('/curso/aula', 'layout');
    return { ok: true, message: 'Clase guardada.' };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Error inesperado' };
  }
}

export async function reorderLessonsAction(input: unknown): Promise<ActionResult> {
  try {
    const { supabase } = await requireSuperadmin('courses');
    const parsed = reorderSchema.safeParse(input);
    if (!parsed.success) {
      return { ok: false, error: 'Orden de clases inválido.' };
    }

    const { parent_id, ordered_ids } = parsed.data;
    const results = await Promise.all(
      ordered_ids.map((id, idx) =>
        supabase
          .from('lessons')
          .update({ position: idx + 1 })
          .eq('id', id)
          .eq('module_id', parent_id)
      )
    );

    const failed = results.find((r) => r.error);
    if (failed?.error) return { ok: false, error: failed.error.message };

    revalidatePath('/admin/cursos');
    revalidatePath('/curso/aula', 'layout');
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Error inesperado' };
  }
}

export async function listBunnyVideosAction(): Promise<
  ActionResult<BunnyLibraryVideo[]>
> {
  try {
    await requireSuperadmin('courses');
    const videos = await listBunnyVideos();
    return { ok: true, data: videos };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error
          ? err.message
          : 'No se pudo consultar la biblioteca de Bunny.',
    };
  }
}

export async function getBunnyVideoPreviewAction(videoId: string): Promise<
  ActionResult<{ embedUrl: string | null; video: BunnyLibraryVideo | null }>
> {
  try {
    await requireSuperadmin('courses');
    if (!isUuid(videoId)) {
      return { ok: false, error: 'Identificador de video inválido.' };
    }
    const video = await getBunnyVideoDetails(videoId);
    return {
      ok: true,
      data: {
        embedUrl: getSignedEmbedUrl(videoId),
        video,
      },
    };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error
          ? err.message
          : 'No se pudo cargar la vista previa del video.',
    };
  }
}

export async function cleanupBunnyVideoAction(videoId: string): Promise<void> {
  if (!videoId || !isUuid(videoId)) return;
  try {
    const { supabase } = await requireSuperadmin('courses');
    await deleteBunnyVideosIfUnreferenced(supabase, [videoId]);
  } catch {
    // Silencioso para no interrumpir la experiencia si el video ya fue borrado
  }
}

export async function deleteLessonAction(lessonId: string): Promise<ActionResult> {
  try {
    const { supabase } = await requireSuperadmin('courses');
    if (!isUuid(lessonId)) {
      return { ok: false, error: 'Clase inválida.' };
    }

    const { data: existing } = await supabase
      .from('lessons')
      .select('bunny_video_id')
      .eq('id', lessonId)
      .single();

    const { error } = await supabase.from('lessons').delete().eq('id', lessonId);
    if (error) return { ok: false, error: error.message };

    if (existing?.bunny_video_id) {
      await deleteBunnyVideosIfUnreferenced(supabase, [existing.bunny_video_id]);
    }

    revalidatePath('/admin/cursos');
    revalidatePath('/curso/aula', 'layout');
    return { ok: true, message: 'Clase eliminada.' };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Error inesperado' };
  }
}

// ============================================================
// 4. PRUEBAS / EVALUACIONES Y PREGUNTAS MULTITIPO
// ============================================================
export async function createQuizAction(
  input: unknown
): Promise<ActionResult<{ id: string }>> {
  try {
    const { supabase } = await requireSuperadmin('courses');
    const parsed = quizSchema.safeParse(input);
    if (!parsed.success) {
      return { ok: false, error: parsed.error.issues[0]?.message ?? 'Datos inválidos' };
    }

    const { data, error } = await supabase
      .from('quizzes')
      .insert(parsed.data)
      .select('id')
      .single();

    if (error) return { ok: false, error: error.message };

    revalidatePath('/admin/cursos');
    revalidatePath('/curso/aula', 'layout');
    return { ok: true, data: { id: data.id }, message: 'Prueba creada.' };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Error inesperado' };
  }
}

export async function updateQuizAction(input: unknown): Promise<ActionResult> {
  try {
    const { supabase } = await requireSuperadmin('courses');
    const parsed = updateQuizSchema.safeParse(input);
    if (!parsed.success) {
      return { ok: false, error: parsed.error.issues[0]?.message ?? 'Datos inválidos' };
    }

    const { id, ...rest } = parsed.data;
    const { error } = await supabase.from('quizzes').update(rest).eq('id', id);
    if (error) return { ok: false, error: error.message };

    revalidatePath('/admin/cursos');
    revalidatePath('/curso/aula', 'layout');
    return { ok: true, message: 'Prueba actualizada.' };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Error inesperado' };
  }
}

export async function deleteQuizAction(quizId: string): Promise<ActionResult> {
  try {
    const { supabase } = await requireSuperadmin('courses');
    if (!isUuid(quizId)) {
      return { ok: false, error: 'Prueba inválida.' };
    }

    const { error } = await supabase.from('quizzes').delete().eq('id', quizId);
    if (error) return { ok: false, error: error.message };

    revalidatePath('/admin/cursos');
    revalidatePath('/curso/aula', 'layout');
    return { ok: true, message: 'Prueba eliminada.' };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Error inesperado' };
  }
}

export async function upsertQuizQuestionAction(
  input: unknown
): Promise<ActionResult> {
  try {
    const { supabase } = await requireSuperadmin('courses');
    const parsed = quizQuestionSchema.safeParse(input);
    if (!parsed.success) {
      return { ok: false, error: parsed.error.issues[0]?.message ?? 'Datos inválidos' };
    }

    const q = parsed.data;

    if (q.question_type === 'single_choice' && q.correct_answer >= q.options.length) {
      return { ok: false, error: 'La respuesta correcta está fuera de rango.' };
    }
    if (
      q.question_type === 'multiple_choice' &&
      q.correct_answer.some((idx) => idx >= q.options.length)
    ) {
      return { ok: false, error: 'Alguna opción marcada está fuera de rango.' };
    }

    const legacyIndex =
      q.question_type === 'single_choice' || q.question_type === 'true_false'
        ? q.correct_answer
        : null;

    const payload = {
      quiz_id: q.quiz_id,
      question_type: q.question_type,
      question_text: q.question_text,
      options: q.options,
      correct_answer: q.correct_answer,
      correct_option_index: legacyIndex,
      explanation: q.explanation || null,
      position: q.position,
    };

    const { error } = q.id
      ? await supabase.from('quiz_questions').update(payload).eq('id', q.id)
      : await supabase.from('quiz_questions').insert(payload);

    if (error) return { ok: false, error: error.message };

    revalidatePath('/admin/cursos');
    revalidatePath('/curso/aula', 'layout');
    return {
      ok: true,
      message: q.id ? 'Pregunta actualizada.' : 'Pregunta agregada.',
    };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Error inesperado' };
  }
}

export async function addQuizQuestionAction(input: unknown): Promise<ActionResult> {
  return upsertQuizQuestionAction(input);
}

export async function duplicateQuizQuestionAction(
  questionId: string
): Promise<ActionResult> {
  try {
    const { supabase } = await requireSuperadmin('courses');
    if (!isUuid(questionId)) {
      return { ok: false, error: 'Pregunta inválida.' };
    }

    const { data: source, error: fetchError } = await supabase
      .from('quiz_questions')
      .select('*')
      .eq('id', questionId)
      .single();

    if (fetchError || !source) {
      return { ok: false, error: 'Pregunta no encontrada.' };
    }

    const { data: lastRow } = await supabase
      .from('quiz_questions')
      .select('position')
      .eq('quiz_id', source.quiz_id)
      .order('position', { ascending: false })
      .limit(1)
      .maybeSingle();

    const nextPos = (lastRow?.position ?? 0) + 1;

    const { error } = await supabase.from('quiz_questions').insert({
      quiz_id: source.quiz_id,
      question_type: source.question_type,
      question_text: `${source.question_text} (copia)`,
      options: source.options,
      correct_answer: source.correct_answer,
      correct_option_index: source.correct_option_index,
      explanation: source.explanation,
      position: nextPos,
    });

    if (error) return { ok: false, error: error.message };

    revalidatePath('/admin/cursos');
    revalidatePath('/curso/aula', 'layout');
    return { ok: true, message: 'Pregunta duplicada.' };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Error inesperado' };
  }
}

export async function reorderQuizQuestionsAction(
  input: unknown
): Promise<ActionResult> {
  try {
    const { supabase } = await requireSuperadmin('courses');
    const parsed = reorderSchema.safeParse(input);
    if (!parsed.success) {
      return { ok: false, error: 'Orden de preguntas inválido.' };
    }

    const { parent_id, ordered_ids } = parsed.data;
    const results = await Promise.all(
      ordered_ids.map((id, idx) =>
        supabase
          .from('quiz_questions')
          .update({ position: idx + 1 })
          .eq('id', id)
          .eq('quiz_id', parent_id)
      )
    );

    const failed = results.find((r) => r.error);
    if (failed?.error) return { ok: false, error: failed.error.message };

    revalidatePath('/admin/cursos');
    revalidatePath('/curso/aula', 'layout');
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Error inesperado' };
  }
}

export async function deleteQuizQuestionAction(questionId: string): Promise<ActionResult> {
  try {
    const { supabase } = await requireSuperadmin('courses');
    if (!isUuid(questionId)) {
      return { ok: false, error: 'Pregunta inválida.' };
    }

    const { error } = await supabase.from('quiz_questions').delete().eq('id', questionId);
    if (error) return { ok: false, error: error.message };

    revalidatePath('/admin/cursos');
    revalidatePath('/curso/aula', 'layout');
    return { ok: true, message: 'Pregunta eliminada.' };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Error inesperado' };
  }
}

// ============================================================
// 5. ALUMNOS: CAMBIO DE ESTADO + ENVÍO / REENVÍO DE ACCESO
// ============================================================
async function provisionAndSendAccess(
  enrollmentId: string,
  options: { forcePasswordLink?: boolean } = {}
): Promise<
  | { ok: true; accessLink?: string; email: string; existingAccount: boolean }
  | { ok: false; error: string }
> {
  const admin = createAdminClient();

  const { data: enrollment, error: fetchError } = await admin
    .from('enrollments')
    .select('*, courses(title, slug)')
    .eq('id', enrollmentId)
    .single();

  if (fetchError || !enrollment) {
    return { ok: false, error: 'Inscripción no encontrada.' };
  }

  let linkedUserId: string | null = enrollment.user_id;
  let existingAccount = Boolean(linkedUserId);

  // 1. Vincular cuenta existente o crear cuenta nueva en Supabase Auth
  if (!linkedUserId) {
    const { data: existingProfile } = await admin
      .from('profiles')
      .select('id')
      .ilike('email', enrollment.email)
      .limit(1)
      .maybeSingle();

    if (existingProfile) {
      linkedUserId = existingProfile.id;
      existingAccount = true;
    } else {
      const { data: created, error: createUserError } =
        await admin.auth.admin.createUser({
          email: enrollment.email,
          email_confirm: true,
          user_metadata: { full_name: enrollment.full_name },
        });

      if (createUserError || !created.user) {
        return {
          ok: false,
          error: `Error creando cuenta del alumno: ${createUserError?.message ?? 'Error desconocido'}`,
        };
      }
      linkedUserId = created.user.id;
      existingAccount = false;
    }

    await admin
      .from('enrollments')
      .update({ user_id: linkedUserId })
      .eq('id', enrollmentId);
  }

  const course = Array.isArray(enrollment.courses)
    ? enrollment.courses[0]
    : enrollment.courses;
  const courseTitle = course?.title ?? 'Curso ZAGA';
  const courseSlug = course?.slug;
  const siteUrl = getSafeSiteUrl();

  // Si el alumno YA tenía cuenta previa (ej. compró un 2.º curso) y no se forzó recuperación,
  // notificamos el desbloqueo directo sin forzarle cambio de contraseña.
  if (existingAccount && !options.forcePasswordLink) {
    const courseUrl = courseSlug
      ? `${siteUrl}/curso/aula/${courseSlug}`
      : `${siteUrl}/curso/aula`;

    await sendCourseUnlockedEmail({
      to: enrollment.email,
      fullName: enrollment.full_name,
      courseTitle,
      courseUrl,
    });

    await admin
      .from('enrollments')
      .update({ activated_at: new Date().toISOString() })
      .eq('id', enrollmentId);

    return { ok: true, email: enrollment.email, existingAccount: true };
  }

  // 2. Cuenta nueva o reenvío manual: generar enlace seguro basado en token_hash
  const { data: linkData, error: linkError } =
    await admin.auth.admin.generateLink({
      type: 'recovery',
      email: enrollment.email,
    });

  const tokenHash = linkData?.properties?.hashed_token;
  if (linkError || !tokenHash) {
    return {
      ok: false,
      error: `No se pudo generar el enlace de acceso: ${linkError?.message ?? ''}`,
    };
  }

  const accessLink = `${siteUrl}/auth/confirm?token_hash=${encodeURIComponent(
    tokenHash
  )}&type=recovery&next=/actualizar-clave`;

  // 3. Enviar correo ANTES de marcar activated_at
  await sendClassroomAccessEmail({
    to: enrollment.email,
    fullName: enrollment.full_name,
    courseTitle,
    accessLink,
  });

  // 4. Solo si el correo salió bien, guardar activated_at
  await admin
    .from('enrollments')
    .update({ activated_at: new Date().toISOString() })
    .eq('id', enrollmentId);

  return { ok: true, accessLink, email: enrollment.email, existingAccount };
}

export async function updateEnrollmentStatusAction(
  input: unknown
): Promise<ActionResult<{ accessLink?: string }>> {
  try {
    await requireSuperadmin('students');
    const parsed = enrollmentStatusSchema.safeParse(input);
    if (!parsed.success) {
      return {
        ok: false,
        error: parsed.error.issues[0]?.message ?? 'Datos inválidos',
      };
    }

    const admin = createAdminClient();
    const { enrollment_id, status, payment_method, payment_reference, notes } =
      parsed.data;

    const { data: current, error: fetchErr } = await admin
      .from('enrollments')
      .select('id, status, activated_at, payment_method, payment_reference, notes')
      .eq('id', enrollment_id)
      .single();

    if (fetchErr || !current) {
      return { ok: false, error: 'Inscripción no encontrada.' };
    }

    const shouldProvision =
      (status === 'paid' || status === 'active') && !current.activated_at;

    // Actualizar estado y metadatos de pago
    const { error: updateError } = await admin
      .from('enrollments')
      .update({
        status,
        payment_method: payment_method ?? current.payment_method,
        payment_reference: payment_reference ?? current.payment_reference,
        notes: notes ?? current.notes,
      })
      .eq('id', enrollment_id);

    if (updateError) return { ok: false, error: updateError.message };

    if (shouldProvision) {
      const accessRes = await provisionAndSendAccess(enrollment_id);
      if (!accessRes.ok) {
        // Revertir estado si el aprovisionamiento/envío falló para evitar inconsistencias
        await admin
          .from('enrollments')
          .update({ status: current.status })
          .eq('id', enrollment_id);
        return { ok: false, error: accessRes.error };
      }

      revalidatePath('/admin/alumnos');
      revalidatePath('/admin');
      return {
        ok: true,
        data: accessRes.accessLink ? { accessLink: accessRes.accessLink } : undefined,
        message: accessRes.existingAccount
          ? `Curso desbloqueado en la cuenta existente de ${accessRes.email} y notificación enviada.`
          : `Pago aprobado y correo de activación enviado a ${accessRes.email}.`,
      };
    }

    revalidatePath('/admin/alumnos');
    revalidatePath('/admin');
    return { ok: true, message: 'Estado actualizado correctamente.' };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Error inesperado',
    };
  }
}

export async function resendStudentAccessAction(
  enrollmentId: string
): Promise<ActionResult<{ accessLink?: string }>> {
  try {
    await requireSuperadmin('students');
    if (!isUuid(enrollmentId)) {
      return { ok: false, error: 'Inscripción inválida.' };
    }

    const admin = createAdminClient();
    const { data: enrollment } = await admin
      .from('enrollments')
      .select('status')
      .eq('id', enrollmentId)
      .single();

    if (
      !enrollment ||
      (enrollment.status !== 'paid' && enrollment.status !== 'active')
    ) {
      return {
        ok: false,
        error:
          'Solo puedes reenviar acceso a inscripciones en estado Pagado o Activo.',
      };
    }

    const res = await provisionAndSendAccess(enrollmentId, {
      forcePasswordLink: true,
    });
    if (!res.ok) return { ok: false, error: res.error };

    revalidatePath('/admin/alumnos');
    return {
      ok: true,
      data: res.accessLink ? { accessLink: res.accessLink } : undefined,
      message: `Correo de acceso reenviado para ${res.email}.`,
    };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Error reenviando acceso',
    };
  }
}

export async function deleteEnrollmentAction(
  enrollmentId: string
): Promise<ActionResult> {
  try {
    await requireSuperadmin('students');
    if (!isUuid(enrollmentId)) {
      return { ok: false, error: 'Inscripción inválida.' };
    }

    const admin = createAdminClient();
    const { error } = await admin
      .from('enrollments')
      .delete()
      .eq('id', enrollmentId);

    if (error) return { ok: false, error: error.message };

    revalidatePath('/admin/alumnos');
    revalidatePath('/admin');
    revalidatePath('/curso/aula', 'layout');
    return { ok: true, message: 'Inscripción eliminada.' };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Error eliminando inscripción',
    };
  }
}

// ============================================================
// 6. CONFIGURACIÓN GLOBAL Y LEADS DE CONTACTO
// ============================================================
export async function updateSiteSettingsAction(input: unknown): Promise<ActionResult> {
  try {
    const { supabase } = await requireSuperadmin('settings');
    const parsed = siteSettingsSchema.safeParse(input);
    if (!parsed.success) {
      return { ok: false, error: parsed.error.issues[0]?.message ?? 'Datos inválidos' };
    }

    const { error } = await supabase
      .from('site_settings')
      .update(parsed.data)
      .eq('id', 1);

    if (error) return { ok: false, error: error.message };

    revalidatePath('/admin/configuracion');
    revalidatePath('/curso', 'layout');
    revalidatePath('/contacto');
    revalidatePath('/');
    return { ok: true, message: 'Configuración actualizada.' };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Error inesperado' };
  }
}

export async function updateLeadStatusAction(
  leadId: string,
  status: 'new' | 'contacted' | 'closed'
): Promise<ActionResult> {
  try {
    const { supabase } = await requireSuperadmin('messages');
    const parsed = leadStatusSchema.safeParse({ lead_id: leadId, status });
    if (!parsed.success) {
      return { ok: false, error: 'Datos del contacto inválidos.' };
    }

    const { error } = await supabase
      .from('contact_leads')
      .update({ status: parsed.data.status })
      .eq('id', parsed.data.lead_id);

    if (error) return { ok: false, error: error.message };

    revalidatePath('/admin/mensajes');
    revalidatePath('/admin');
    return { ok: true, message: 'Estado del contacto actualizado.' };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Error inesperado' };
  }
}

export async function deleteLeadAction(leadId: string): Promise<ActionResult> {
  try {
    const { supabase } = await requireSuperadmin('messages');
    if (!isUuid(leadId)) {
      return { ok: false, error: 'Mensaje inválido.' };
    }

    const { error } = await supabase
      .from('contact_leads')
      .delete()
      .eq('id', leadId);

    if (error) return { ok: false, error: error.message };

    revalidatePath('/admin/mensajes');
    revalidatePath('/admin');
    return { ok: true, message: 'Mensaje eliminado.' };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Error eliminando mensaje',
    };
  }
}

// ============================================================
// 7. EQUIPO ADMINISTRADOR Y PERMISOS (Master / Permiso 'team')
// ============================================================
function sanitizeDelegatedPermissions(
  requested: AdminPermission[],
  callerIsMaster: boolean
): AdminPermission[] {
  const unique = Array.from(new Set(requested)).filter((p) =>
    ALL_ADMIN_PERMISSIONS.includes(p)
  );
  return callerIsMaster ? unique : unique.filter((p) => p !== 'team');
}

async function generateAdminPasswordSetupLink(
  admin: ReturnType<typeof createAdminClient>,
  email: string,
  siteUrl: string
): Promise<string> {
  const { data: linkData, error: linkErr } = await admin.auth.admin.generateLink(
    {
      type: 'recovery',
      email,
    }
  );
  const tokenHash = linkData?.properties?.hashed_token;
  if (linkErr || !tokenHash) {
    throw new Error(
      `No se pudo generar el enlace de activación: ${linkErr?.message ?? ''}`
    );
  }
  return `${siteUrl}/auth/confirm?token_hash=${encodeURIComponent(
    tokenHash
  )}&type=recovery&next=/actualizar-clave`;
}

export async function inviteAdminAction(input: unknown): Promise<ActionResult> {
  try {
    const { isMaster: callerIsMaster } = await requireSuperadmin('team');
    const parsed = adminInviteSchema.safeParse(input);
    if (!parsed.success) {
      return { ok: false, error: parsed.error.issues[0]?.message ?? 'Datos inválidos' };
    }

    const email = parsed.data.email.toLowerCase();
    const fullName = parsed.data.full_name;
    const finalPermissions = sanitizeDelegatedPermissions(
      parsed.data.permissions,
      callerIsMaster
    );
    if (finalPermissions.length === 0) {
      return { ok: false, error: 'Selecciona al menos un módulo permitido.' };
    }

    const admin = createAdminClient();
    const siteUrl = getSafeSiteUrl();

    const { data: existingProfile } = await admin
      .from('profiles')
      .select('id, full_name, role')
      .ilike('email', email)
      .limit(1)
      .maybeSingle();

    let loginUrl = `${siteUrl}/login?next=/admin`;
    let needsPasswordSetup = false;

    if (existingProfile) {
      const { data: targetUserRes, error: targetUserErr } =
        await admin.auth.admin.getUserById(existingProfile.id);

      if (targetUserErr || !targetUserRes?.user) {
        return { ok: false, error: 'No se pudo verificar la cuenta existente.' };
      }

      const targetAccess = resolveAdminAccess(
        targetUserRes.user,
        existingProfile.role
      );
      if (targetAccess.isMaster) {
        return {
          ok: false,
          error: 'No puedes modificar los permisos del usuario Master.',
        };
      }

      if (!callerIsMaster && targetAccess.permissions.includes('team')) {
        return {
          ok: false,
          error: 'Solo el usuario Master puede modificar este administrador.',
        };
      }

      const { error: updateErr } = await admin
        .from('profiles')
        .update({
          role: 'superadmin',
          ...(existingProfile.full_name?.trim() ? {} : { full_name: fullName }),
        })
        .eq('id', existingProfile.id);

      if (updateErr) {
        return { ok: false, error: updateErr.message };
      }

      const prevMeta = (targetUserRes.user.app_metadata ?? {}) as Record<
        string,
        unknown
      >;
      const { error: metaErr } = await admin.auth.admin.updateUserById(
        existingProfile.id,
        {
          app_metadata: {
            ...prevMeta,
            zaga_is_master: false,
            zaga_admin_permissions: finalPermissions,
          },
        }
      );

      if (metaErr) {
        return { ok: false, error: metaErr.message };
      }

      // Si nunca inició sesión (o viene de una invitación previa fallida), enviar link válido con token_hash
      if (!targetUserRes.user.last_sign_in_at) {
        loginUrl = await generateAdminPasswordSetupLink(admin, email, siteUrl);
        needsPasswordSetup = true;
      }
    } else {
      const { data: created, error: createErr } =
        await admin.auth.admin.createUser({
          email,
          email_confirm: true,
          user_metadata: { full_name: fullName },
        });

      if (createErr || !created.user) {
        return {
          ok: false,
          error: `No se pudo crear la cuenta: ${createErr?.message ?? 'Error desconocido'}`,
        };
      }

      const { error: roleErr } = await admin
        .from('profiles')
        .update({ role: 'superadmin', full_name: fullName })
        .eq('id', created.user.id);

      if (roleErr) {
        return { ok: false, error: roleErr.message };
      }

      const { error: metaErr } = await admin.auth.admin.updateUserById(
        created.user.id,
        {
          app_metadata: {
            ...(created.user.app_metadata ?? {}),
            zaga_is_master: false,
            zaga_admin_permissions: finalPermissions,
          },
        }
      );

      if (metaErr) {
        return { ok: false, error: metaErr.message };
      }

      loginUrl = await generateAdminPasswordSetupLink(admin, email, siteUrl);
      needsPasswordSetup = true;
    }

    await sendAdminInviteEmail({
      to: email,
      fullName,
      loginUrl,
      needsPasswordSetup,
    });

    revalidatePath('/admin/configuracion');
    return {
      ok: true,
      message: existingProfile
        ? `${email} actualizado con permisos de administrador y notificado por correo.`
        : `Invitación de administrador enviada a ${email}.`,
    };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Error invitando administrador',
    };
  }
}

export async function updateAdminPermissionsAction(
  input: unknown
): Promise<ActionResult> {
  try {
    const { user, isMaster: callerIsMaster } = await requireSuperadmin('team');
    const parsed = updateAdminPermissionsSchema.safeParse(input);
    if (!parsed.success) {
      return { ok: false, error: parsed.error.issues[0]?.message ?? 'Datos inválidos' };
    }

    const { profile_id, permissions } = parsed.data;
    if (profile_id === user.id) {
      return {
        ok: false,
        error: 'No puedes modificar tus propios permisos.',
      };
    }

    const finalPermissions = sanitizeDelegatedPermissions(
      permissions,
      callerIsMaster
    );
    if (finalPermissions.length === 0) {
      return { ok: false, error: 'Selecciona al menos un módulo permitido.' };
    }

    const admin = createAdminClient();
    const { data: targetRes, error: fetchErr } =
      await admin.auth.admin.getUserById(profile_id);

    if (fetchErr || !targetRes?.user) {
      return { ok: false, error: 'Administrador no encontrado.' };
    }

    const targetAccess = resolveAdminAccess(targetRes.user, 'superadmin');
    if (targetAccess.isMaster) {
      return {
        ok: false,
        error: 'No puedes modificar los permisos del usuario Master.',
      };
    }

    if (!callerIsMaster && targetAccess.permissions.includes('team')) {
      return {
        ok: false,
        error: 'Solo el usuario Master puede editar a este administrador.',
      };
    }

    const { error: metaErr } = await admin.auth.admin.updateUserById(
      profile_id,
      {
        app_metadata: {
          ...(targetRes.user.app_metadata ?? {}),
          zaga_is_master: false,
          zaga_admin_permissions: finalPermissions,
        },
      }
    );

    if (metaErr) return { ok: false, error: metaErr.message };

    revalidatePath('/admin/configuracion');
    return { ok: true, message: 'Permisos actualizados correctamente.' };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Error actualizando permisos',
    };
  }
}

export async function resendAdminInviteAction(
  profileId: string
): Promise<ActionResult> {
  try {
    await requireSuperadmin('team');
    if (!isUuid(profileId)) {
      return { ok: false, error: 'Usuario inválido.' };
    }

    const admin = createAdminClient();
    const { data: profile } = await admin
      .from('profiles')
      .select('id, email, full_name, role')
      .eq('id', profileId)
      .single();

    if (!profile || profile.role !== 'superadmin') {
      return { ok: false, error: 'Administrador no encontrado.' };
    }

    const siteUrl = getSafeSiteUrl();
    const loginUrl = await generateAdminPasswordSetupLink(
      admin,
      profile.email,
      siteUrl
    );

    await sendAdminInviteEmail({
      to: profile.email,
      fullName: profile.full_name?.trim() || 'Administrador ZAGA',
      loginUrl,
      needsPasswordSetup: true,
    });

    return {
      ok: true,
      message: `Nuevo enlace de activación enviado a ${profile.email}.`,
    };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Error reenviando invitación',
    };
  }
}

export async function revokeAdminAction(
  profileId: string
): Promise<ActionResult> {
  try {
    const { user, isMaster: callerIsMaster } = await requireSuperadmin('team');
    if (!isUuid(profileId)) {
      return { ok: false, error: 'Usuario inválido.' };
    }

    if (profileId === user.id) {
      return {
        ok: false,
        error: 'No puedes quitarte el acceso a tu propia cuenta.',
      };
    }

    const admin = createAdminClient();
    const { data: targetRes } = await admin.auth.admin.getUserById(profileId);
    if (targetRes?.user) {
      const targetAccess = resolveAdminAccess(targetRes.user, 'superadmin');
      if (targetAccess.isMaster) {
        return {
          ok: false,
          error: 'No se puede revocar el acceso al usuario Master.',
        };
      }
      if (!callerIsMaster && targetAccess.permissions.includes('team')) {
        return {
          ok: false,
          error: 'Solo el usuario Master puede revocar a este administrador.',
        };
      }
    }

    const { count } = await admin
      .from('profiles')
      .select('id', { count: 'exact', head: true })
      .eq('role', 'superadmin');

    if ((count ?? 0) <= 1) {
      return {
        ok: false,
        error: 'Debe quedar al menos un administrador activo.',
      };
    }

    const { error } = await admin
      .from('profiles')
      .update({ role: 'student' })
      .eq('id', profileId);

    if (error) return { ok: false, error: error.message };

    if (targetRes?.user) {
      await admin.auth.admin.updateUserById(profileId, {
        app_metadata: {
          ...(targetRes.user.app_metadata ?? {}),
          zaga_is_master: false,
          zaga_admin_permissions: [],
        },
      });
    }

    revalidatePath('/admin/configuracion');
    return { ok: true, message: 'Permisos de administrador revocados.' };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Error revocando administrador',
    };
  }
}
