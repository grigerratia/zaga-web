import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getPublicSiteSettings } from '@/lib/courses/queries';
import {
  getNextService,
  getServiceBySlug,
  SERVICES_DATA,
} from '@/data/services';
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
    return { title: 'Servicio no encontrado | ZAGA Estudio Creativo' };
  }

  return {
    title: `${service.title} | ZAGA Estudio Creativo`,
    description: service.tagline,
  };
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
      <ServiceDetailClient
        key={service.slug}
        service={service}
        nextService={nextService}
        whatsapp={settings.whatsapp}
      />
    </main>
  );
}
