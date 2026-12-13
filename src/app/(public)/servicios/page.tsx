import type { Metadata } from 'next';
import { getPublicSiteSettings } from '@/lib/courses/queries';
import { ServicesPageClient } from '@/components/services/ServicesPageClient';

export const metadata: Metadata = {
  title: 'Servicios | ZAGA Estudio Creativo',
  description:
    'Gestión de redes sociales, pauta publicitaria, ZAGA IN HOUSE y asesorías 1:1 con estrategia, dirección visual y sistemas con IA.',
};

export default async function ServiciosPage() {
  const settings = await getPublicSiteSettings();

  return (
    <main>
      <ServicesPageClient whatsapp={settings.whatsapp} />
    </main>
  );
}
