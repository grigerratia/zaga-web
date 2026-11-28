'use server';

import { z } from 'zod';
import { createAdminClient } from '@/lib/supabase/admin';
import { sendEnrollmentNotifications } from '@/lib/email/resend';

const registrationSchema = z.object({
  course_id: z.string().uuid(),
  full_name: z.string().trim().min(3, 'Escribe tu nombre completo'),
  email: z.string().trim().email('Ingresa un correo válido').toLowerCase(),
  phone: z.string().trim().min(7, 'Ingresa tu número de WhatsApp'),
  country: z.string().trim().min(2, 'Ingresa tu país'),
  city: z.string().trim().min(2, 'Ingresa tu ciudad'),
  company: z.string().trim().optional().default(''),
  referral_source: z.string().trim().min(2, 'Cuéntanos cómo nos conociste'),
  accepted_terms: z.literal(true, {
    message: 'Debes aceptar los términos y condiciones',
  }),
  turnstile_token: z.string().optional(),
});

async function verifyTurnstile(token?: string): Promise<boolean> {
  const secret = process.env.TURNSTILE_SECRET_KEY;
  if (!secret) return true; // En desarrollo local sin llaves, permite continuar
  if (!token) return false;

  const formData = new FormData();
  formData.append('secret', secret);
  formData.append('response', token);

  const res = await fetch(
    'https://challenges.cloudflare.com/turnstile/v0/siteverify',
    { method: 'POST', body: formData }
  );
  const data = (await res.json()) as { success?: boolean };
  return Boolean(data.success);
}

export async function registerStudentAction(input: unknown): Promise<
  | { ok: true; enrollmentId: string }
  | { ok: false; error: string }
> {
  const parsed = registrationSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? 'Revisa los datos del formulario.',
    };
  }

  const humanOk = await verifyTurnstile(parsed.data.turnstile_token);
  if (!humanOk) {
    return { ok: false, error: 'Verificación anti-spam fallida. Intenta de nuevo.' };
  }

  const admin = createAdminClient();
  const { course_id, full_name, email, phone, country, city, company, referral_source } =
    parsed.data;

  // 1. Obtener curso y precio vigente (lanzamiento vs regular)
  const { data: course, error: courseErr } = await admin
    .from('courses')
    .select('id, title, regular_price, launch_price, launch_deadline')
    .eq('id', course_id)
    .single();

  if (courseErr || !course) {
    return { ok: false, error: 'El curso no está disponible en este momento.' };
  }

  const isLaunchActive =
    course.launch_deadline && new Date(course.launch_deadline) > new Date();
  const amountDue = Number(
    isLaunchActive ? course.launch_price : course.regular_price
  );

  // 2. Revisar si el correo ya estaba inscrito en este curso
  const { data: existing } = await admin
    .from('enrollments')
    .select('id, status')
    .eq('course_id', course_id)
    .eq('email', email)
    .maybeSingle();

  if (existing) {
    if (existing.status === 'paid' || existing.status === 'active') {
      return {
        ok: false,
        error:
          'Este correo ya tiene acceso activo al curso. Inicia sesión en /login.',
      };
    }
    return { ok: true, enrollmentId: existing.id };
  }

  // 3. Guardar nueva inscripción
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
      gateway_provider: 'manual', // Preparado para pasarela en Fase 2
    })
    .select('id')
    .single();

  if (insertErr || !inserted) {
    return { ok: false, error: insertErr?.message ?? 'Error al guardar registro.' };
  }

  // 4. Notificaciones por correo (no bloquean el flujo si Resend está en modo sandbox)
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

  return { ok: true, enrollmentId: inserted.id };
}

export async function markPaymentSentAction(enrollmentId: string) {
  if (!enrollmentId) return;
  const admin = createAdminClient();
  await admin
    .from('enrollments')
    .update({ status: 'payment_sent' })
    .eq('id', enrollmentId)
    .eq('status', 'registered');
}