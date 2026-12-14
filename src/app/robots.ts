import type { MetadataRoute } from 'next';
import { getSafeSiteUrl } from '@/lib/security';

export default function robots(): MetadataRoute.Robots {
  const siteUrl = getSafeSiteUrl();

  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        disallow: [
          '/admin',
          '/admin/',
          '/login',
          '/curso/aula',
          '/curso/aula/',
          '/curso/pago',
          '/curso/gracias',
          '/api/',
          '/auth/',
          '/actualizar-clave',
        ],
      },
    ],
    sitemap: `${siteUrl}/sitemap.xml`,
  };
}
