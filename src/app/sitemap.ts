import type { MetadataRoute } from 'next';
import { SERVICES_DATA } from '@/data/services';
import { getPublishedCourses } from '@/lib/courses/queries';
import { getSafeSiteUrl } from '@/lib/security';

export const revalidate = 300;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const siteUrl = getSafeSiteUrl();
  const now = new Date();

  const staticRoutes: MetadataRoute.Sitemap = [
    { url: `${siteUrl}/`, lastModified: now, changeFrequency: 'weekly', priority: 1 },
    { url: `${siteUrl}/servicios`, lastModified: now, changeFrequency: 'monthly', priority: 0.9 },
    { url: `${siteUrl}/curso`, lastModified: now, changeFrequency: 'weekly', priority: 0.9 },
    { url: `${siteUrl}/portafolio`, lastModified: now, changeFrequency: 'monthly', priority: 0.8 },
    { url: `${siteUrl}/nosotros`, lastModified: now, changeFrequency: 'monthly', priority: 0.7 },
    { url: `${siteUrl}/contacto`, lastModified: now, changeFrequency: 'monthly', priority: 0.8 },
    { url: `${siteUrl}/privacidad`, lastModified: now, changeFrequency: 'yearly', priority: 0.3 },
    { url: `${siteUrl}/terminos`, lastModified: now, changeFrequency: 'yearly', priority: 0.3 },
  ];

  const serviceRoutes: MetadataRoute.Sitemap = SERVICES_DATA.map((service) => ({
    url: `${siteUrl}/servicios/${service.slug}`,
    lastModified: now,
    changeFrequency: 'monthly',
    priority: 0.8,
  }));

  let courseRoutes: MetadataRoute.Sitemap = [];
  try {
    const courses = await getPublishedCourses();
    courseRoutes = courses.map((course) => ({
      url: `${siteUrl}/curso/${course.slug}`,
      lastModified: course.created_at ? new Date(course.created_at) : now,
      changeFrequency: 'weekly',
      priority: 0.9,
    }));
  } catch {
    courseRoutes = [];
  }

  return [...staticRoutes, ...serviceRoutes, ...courseRoutes];
}
