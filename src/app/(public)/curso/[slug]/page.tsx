import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import {
  computeCoursePricing,
  FALLBACK_COURSE_COVER,
  getCourseSpotsRemaining,
  getPublishedCourseBySlug,
  getPublishedCourses,
  getPublicSiteSettings,
  normalizeCourseModules,
} from '@/lib/courses/queries';
import { buildCoursePageJsonLd, buildPageMetadata } from '@/lib/seo';
import { JsonLd } from '@/components/seo/JsonLd';
import { CourseLanding } from '@/components/course/CourseLanding';

export const revalidate = 60;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const course = await getPublishedCourseBySlug(slug);

  if (!course) {
    return { title: 'Curso no encontrado' };
  }

  return buildPageMetadata({
    title: course.title,
    description:
      course.subtitle ??
      course.description ??
      'Formación 100% grabada y a tu ritmo en ZAGA Estudio Creativo.',
    path: `/curso/${course.slug}`,
    image: course.cover_image_url || FALLBACK_COURSE_COVER,
    imageAlt: course.title,
    keywords: [
      course.title,
      'curso online',
      'ZAGA Estudio Creativo',
      'academia ZAGA',
    ],
  });
}

export default async function CourseSlugPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const [course, allCourses, settings] = await Promise.all([
    getPublishedCourseBySlug(slug),
    getPublishedCourses(),
    getPublicSiteSettings(),
  ]);

  if (!course) {
    notFound();
  }

  const pricing = computeCoursePricing(course);
  const sortedModules = normalizeCourseModules(course.modules);
  const spotsRemaining = await getCourseSpotsRemaining(
    course.id,
    course.max_spots
  );

  return (
    <main>
      <JsonLd
        data={buildCoursePageJsonLd({
          course,
          price: pricing.currentPrice,
          isLaunchActive: pricing.isLaunchActive,
        })}
      />
      <CourseLanding
        key={course.id}
        slug={course.slug}
        title={course.title}
        lead={
          course.subtitle ??
          course.description ??
          'Modalidad 100% grabada y a tu ritmo, con acceso de por vida y actualizaciones.'
        }
        coverImage={course.cover_image_url || FALLBACK_COURSE_COVER}
        price={pricing.currentPrice}
        comparePrice={pricing.regularPrice}
        launchDate={course.launch_deadline}
        isLaunchActive={pricing.isLaunchActive}
        modules={sortedModules}
        whatsapp={settings.whatsapp}
        spotsRemaining={spotsRemaining}
        showCatalogLink={allCourses.length > 1}
      />
    </main>
  );
}
