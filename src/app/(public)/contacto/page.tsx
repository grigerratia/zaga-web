import type { Metadata } from 'next';
import { getPublicSiteSettings } from '@/lib/courses/queries';
import { buildBreadcrumbJsonLd, buildPageMetadata } from '@/lib/seo';
import { JsonLd } from '@/components/seo/JsonLd';
import { ContactPageClient } from '@/components/contact/ContactPageClient';

export const metadata: Metadata = buildPageMetadata({
  title: 'Contacto',
  description:
    'Solicita una propuesta de gestión de redes sociales, pauta publicitaria, ZAGA IN HOUSE, asesoría 1:1 o consulta sobre nuestros cursos.',
  path: '/contacto',
  keywords: [
    'contacto ZAGA',
    'cotizar redes sociales',
    'propuesta marketing digital',
    'asesoría de marca',
  ],
});

export default async function ContactoPage({
  searchParams,
}: {
  searchParams: Promise<{ servicio?: string }>;
}) {
  const [params, settings] = await Promise.all([
    searchParams,
    getPublicSiteSettings(),
  ]);

  return (
    <main>
      <JsonLd
        data={buildBreadcrumbJsonLd([
          { name: 'Inicio', path: '/' },
          { name: 'Contacto', path: '/contacto' },
        ])}
      />
      <ContactPageClient
        whatsapp={settings.whatsapp}
        initialServiceParam={params.servicio}
      />
    </main>
  );
}
