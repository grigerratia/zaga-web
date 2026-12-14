import type { Metadata } from 'next';
import { getPublicSiteSettings } from '@/lib/courses/queries';
import { buildBreadcrumbJsonLd, buildPageMetadata } from '@/lib/seo';
import { JsonLd } from '@/components/seo/JsonLd';
import { AboutPageClient } from '@/components/about/AboutPageClient';

export const metadata: Metadata = buildPageMetadata({
  title: 'Nosotros',
  description:
    'Criterio visual, estrategia digital y sistemas con inteligencia artificial de ZAGA Estudio Creativo.',
  path: '/nosotros',
  keywords: [
    'ZAGA Estudio Creativo',
    'equipo estudio creativo',
    'filosofía editorial',
    'estrategia y diseño',
  ],
});

export default async function NosotrosPage() {
  const settings = await getPublicSiteSettings();

  return (
    <main>
      <JsonLd
        data={buildBreadcrumbJsonLd([
          { name: 'Inicio', path: '/' },
          { name: 'Nosotros', path: '/nosotros' },
        ])}
      />
      <AboutPageClient whatsapp={settings.whatsapp} />
    </main>
  );
}
