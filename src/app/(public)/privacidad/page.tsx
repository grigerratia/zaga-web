import type { Metadata } from 'next';
import { getPublicSiteSettings } from '@/lib/courses/queries';
import { buildPageMetadata } from '@/lib/seo';
import {
  LegalPageClient,
  type LegalSection,
} from '@/components/legal/LegalPageClient';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = buildPageMetadata({
  title: 'Política de Privacidad',
  description:
    'Cómo recopilamos, usamos y protegemos tus datos personales en ZAGA Estudio Creativo.',
  path: '/privacidad',
});

export default async function PrivacidadPage() {
  const { contactEmail } = await getPublicSiteSettings();

  const privacySections: LegalSection[] = [
    {
      id: 'datos-recopilados',
      num: '01',
      title: 'Qué datos recopilamos',
      paragraphs: [
        'Solo solicitamos la información estrictamente necesaria para responder tus consultas o gestionar tu acceso al aula virtual:',
      ],
      bullets: [
        'Nombre completo y correo electrónico enviados en formularios de contacto o registro.',
        'Número de WhatsApp o teléfono cuando decides compartirlo de forma opcional.',
        'Información sobre tu marca o proyecto que incluyas voluntariamente en tu mensaje.',
      ],
    },
    {
      id: 'uso-informacion',
      num: '02',
      title: 'Cómo usamos tu información',
      paragraphs: [
        'Utilizamos tus datos exclusivamente para responder solicitudes comerciales, preparar propuestas, coordinar sesiones 1:1 y habilitar tu cuenta dentro del aula virtual de ZAGA.',
        'No vendemos, alquilamos ni cedemos tu información personal a terceros con fines publicitarios.',
      ],
    },
    {
      id: 'almacenamiento',
      num: '03',
      title: 'Almacenamiento y seguridad',
      paragraphs: [
        'Los registros se almacenan en infraestructura segura con cifrado en tránsito y control de acceso restringido al equipo autorizado de ZAGA Estudio Creativo.',
      ],
    },
    {
      id: 'cookies',
      num: '04',
      title: 'Cookies y analítica',
      paragraphs: [
        'Este sitio puede utilizar cookies técnicas esenciales para mantener tu sesión activa en el aula virtual y asegurar el funcionamiento correcto de la navegación.',
      ],
    },
    {
      id: 'derechos',
      num: '05',
      title: 'Tus derechos',
      paragraphs: [
        `Puedes solicitar en cualquier momento la actualización, corrección o eliminación definitiva de tus datos personales escribiéndonos a través de nuestra página de contacto o por correo directo a ${contactEmail}.`,
      ],
    },
  ];

  return (
    <main>
      <LegalPageClient
        kicker="Legal · ZAGA"
        title="Política de privacidad"
        summary="Transparencia total sobre qué datos recibimos cuando nos escribes o te registras, y cómo los protegemos."
        updatedAt="Noviembre 2026"
        sections={privacySections}
        siblingHref="/terminos"
        siblingLabel="Ver términos"
      />
    </main>
  );
}