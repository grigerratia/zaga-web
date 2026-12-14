import type { Metadata } from 'next';
import { getPublicSiteSettings } from '@/lib/courses/queries';
import { SERVICES_DATA } from '@/data/services';
import {
  buildBreadcrumbJsonLd,
  buildCollectionJsonLd,
  buildPageMetadata,
} from '@/lib/seo';
import { JsonLd } from '@/components/seo/JsonLd';
import { ServicesPageClient } from '@/components/services/ServicesPageClient';

const DESCRIPTION =
  'Gestión de redes sociales, pauta publicitaria en Meta Ads, ZAGA IN HOUSE y asesorías 1:1 con dirección visual y sistemas con IA.';

export const metadata: Metadata = buildPageMetadata({
  title: 'Servicios',
  description: DESCRIPTION,
  path: '/servicios',
  keywords: [
    'servicios de redes sociales',
    'pauta publicitaria Meta Ads',
    'ZAGA IN HOUSE',
    'asesorías de marca 1:1',
  ],
});

export default async function ServiciosPage() {
  const settings = await getPublicSiteSettings();

  return (
    <main>
      <JsonLd
        data={buildCollectionJsonLd({
          name: 'Servicios | ZAGA Estudio Creativo',
          description: DESCRIPTION,
          path: '/servicios',
          items: SERVICES_DATA.map((service) => ({
            name: service.title,
            description: service.tagline,
            path: `/servicios/${service.slug}`,
            image: service.heroImage,
          })),
        })}
      />
      <JsonLd
        data={buildBreadcrumbJsonLd([
          { name: 'Inicio', path: '/' },
          { name: 'Servicios', path: '/servicios' },
        ])}
      />
      <ServicesPageClient whatsapp={settings.whatsapp} />
    </main>
  );
}
