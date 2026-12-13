'use server';

import { createAdminClient } from '@/lib/supabase/admin';
import { sendContactLeadNotification } from '@/lib/email/resend';
import { checkRateLimit, verifyTurnstileToken } from '@/lib/security';

export interface ContactFormResult {
  ok: boolean;
  error?: string;
  submitted?: {
    fullName: string;
    serviceInterest: string;
  };
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function submitContactLeadAction(
  formData: FormData
): Promise<ContactFormResult> {
  const honeypot = String(formData.get('website') ?? '').trim();
  if (honeypot.length > 0) {
    return {
      ok: true,
      submitted: {
        fullName: String(formData.get('full_name') ?? '').trim() || 'Contacto',
        serviceInterest:
          String(formData.get('service_interest') ?? '').trim() || 'General',
      },
    };
  }

  const fullName = String(formData.get('full_name') ?? '').trim().slice(0, 120);
  const email = String(formData.get('email') ?? '')
    .trim()
    .toLowerCase()
    .slice(0, 160);
  const phone = String(formData.get('phone') ?? '').trim().slice(0, 30);
  const serviceInterest =
    String(formData.get('service_interest') ?? '').trim().slice(0, 120) ||
    'Consulta general';
  const message = String(formData.get('message') ?? '').trim().slice(0, 3000);
  const turnstileToken = String(formData.get('turnstile_token') ?? '').trim();

  if (fullName.length < 2) {
    return { ok: false, error: 'Escribe tu nombre completo.' };
  }

  if (!EMAIL_REGEX.test(email)) {
    return { ok: false, error: 'Ingresa un correo electrónico válido.' };
  }

  if (message.length < 10) {
    return {
      ok: false,
      error: 'Cuéntanos un poco más sobre tu proyecto (mínimo 10 caracteres).',
    };
  }

  if (!checkRateLimit(`contact:${email}`, 5, 10 * 60_000)) {
    return {
      ok: false,
      error: 'Recibimos varios mensajes recientes desde este correo. Intenta de nuevo en unos minutos.',
    };
  }

  const humanOk = await verifyTurnstileToken(turnstileToken || undefined);
  if (!humanOk) {
    return {
      ok: false,
      error: 'Completa la verificación de seguridad anti-spam antes de enviar.',
    };
  }

  const admin = createAdminClient();

  const { error } = await admin.from('contact_leads').insert({
    full_name: fullName,
    email,
    phone: phone.length > 0 ? phone : null,
    service_interest: serviceInterest,
    message,
    status: 'new',
  });

  if (error) {
    console.error('[contact_leads insert error]:', error);
    return {
      ok: false,
      error: 'No pudimos registrar tu mensaje en este momento. Intenta de nuevo.',
    };
  }

  // Notificar al equipo por correo (no bloquea el éxito del formulario)
  try {
    const { data: settings } = await admin
      .from('site_settings')
      .select('contact_email')
      .eq('id', 1)
      .maybeSingle();

    await sendContactLeadNotification({
      fullName,
      email,
      phone: phone.length > 0 ? phone : null,
      serviceInterest,
      message,
      adminEmail: settings?.contact_email ?? 'hola@zagaestudio.com',
    });
  } catch (mailErr) {
    console.warn('Aviso Resend en contacto:', mailErr);
  }

  return {
    ok: true,
    submitted: {
      fullName,
      serviceInterest,
    },
  };
}
