import type { Metadata } from 'next';
import { createClient } from '@/lib/supabase/server';
import { AboutPageClient } from '@/components/about/AboutPageClient';

export const metadata: Metadata = {
  title: 'Nosotros | ZAGA Estudio Creativo',
  description:
    'Conoce el criterio, la filosofía visual y la forma de trabajo de ZAGA Estudio Creativo.',
};

export default async function NosotrosPage() {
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
      <AboutPageClient whatsapp={whatsapp} />
    </main>
  );
}