import type { Metadata } from 'next';
import { buildPageMetadata } from '@/lib/seo';
import {
  LegalPageClient,
  type LegalSection,
} from '@/components/legal/LegalPageClient';

export const metadata: Metadata = buildPageMetadata({
  title: 'Términos y Condiciones',
  description:
    'Condiciones de uso del sitio web, contratación de servicios creativos y acceso al aula virtual de ZAGA Estudio Creativo.',
  path: '/terminos',
});

const TERMS_SECTIONS: LegalSection[] = [
  {
    id: 'alcance',
    num: '01',
    title: 'Alcance y aceptación',
    paragraphs: [
      'El acceso y navegación por el sitio web de ZAGA Estudio Creativo implica la aceptación de estos términos. Si contratas alguno de nuestros servicios o programas formativos, las condiciones específicas acordadas en la propuesta comercial prevalecerán sobre cualquier disposición general.',
    ],
  },
  {
    id: 'servicios',
    num: '02',
    title: 'Servicios y entregables',
    paragraphs: [
      'ZAGA ofrece servicios de gestión de redes sociales, pauta publicitaria, producción creativa bajo modalidad ZAGA IN HOUSE, asesorías 1:1 y formación en sistemas con inteligencia artificial.',
      'Los tiempos de entrega, rondas de revisión y alcance exacto se detallan en cada propuesta aprobada por el cliente antes de iniciar el proyecto.',
    ],
  },
  {
    id: 'aula-curso',
    num: '03',
    title: 'Acceso al curso y aula virtual',
    paragraphs: [
      'Las credenciales de acceso al aula virtual son personales e intransferibles. Queda prohibida la redistribución, reventa o publicación pública de los videos, guías, prompts y plantillas entregadas dentro del programa.',
    ],
  },
  {
    id: 'propiedad-intelectual',
    num: '04',
    title: 'Propiedad intelectual',
    paragraphs: [
      'Todos los textos, diseños, animaciones, código y materiales visuales publicados en este sitio pertenecen a ZAGA Estudio Creativo o cuentan con licencia de uso.',
      'En los proyectos contratados, una vez liquidado el pago correspondiente, el cliente adquiere los derechos de uso comercial sobre las piezas finales acordadas. ZAGA podrá exhibir dichas piezas en su portafolio salvo acuerdo previo de confidencialidad.',
    ],
  },
  {
    id: 'pagos-cambios',
    num: '05',
    title: 'Pagos, pausas y cancelaciones',
    paragraphs: [
      'Los servicios mensuales se gestionan bajo modalidad prepagada. Cualquier solicitud de pausa o cancelación deberá notificarse antes del cierre del ciclo vigente para ordenar la entrega de activos y reportes pendientes.',
    ],
  },
  {
    id: 'modificaciones',
    num: '06',
    title: 'Actualizaciones',
    paragraphs: [
      'ZAGA puede actualizar estos términos cuando incorpore nuevos servicios, herramientas o ajustes operativos. La fecha visible al inicio del documento indica la última versión vigente.',
    ],
  },
];

export default function TerminosPage() {
  return (
    <main>
      <LegalPageClient
        kicker="Legal · ZAGA"
        title="Términos y condiciones"
        summary="Reglas claras sobre el uso de nuestra web, la contratación de servicios creativos y el acceso a nuestros programas."
        updatedAt="Noviembre 2026"
        sections={TERMS_SECTIONS}
        siblingHref="/privacidad"
        siblingLabel="Ver privacidad"
      />
    </main>
  );
}