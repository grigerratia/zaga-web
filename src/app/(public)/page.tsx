import type { Metadata } from 'next';
import {
  computeCoursePricing,
  FALLBACK_COURSE_COVER,
  getPublishedCourses,
  getPublicSiteSettings,
} from '@/lib/courses/queries';
import { buildPageMetadata } from '@/lib/seo';
import { KineticHero } from '@/components/home/KineticHero';
import { ScrollManifesto } from '@/components/home/ScrollManifesto';
import { ServicesShowcase } from '@/components/home/ServicesShowcase';
import { PortfolioHorizontal } from '@/components/home/PortfolioHorizontal';
import { CourseShowcase } from '@/components/home/CourseShowcase';
import { StudioPillars } from '@/components/home/StudioPillars';
import { BrandsMarquee } from '@/components/home/BrandsMarquee';
import { ClientStories } from '@/components/home/ClientStories';
import { ClosingCta } from '@/components/home/ClosingCta';
import { DeveloperCredit } from '@/components/home/DeveloperCredit';

export const revalidate = 60;

export const metadata: Metadata = buildPageMetadata({
  title: {
    absolute: 'ZAGA Estudio Creativo | Estrategia, Dirección Visual y Cursos',
  },
  description:
    'Estudio creativo especializado en gestión de redes sociales, pauta publicitaria, dirección visual y formación online con inteligencia artificial.',
  path: '/',
  keywords: [
    'ZAGA Estudio Creativo',
    'agencia de contenido estratégico',
    'gestión de redes sociales',
    'pauta en Meta Ads',
    'dirección visual',
    'cursos con inteligencia artificial',
  ],
});

const CLIENT_LOGOS = [
  'NORDIC STUDIO',
  'VELA BEAUTY',
  'KORA CAFÉ',
  'ALBA ARQUITECTURA',
  'MODA LITORAL',
  'PULSO FIT',
  'CASA VERDE',
];

export default async function HomePage() {
  const [courses, settings] = await Promise.all([
    getPublishedCourses(),
    getPublicSiteSettings(),
  ]);

  const featuredCourse = courses[0] ?? null;
  const pricing = featuredCourse
    ? computeCoursePricing(featuredCourse)
    : {
        isLaunchActive: true,
        currentPrice: 97,
        regularPrice: 147,
        savingsPct: 34,
      };

  const sortedModules = [...(featuredCourse?.modules ?? [])]
    .sort((a, b) => a.position - b.position)
    .map((m) => m.title);

  return (
    <>
      <main style={{ position: 'relative', zIndex: 10, backgroundColor: '#f8f9fc' }}>
        {/* 1. HERO ARQUITECTÓNICO + CORTINA + ESCENA EXPANSIVA */}
        <KineticHero />

        {/* 2. MANIFIESTO CON APARICIÓN PALABRA POR PALABRA */}
        <ScrollManifesto />

        {/* 3. SERVICIOS CINEMATOGRÁFICOS (EXPLOSIÓN + MEDIA LUNA + RENDIJAS) */}
        <ServicesShowcase />

        {/* 4. PORTAFOLIO HORIZONTAL EDITORIAL (REVELA EL CURSO DETRÁS AL SALIR) */}
        <PortfolioHorizontal />

        {/* 5. CURSO DESTACADO (ESPERA DETRÁS DEL PORTAFOLIO Y CIERRA CON PERSIANAS) */}
        <CourseShowcase
          slug={featuredCourse?.slug}
          title={featuredCourse?.title ?? 'Gestión de redes sociales con IA'}
          lead={featuredCourse?.subtitle ?? featuredCourse?.description ?? undefined}
          coverImage={featuredCourse?.cover_image_url || FALLBACK_COURSE_COVER}
          price={pricing.currentPrice}
          comparePrice={pricing.regularPrice}
          launchDate={featuredCourse?.launch_deadline ?? undefined}
          isLaunchActive={pricing.isLaunchActive}
          modules={sortedModules.length > 0 ? sortedModules : undefined}
          totalCoursesCount={courses.length}
        />

        {/* 6. CÓMO TRABAJA ZAGA POR DENTRO (TARJETAS 3D + TELAS ONDULANTES) */}
        <StudioPillars />

        {/* 7. MARCAS EN SCROLL HORIZONTAL MONUMENTAL */}
        <BrandsMarquee brands={CLIENT_LOGOS} />

        {/* 8. TESTIMONIOS INTERACTIVOS POR MARCA */}
        <ClientStories />

        {/* 9. CIERRE EDITORIAL MONOLÍTICO CON SELECTOR INTERACTIVO */}
        <ClosingCta whatsapp={settings.whatsapp} />
      </main>
      <DeveloperCredit />
    </>
  );
}
