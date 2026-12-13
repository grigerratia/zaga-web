import type { Metadata } from 'next';
import { getPublicSiteSettings } from '@/lib/courses/queries';
import { AboutPageClient } from '@/components/about/AboutPageClient';

export const metadata: Metadata = {
  title: 'Nosotros | ZAGA Estudio Creativo',
  description:
    'Conoce el criterio, la filosofía visual y la forma de trabajo de ZAGA Estudio Creativo.',
};

export default async function NosotrosPage() {
  const settings = await getPublicSiteSettings();

  return (
    <main>
      <AboutPageClient whatsapp={settings.whatsapp} />
    </main>
  );
}
