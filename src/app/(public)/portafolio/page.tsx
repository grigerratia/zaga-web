import type { Metadata } from 'next';
import { getPublicSiteSettings } from '@/lib/courses/queries';
import { PORTFOLIO_PROJECTS } from '@/data/portfolio';
import {
  buildBreadcrumbJsonLd,
  buildCollectionJsonLd,
  buildPageMetadata,
} from '@/lib/seo';
import { JsonLd } from '@/components/seo/JsonLd';
import { PortfolioPageClient } from '@/components/portfolio/PortfolioPageClient';

const DESCRIPTION =
  'Casos seleccionados de dirección visual, gestión de redes sociales, pauta publicitaria y sistemas con inteligencia artificial.';

export const metadata: Metadata = buildPageMetadata({
  title: 'Portafolio',
  description: DESCRIPTION,
  path: '/portafolio',
  keywords: [
    'portafolio estudio creativo',
    'casos de redes sociales',
    'dirección visual marcas',
    'ZAGA portafolio',
  ],
});

export default async function PortafolioPage() {
  const settings = await getPublicSiteSettings();

  return (
    <main>
      <JsonLd
        data={buildCollectionJsonLd({
          name: 'Portafolio | ZAGA Estudio Creativo',
          description: DESCRIPTION,
          path: '/portafolio',
          items: PORTFOLIO_PROJECTS.map((project) => ({
            name: project.title,
            description: project.summary,
            path: `/portafolio#${project.slug}`,
            image: project.image,
          })),
        })}
      />
      <JsonLd
        data={buildBreadcrumbJsonLd([
          { name: 'Inicio', path: '/' },
          { name: 'Portafolio', path: '/portafolio' },
        ])}
      />
      <PortfolioPageClient whatsapp={settings.whatsapp} />
    </main>
  );
}
