import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getPublicSiteSettings } from '@/lib/courses/queries';
import {
  getNextService,
  getServiceBySlug,
  SERVICES_DATA,
} from '@/data/services';
import { buildPageMetadata, buildServicePageJsonLd } from '@/lib/seo';
import { JsonLd } from '@/components/seo/JsonLd';
import { ServiceDetailClient } from '@/components/services/ServiceDetailClient';

export function generateStaticParams() {
  return SERVICES_DATA.map((service) => ({ slug: service.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const service = getServiceBySlug(slug);

  if (!service) {
    return { title: 'Servicio no encontrado' };
  }

  return buildPageMetadata({
    title: service.title,
    description: service.tagline,
    path: `/servicios/${service.slug}`,
    image: service.heroImage,
    imageAlt: service.title,
    keywords: [service.title, service.shortTitle, 'ZAGA Estudio Creativo'],
  });
}

export default async function ServiceDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const [{ slug }, settings] = await Promise.all([
    params,
    getPublicSiteSettings(),
  ]);
  const service = getServiceBySlug(slug);

  if (!service) {
    notFound();
  }

  const nextService = getNextService(slug);

  return (
    <main>
      <JsonLd data={buildServicePageJsonLd(service)} />
      <ServiceDetailClient
        key={service.slug}
        service={service}
        nextService={nextService}
        whatsapp={settings.whatsapp}
      />
    </main>
  );
}
