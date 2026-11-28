import type { Metadata } from 'next';
import { createClient } from '@/lib/supabase/server';
import { PortfolioPageClient } from '@/components/portfolio/PortfolioPageClient';

export const metadata: Metadata = {
  title: 'Portafolio | ZAGA Estudio Creativo',
  description:
    'Casos seleccionados de dirección visual, gestión de redes sociales, pauta publicitaria, ZAGA IN HOUSE y sistemas con IA.',
};

export default async function PortafolioPage() {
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
      <PortfolioPageClient whatsapp={whatsapp} />
    </main>
  );
}