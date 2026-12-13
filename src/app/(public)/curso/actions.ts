'use server';

import { z } from 'zod';
import { createAdminClient } from '@/lib/supabase/admin';
import { sendEnrollmentNotifications } from '@/lib/email/resend';
import {
  checkRateLimit,
  signEnrollmentToken,
  verifyEnrollmentToken,
  verifyTurnstileToken,
} from '@/lib/security';

const registrationSchema = z.object({
  course_id: z.string().uuid('Curso inválido'),
  full_name: z
    .string()
    .trim()
    .min(3, 'Escribe tu nombre completo')
    .max(120, 'El nombre es demasiado largo'),
  email: z
    .string()
    .trim()
    .email('Ingresa un correo válido')
    .max(160)
    .toLowerCase(),
  phone: z
    .string()
    .trim()
    .min(7, 'Ingresa tu número de WhatsApp')
    .max(30, 'Número de teléfono demasiado largo')
    .regex(/^[+\d\s().-]{7,30}$/, 'Ingresa un número de WhatsApp válido'),
  country: z.string().trim().min(2, 'Ingresa tu país').max(80),
  city: z.string().trim().min(2, 'Ingresa tu ciudad').max(80),
  company: z.string().trim().max(120).optional().default(''),
  referral_source: z
    .string()
    .trim()
    .min(2, 'Cuéntanos cómo nos conociste')
    .max(80),
  accepted_terms: z.literal(true, {
    message: 'Debes aceptar los términos y condiciones',
  }),
  turnstile_token: z.string().optional(),
});

export async function registerStudentAction(input: unknown): Promise<
  | { ok: true; enrollmentId: string; token: string }
  | { ok: false; error: string }
> {
  const parsed = registrationSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? 'Revisa los datos del formulario.',
    };
  }

  const {
    course_id,
    full_name,
    email,
    phone,
    country,
    city,
    company,
    referral_source,
    turnstile_token,
  } = parsed.data;

  if (!checkRateLimit(`register:${email}`, 6, 10 * 60_000)) {
    return {
      ok: false,
      error: 'Demasiados intentos en poco tiempo. Espera unos minutos e intenta de nuevo.',
    };
  }

  const humanOk = await verifyTurnstileToken(turnstile_token);
  if (!humanOk) {
    return {
      ok: false,
      error: 'Completa la verificación de seguridad anti-spam antes de continuar.',
    };
  }

  const admin = createAdminClient();

  // 1. Obtener curso PUBLICADO y precio vigente (lanzamiento vs regular)
  const { data: course, error: courseErr } = await admin
    .from('courses')
    .select('id, title, regular_price, launch_price, launch_deadline, max_spots, is_published')
    .eq('id', course_id)
    .eq('is_published', true)
    .maybeSingle();

  if (courseErr || !course) {
    return { ok: false, error: 'El curso no está disponible en este momento.' };
  }

  const isLaunchActive = Boolean(
    course.launch_deadline && new Date(course.launch_deadline) > new Date()
  );
  const rawPrice = isLaunchActive
    ? (course.launch_price ?? course.regular_price)
    : course.regular_price;
  const amountDue = Number(rawPrice ?? 0);

  // 2. Revisar si el correo ya tiene inscripción activa/pendiente en este curso (ignora canceladas)
  const { data: existingList } = await admin
    .from('enrollments')
    .select('id, status')
    .eq('course_id', course_id)
    .eq('email', email)
    .neq('status', 'cancelled')
    .order('created_at', { ascending: false })
    .limit(1);

  const existing = existingList?.[0] ?? null;

  if (existing) {
    if (existing.status === 'paid' || existing.status === 'active') {
      return {
        ok: false,
        error:
          'Este correo ya tiene acceso activo a este curso. Inicia sesión en /login.',
      };
    }

    // Reutilizar orden pendiente actualizando monto vigente si el precio cambió
    await admin
      .from('enrollments')
      .update({ amount_due: amountDue })
      .eq('id', existing.id)
      .eq('status', 'registered');

    return {
      ok: true,
      enrollmentId: existing.id,
      token: signEnrollmentToken(existing.id),
    };
  }

  // 3. Verificar cupos disponibles (max_spots) si el curso tiene límite configurado
  if (typeof course.max_spots === 'number' && course.max_spots > 0) {
    const { count } = await admin
      .from('enrollments')
      .select('id', { count: 'exact', head: true })
      .eq('course_id', course_id)
      .in('status', ['paid', 'active', 'payment_sent']);

    if ((count ?? 0) >= course.max_spots) {
      return {
        ok: false,
        error:
          'Los cupos para esta edición se completaron. Escríbenos por WhatsApp para la lista de espera.',
      };
    }
  }

  // 4. Guardar nueva inscripción
  const { data: inserted, error: insertErr } = await admin
    .from('enrollments')
    .insert({
      course_id,
      full_name,
      email,
      phone,
      country,
      city,
      company: company || null,
      referral_source,
      accepted_terms: true,
      status: 'registered',
      amount_due: amountDue,
      gateway_provider: 'manual',
    })
    .select('id')
    .single();

  if (insertErr || !inserted) {
    console.error('[registerStudentAction insert error]:', insertErr);
    return {
      ok: false,
      error: 'No pudimos guardar tu registro en este momento. Intenta de nuevo.',
    };
  }

  // 5. Notificaciones por correo (no bloquean el flujo si Resend falla)
  const { data: settings } = await admin
    .from('site_settings')
    .select('contact_email')
    .eq('id', 1)
    .maybeSingle();

  try {
    await sendEnrollmentNotifications({
      studentEmail: email,
      studentName: full_name,
      studentPhone: phone,
      courseTitle: course.title,
      amountDue,
      adminEmail: settings?.contact_email ?? 'hola@zagaestudio.com',
    });
  } catch (mailErr) {
    console.warn('Aviso Resend en registro:', mailErr);
  }

  return {
    ok: true,
    enrollmentId: inserted.id,
    token: signEnrollmentToken(inserted.id),
  };
}

export async function markPaymentSentAction(
  enrollmentId: string,
  token?: string
): Promise<{ ok: boolean }> {
  if (!enrollmentId || !verifyEnrollmentToken(enrollmentId, token)) {
    return { ok: false };
  }

  const admin = createAdminClient();
  const { error } = await admin
    .from('enrollments')
    .update({ status: 'payment_sent' })
    .eq('id', enrollmentId)
    .eq('status', 'registered');

  if (error) {
    console.error('[markPaymentSentAction error]:', error);
    return { ok: false };
  }

  return { ok: true };
}
