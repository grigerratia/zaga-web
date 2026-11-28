'use server';

import { createClient as createSupabaseClient } from '@supabase/supabase-js';
import { createClient as createServerClient } from '@/lib/supabase/server';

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

  const fullName = String(formData.get('full_name') ?? '').trim();
  const email = String(formData.get('email') ?? '').trim().toLowerCase();
  const phone = String(formData.get('phone') ?? '').trim();
  const serviceInterest =
    String(formData.get('service_interest') ?? '').trim() || 'Consulta general';
  const message = String(formData.get('message') ?? '').trim();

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

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  // En servidor usamos Service Role si está configurada para evitar bloqueos de RLS
  const supabase =
    supabaseUrl && serviceRoleKey
      ? createSupabaseClient(supabaseUrl, serviceRoleKey, {
          auth: { persistSession: false },
        })
      : await createServerClient();

  const { error } = await supabase.from('contact_leads').insert({
    full_name: fullName,
    email,
    phone: phone.length > 0 ? phone : null,
    service_interest: serviceInterest,
    message,
    status: 'new',
  });

  if (error) {
    console.error('[contact_leads insert error]:', error);
    const devDetail =
      process.env.NODE_ENV === 'development'
        ? ` (${error.code ?? 'ERR'}: ${error.message})`
        : '';

    return {
      ok: false,
      error: `No pudimos registrar tu mensaje en este momento${devDetail}.`,
    };
  }

  return {
    ok: true,
    submitted: {
      fullName,
      serviceInterest,
    },
  };
}