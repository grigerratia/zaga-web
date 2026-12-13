import type { Metadata } from 'next';
import { getPublicSiteSettings } from '@/lib/courses/queries';
import { ContactPageClient } from '@/components/contact/ContactPageClient';

export const metadata: Metadata = {
  title: 'Contacto | ZAGA Estudio Creativo',
  description:
    'Cuéntanos sobre tu marca y solicita una propuesta de gestión de redes sociales, pauta publicitaria, ZAGA In House o asesoría 1:1.',
};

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
      <ContactPageClient
        whatsapp={settings.whatsapp}
        initialServiceParam={params.servicio}
      />
    </main>
  );
}
