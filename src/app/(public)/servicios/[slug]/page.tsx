import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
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
  const [{ slug }, supabase] = await Promise.all([params, createClient()]);
  const service = getServiceBySlug(slug);

  if (!service) {
    notFound();
  }

  const nextService = getNextService(slug);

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
      <ServiceDetailClient
        service={service}
        nextService={nextService}
        whatsapp={whatsapp}
      />
    </main>
  );
}