import type { Metadata } from 'next';
import { getPublicSiteSettings } from '@/lib/courses/queries';
import { PortfolioPageClient } from '@/components/portfolio/PortfolioPageClient';

export const metadata: Metadata = {
  title: 'Portafolio | ZAGA Estudio Creativo',
  description:
    'Casos seleccionados de dirección visual, gestión de redes sociales, pauta publicitaria, ZAGA IN HOUSE y sistemas con IA.',
};

export default async function PortafolioPage() {
  const settings = await getPublicSiteSettings();

  return (
    <main>
      <PortfolioPageClient whatsapp={settings.whatsapp} />
    </main>
  );
}
