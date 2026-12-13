import type { Metadata } from 'next';
import {
  computeCoursePricing,
  FALLBACK_COURSE_COVER,
  getCourseSpotsRemaining,
  getPublishedCourses,
  getPublicSiteSettings,
  normalizeCourseModules,
} from '@/lib/courses/queries';
import {
  CourseLanding,
  type CourseModuleItem,
} from '@/components/course/CourseLanding';
import {
  CourseCatalog,
  type CourseCatalogItem,
} from '@/components/course/CourseCatalog';
import { CourseFlowShell } from '@/components/course/CourseFlowShell';
import { KineticButton } from '@/components/ui/KineticButton';
import flowStyles from '@/components/course/CourseFlow.module.scss';

export const revalidate = 60;

export async function generateMetadata(): Promise<Metadata> {
  const courses = await getPublishedCourses();

  if (courses.length === 1) {
    const course = courses[0];
    return {
      title: `${course.title} | ZAGA Estudio Creativo`,
      description:
        course.subtitle ??
        course.description ??
        'Formación 100% grabada y a tu ritmo en ZAGA Estudio Creativo.',
    };
  }

  return {
    title: 'Cursos y Formación | ZAGA Estudio Creativo',
    description:
      'Programas 100% grabados y a tu ritmo en estrategia, dirección visual, redes sociales e inteligencia artificial.',
  };
}

const FALLBACK_MODULES: CourseModuleItem[] = [
  { id: 'm-1', position: 1, title: 'Fundamentos: estrategia y audiencia' },
  {
    id: 'm-2',
    position: 2,
    title: 'IA para ideas y calendario de contenido',
  },
  { id: 'm-3', position: 3, title: 'IA para copys y guiones' },
  { id: 'm-4', position: 4, title: 'IA para diseño en Canva' },
  {
    id: 'm-5',
    position: 5,
    title: 'Organización en Notion (calendario y flujo de trabajo)',
  },
  { id: 'm-6', position: 6, title: 'Métricas y reporte mensual' },
  {
    id: 'm-7',
    position: 7,
    title: 'Bonus: plantillas y casos reales de ZAGA',
  },
];

export default async function CursoPage() {
  const [courses, settings] = await Promise.all([
    getPublishedCourses(),
    getPublicSiteSettings(),
  ]);

  // 0 cursos publicados → estado consistente de lista de espera
  if (courses.length === 0) {
    return (
      <main>
        <CourseFlowShell
          currentStep={1}
          kicker="Academia ZAGA"
          title="Próximos lanzamientos"
          summary="Estamos preparando nuestra siguiente apertura. Déjanos tus datos para enterarte primero cuando abramos inscripciones."
          backHref="/"
          backLabel="Volver al inicio"
        >
          <div className={flowStyles.centeredWrap}>
            <div className={flowStyles.mainCard}>
              <span className={flowStyles.cornerTL} aria-hidden="true" />
              <span className={flowStyles.cornerBR} aria-hidden="true" />
              <span className={flowStyles.cardKicker}>Lista de espera</span>
              <h2 className={flowStyles.cardTitle}>
                Próxima edición en preparación
                <span className={flowStyles.accentDot}>.</span>
              </h2>
              <p className={flowStyles.cardSub}>
                Escríbenos y te notificaremos apenas abramos cupos para nuestros
                programas de formación.
              </p>
              <KineticButton
                href="/contacto?servicio=curso-ia"
                label="Entrar a lista de espera"
                variant="fuchsia"
              />
            </div>
          </div>
        </CourseFlowShell>
      </main>
    );
  }

  // 1 curso publicado → muestra directamente su landing completa
  if (courses.length === 1) {
    const course = courses[0];
    const pricing = computeCoursePricing(course);
    const sortedModules = normalizeCourseModules(course.modules);
    const spotsRemaining = await getCourseSpotsRemaining(
      course.id,
      course.max_spots
    );

    return (
      <main>
        <CourseLanding
          slug={course.slug}
          title={course.title}
          lead={
            course.subtitle ??
            course.description ??
            'Modalidad 100% grabada y a tu ritmo, con acceso de por vida, plantillas en Notion y actualizaciones.'
          }
          coverImage={course.cover_image_url || FALLBACK_COURSE_COVER}
          price={pricing.currentPrice}
          comparePrice={pricing.regularPrice}
          launchDate={course.launch_deadline}
          isLaunchActive={pricing.isLaunchActive}
          modules={sortedModules.length > 0 ? sortedModules : FALLBACK_MODULES}
          whatsapp={settings.whatsapp}
          spotsRemaining={spotsRemaining}
        />
      </main>
    );
  }

  // 2+ cursos publicados → muestra catálogo editorial multi-curso
  const catalogItems: CourseCatalogItem[] = courses.map((course) => {
    const pricing = computeCoursePricing(course);
    return {
      id: course.id,
      slug: course.slug,
      title: course.title,
      lead:
        course.subtitle ??
        course.description ??
        'Modalidad 100% grabada y a tu ritmo, con acceso vitalicio y actualizaciones.',
      coverImage: course.cover_image_url || FALLBACK_COURSE_COVER,
      price: pricing.currentPrice,
      comparePrice: pricing.regularPrice,
      isLaunchActive: pricing.isLaunchActive,
      savingsPct: pricing.savingsPct,
      moduleCount: course.modules?.length ?? 0,
    };
  });

  return (
    <main>
      <CourseCatalog courses={catalogItems} />
    </main>
  );
}
