import type { Metadata } from 'next';
import { createClient } from '@/lib/supabase/server';
import { ServicesPageClient } from '@/components/services/ServicesPageClient';

export const metadata: Metadata = {
  title: 'Servicios | ZAGA Estudio Creativo',
  description:
    'Gestión de redes sociales, pauta publicitaria, ZAGA IN HOUSE y asesorías 1:1 con estrategia, dirección visual y sistemas con IA.',
};

export default async function ServiciosPage() {
  const supabase = await createClient();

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
      <ServicesPageClient whatsapp={whatsapp} />
    </main>
  );
}