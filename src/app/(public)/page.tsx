import { createClient } from '@/lib/supabase/server';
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

const CLIENT_LOGOS = [
  'NORDIC STUDIO',
  'VELA BEAUTY',
  'KORA CAFÉ',
  'ALBA ARQUITECTURA',
  'MODA LITORAL',
  'PULSO FIT',
  'CASA VERDE',
];

const FALLBACK_COURSE_COVER =
  'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=1400&q=85';

export default async function HomePage() {
  const supabase = await createClient();

  const [{ data: course }, { data: settings }] = await Promise.all([
    supabase
      .from('courses')
      .select(`
        id,
        slug,
        title,
        subtitle,
        description,
        cover_image_url,
        regular_price,
        launch_price,
        launch_deadline,
        modules ( id, title, position )
      `)
      .eq('is_published', true)
      .order('created_at', { ascending: true })
      .limit(1)
      .maybeSingle(),
    supabase
      .from('site_settings')
      .select('whatsapp_number')
      .eq('id', 1)
      .maybeSingle(),
  ]);

  const whatsapp =
    settings?.whatsapp_number ??
    process.env.NEXT_PUBLIC_WHATSAPP_NUMBER ??
    '584120837354';

  const isLaunchActive = Boolean(
    course?.launch_deadline && new Date(course.launch_deadline) > new Date()
  );
  const currentPrice = Number(
    isLaunchActive
      ? course?.launch_price ?? 97
      : course?.regular_price ?? 147
  );
  const regularPrice = Number(course?.regular_price ?? 147);
  const sortedModules = [...(course?.modules ?? [])]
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
          title={course?.title ?? 'Gestión de redes sociales con IA'}
          lead={course?.subtitle ?? course?.description ?? undefined}
          coverImage={course?.cover_image_url ?? FALLBACK_COURSE_COVER}
          price={currentPrice}
          comparePrice={regularPrice}
          launchDate={course?.launch_deadline ?? undefined}
          modules={sortedModules.length > 0 ? sortedModules : undefined}
        />

        {/* 6. CÓMO TRABAJA ZAGA POR DENTRO (TARJETAS 3D + TELAS ONDULANTES) */}
        <StudioPillars />

        {/* 7. MARCAS EN SCROLL HORIZONTAL MONUMENTAL */}
        <BrandsMarquee brands={CLIENT_LOGOS} />

        {/* 8. TESTIMONIOS INTERACTIVOS POR MARCA */}
        <ClientStories />

        {/* 9. CIERRE EDITORIAL MONOLÍTICO CON SELECTOR INTERACTIVO */}
        <ClosingCta whatsapp={whatsapp} />
      </main>
      <DeveloperCredit />
    </>
    
  );
}