'use server';

import { revalidatePath } from 'next/cache';
import { requireSuperadmin } from '@/lib/auth/guards';
import { createAdminClient } from '@/lib/supabase/admin';
import { deleteBunnyVideo } from '@/lib/bunny/stream';
import {
  sendClassroomAccessEmail,
  sendCourseUnlockedEmail,
} from '@/lib/email/resend';
import { getSafeSiteUrl, isUuid } from '@/lib/security';
import {
  courseSchema,
  enrollmentStatusSchema,
  leadStatusSchema,
  lessonSchema,
  moduleSchema,
  quizQuestionSchema,
  quizSchema,
  siteSettingsSchema,
} from '@/lib/validators/admin';

type ActionResult<T = undefined> =
  | { ok: true; data?: T; message?: string }
  | { ok: false; error: string };

// ============================================================
// 1. CURSOS (Precios, fecha límite y datos editables)
// ============================================================
export async function upsertCourseAction(
  input: unknown
): Promise<ActionResult<{ id: string }>> {
  try {
    const { supabase } = await requireSuperadmin();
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

// ============================================================
// 2. MÓDULOS
// ============================================================
export async function createModuleAction(input: unknown): Promise<ActionResult> {
  try {
    const { supabase } = await requireSuperadmin();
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

export async function deleteModuleAction(moduleId: string): Promise<ActionResult> {
  try {
    const { supabase } = await requireSuperadmin();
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

    const videoIds = (lessons ?? [])
      .map((l) => l.bunny_video_id)
      .filter((vid): vid is string => Boolean(vid && isUuid(vid)));

    if (videoIds.length > 0) {
      await Promise.allSettled(videoIds.map((vid) => deleteBunnyVideo(vid)));
    }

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
    const { supabase } = await requireSuperadmin();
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

    // Borrar el video anterior en Bunny únicamente después de confirmar el guardado en BD
    if (oldVideoId && isUuid(oldVideoId)) {
      await deleteBunnyVideo(oldVideoId).catch(() => null);
    }

    revalidatePath('/admin/cursos');
    revalidatePath('/curso/aula', 'layout');
    return { ok: true, message: 'Clase guardada.' };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Error inesperado' };
  }
}

export async function cleanupBunnyVideoAction(videoId: string): Promise<void> {
  if (!videoId || !isUuid(videoId)) return;
  try {
    await requireSuperadmin();
    await deleteBunnyVideo(videoId);
  } catch {
    // Silencioso para no interrumpir la experiencia si el video ya fue borrado
  }
}

export async function deleteLessonAction(lessonId: string): Promise<ActionResult> {
  try {
    const { supabase } = await requireSuperadmin();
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

    if (existing?.bunny_video_id && isUuid(existing.bunny_video_id)) {
      await deleteBunnyVideo(existing.bunny_video_id).catch(() => null);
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
    const { supabase } = await requireSuperadmin();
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

export async function deleteQuizAction(quizId: string): Promise<ActionResult> {
  try {
    const { supabase } = await requireSuperadmin();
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

export async function addQuizQuestionAction(input: unknown): Promise<ActionResult> {
  try {
    const { supabase } = await requireSuperadmin();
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

    const { error } = await supabase.from('quiz_questions').insert({
      quiz_id: q.quiz_id,
      question_type: q.question_type,
      question_text: q.question_text,
      options: q.options,
      correct_answer: q.correct_answer,
      correct_option_index: legacyIndex,
      explanation: q.explanation || null,
      position: q.position,
    });

    if (error) return { ok: false, error: error.message };

    revalidatePath('/admin/cursos');
    revalidatePath('/curso/aula', 'layout');
    return { ok: true, message: 'Pregunta agregada.' };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Error inesperado' };
  }
}

export async function deleteQuizQuestionAction(questionId: string): Promise<ActionResult> {
  try {
    const { supabase } = await requireSuperadmin();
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
    await requireSuperadmin();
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
    await requireSuperadmin();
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

// ============================================================
// 6. CONFIGURACIÓN GLOBAL Y LEADS DE CONTACTO
// ============================================================
export async function updateSiteSettingsAction(input: unknown): Promise<ActionResult> {
  try {
    const { supabase } = await requireSuperadmin();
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
    const { supabase } = await requireSuperadmin();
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
