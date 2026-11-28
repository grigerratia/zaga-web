import type { Metadata } from 'next';
import { createClient } from '@/lib/supabase/server';
import { ContactPageClient } from '@/components/contact/ContactPageClient';

export const metadata: Metadata = {
  title: 'Contacto | ZAGA Estudio Creativo',
  description:
    'Cuéntanos sobre tu marca y solicita una propuesta de gestión de redes sociales, pauta publicitaria, ZAGA In House o asesoría 1:1.',
};

export default async function ContactoPage({
  searchParams,
}: {
  searchParams: Promise<{ servicio?: string }>;
}) {
  const [params, supabase] = await Promise.all([searchParams, createClient()]);

  const { data: settings } = await supabase
    .from('site_settings')
    .select('whatsapp_number')
    .eq('id', 1)
    .maybeSingle();

  const whatsapp =
    settings?.whatsapp_number ??
    process.env.NEXT_PUBLIC_WHATSAPP_NUMBER ??
    '584120837354';

  return (
    <main>
      <ContactPageClient
        whatsapp={whatsapp}
        initialServiceParam={params.servicio}
      />
    </main>
  );
}