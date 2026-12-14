import type { Metadata } from 'next';
import { getSafeSiteUrl } from '@/lib/security';
import type { ServiceItem } from '@/data/services';
import type { PublicCourse } from '@/lib/courses/queries';

export const SITE_NAME = 'ZAGA Estudio Creativo';
export const SITE_SHORT_NAME = 'ZAGA';
export const DEFAULT_OG_IMAGE_PATH = '/opengraph-image';

export function toAbsoluteUrl(pathOrUrl: string): string {
  if (/^https?:\/\//i.test(pathOrUrl)) return pathOrUrl;
  const base = getSafeSiteUrl().replace(/\/+$/, '');
  const normalized = pathOrUrl.startsWith('/') ? pathOrUrl : `/${pathOrUrl}`;
  return `${base}${normalized}`;
}

export function serializeJsonLd(data: Record<string, unknown>): string {
  return JSON.stringify(data).replace(/</g, '\\u003c');
}

interface BuildPageMetadataOptions {
  title: NonNullable<Metadata['title']>;
  description: string;
  path: string;
  keywords?: string[];
  image?: string | null;
  imageAlt?: string;
  type?: 'website' | 'article';
  noIndex?: boolean;
}

function resolveTitleText(title: NonNullable<Metadata['title']>): string {
  if (typeof title === 'string') {
    return title.includes(SITE_SHORT_NAME) ? title : `${title} | ${SITE_NAME}`;
  }
  if ('absolute' in title && title.absolute) return title.absolute;
  if ('default' in title && title.default) return title.default;
  return SITE_NAME;
}

export function buildPageMetadata({
  title,
  description,
  path,
  keywords,
  image,
  imageAlt,
  type = 'website',
  noIndex = false,
}: BuildPageMetadataOptions): Metadata {
  const canonicalUrl = toAbsoluteUrl(path);
  const ogTitle = resolveTitleText(title);
  const ogImageUrl = toAbsoluteUrl(image || DEFAULT_OG_IMAGE_PATH);

  return {
    title,
    description,
    keywords,
    alternates: {
      canonical: canonicalUrl,
    },
    robots: noIndex
      ? { index: false, follow: true }
      : {
          index: true,
          follow: true,
          googleBot: {
            index: true,
            follow: true,
            'max-image-preview': 'large',
            'max-snippet': -1,
            'max-video-preview': -1,
          },
        },
    openGraph: {
      type,
      locale: 'es_VE',
      siteName: SITE_NAME,
      url: canonicalUrl,
      title: ogTitle,
      description,
      images: [
        {
          url: ogImageUrl,
          width: 1200,
          height: 630,
          alt: imageAlt || `${ogTitle} — ${SITE_NAME}`,
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title: ogTitle,
      description,
      images: [ogImageUrl],
    },
  };
}

export function buildOrganizationGraphJsonLd({
  contactEmail,
  whatsapp,
}: {
  contactEmail?: string;
  whatsapp?: string;
}): Record<string, unknown> {
  const siteUrl = getSafeSiteUrl();
  const cleanPhone = whatsapp ? `+${whatsapp.replace(/\D/g, '')}` : undefined;

  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'ProfessionalService',
        '@id': `${siteUrl}/#organization`,
        name: SITE_NAME,
        alternateName: SITE_SHORT_NAME,
        url: siteUrl,
        logo: {
          '@type': 'ImageObject',
          url: toAbsoluteUrl('/images/logo-zaga.png'),
        },
        image: toAbsoluteUrl(DEFAULT_OG_IMAGE_PATH),
        description:
          'Estudio creativo de contenido estratégico para redes sociales, dirección visual, pauta publicitaria y formación online con inteligencia artificial.',
        email: contactEmail || 'hola@zagaestudio.com',
        ...(cleanPhone && cleanPhone.length > 5 ? { telephone: cleanPhone } : {}),
        areaServed: 'Latinoamérica y España',
        knowsAbout: [
          'Gestión de redes sociales',
          'Pauta publicitaria en Meta Ads',
          'Dirección visual y branding editorial',
          'Sistemas de contenido con inteligencia artificial',
          'Formación digital',
        ],
        contactPoint: {
          '@type': 'ContactPoint',
          contactType: 'customer service',
          availableLanguage: ['es'],
          ...(contactEmail ? { email: contactEmail } : {}),
          ...(cleanPhone && cleanPhone.length > 5 ? { telephone: cleanPhone } : {}),
        },
      },
      {
        '@type': 'WebSite',
        '@id': `${siteUrl}/#website`,
        url: siteUrl,
        name: SITE_NAME,
        inLanguage: 'es',
        publisher: {
          '@id': `${siteUrl}/#organization`,
        },
      },
    ],
  };
}

export function buildBreadcrumbJsonLd(
  items: Array<{ name: string; path: string }>
): Record<string, unknown> {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, idx) => ({
      '@type': 'ListItem',
      position: idx + 1,
      name: item.name,
      item: toAbsoluteUrl(item.path),
    })),
  };
}

export function buildCollectionJsonLd({
  name,
  description,
  path,
  items,
}: {
  name: string;
  description: string;
  path: string;
  items: Array<{
    name: string;
    description?: string;
    path: string;
    image?: string;
  }>;
}): Record<string, unknown> {
  const siteUrl = getSafeSiteUrl();
  const pageUrl = toAbsoluteUrl(path);

  return {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    '@id': `${pageUrl}#webpage`,
    url: pageUrl,
    name,
    description,
    inLanguage: 'es',
    isPartOf: { '@id': `${siteUrl}/#website` },
    mainEntity: {
      '@type': 'ItemList',
      numberOfItems: items.length,
      itemListElement: items.map((item, idx) => ({
        '@type': 'ListItem',
        position: idx + 1,
        url: toAbsoluteUrl(item.path),
        name: item.name,
        ...(item.description ? { description: item.description } : {}),
        ...(item.image ? { image: toAbsoluteUrl(item.image) } : {}),
      })),
    },
  };
}

export function buildServicePageJsonLd(
  service: ServiceItem
): Record<string, unknown> {
  const siteUrl = getSafeSiteUrl();
  const pageUrl = toAbsoluteUrl(`/servicios/${service.slug}`);

  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Service',
        '@id': `${pageUrl}#service`,
        name: service.title,
        description: service.description,
        serviceType: service.shortTitle,
        url: pageUrl,
        image: service.heroImage,
        provider: { '@id': `${siteUrl}/#organization` },
        areaServed: 'Latinoamérica y España',
        hasOfferCatalog: {
          '@type': 'OfferCatalog',
          name: `Alcance de ${service.shortTitle}`,
          itemListElement: service.capabilities.map((cap) => ({
            '@type': 'Offer',
            itemOffered: {
              '@type': 'Service',
              name: cap,
            },
          })),
        },
      },
      {
        '@type': 'FAQPage',
        mainEntity: service.faqs.map((faq) => ({
          '@type': 'Question',
          name: faq.q,
          acceptedAnswer: {
            '@type': 'Answer',
            text: faq.a,
          },
        })),
      },
      buildBreadcrumbJsonLd([
        { name: 'Inicio', path: '/' },
        { name: 'Servicios', path: '/servicios' },
        { name: service.title, path: `/servicios/${service.slug}` },
      ]),
    ],
  };
}

export function buildCoursePageJsonLd({
  course,
  price,
  isLaunchActive,
  faqs,
}: {
  course: PublicCourse;
  price: number;
  isLaunchActive: boolean;
  faqs?: Array<{ q: string; a: string }>;
}): Record<string, unknown> {
  const siteUrl = getSafeSiteUrl();
  const pageUrl = toAbsoluteUrl(`/curso/${course.slug}`);
  const description =
    course.description ||
    course.subtitle ||
    'Formación grabada y sistemas prácticos en estrategia, dirección visual y flujos de trabajo.';

  const graph: Array<Record<string, unknown>> = [
    {
      '@type': 'Course',
      '@id': `${pageUrl}#course`,
      name: course.title,
      description,
      url: pageUrl,
      inLanguage: 'es',
      ...(course.cover_image_url ? { image: toAbsoluteUrl(course.cover_image_url) } : {}),
      provider: { '@id': `${siteUrl}/#organization` },
      offers: {
        '@type': 'Offer',
        price: Number(price).toFixed(2),
        priceCurrency: 'USD',
        availability: 'https://schema.org/InStock',
        url: toAbsoluteUrl(`/curso/pago?curso=${course.slug}`),
        category: isLaunchActive ? 'Preventa' : 'Pago único',
      },
      hasCourseInstance: {
        '@type': 'CourseInstance',
        courseMode: 'Online',
        courseWorkload: 'A tu ritmo',
      },
      ...(course.modules.length > 0
        ? {
            syllabusSections: course.modules.map((mod) => ({
              '@type': 'Syllabus',
              name: mod.title,
              ...(mod.description ? { description: mod.description } : {}),
            })),
          }
        : {}),
    },
    buildBreadcrumbJsonLd([
      { name: 'Inicio', path: '/' },
      { name: 'Cursos', path: '/curso' },
      { name: course.title, path: `/curso/${course.slug}` },
    ]),
  ];

  if (faqs && faqs.length > 0) {
    graph.push({
      '@type': 'FAQPage',
      mainEntity: faqs.map((faq) => ({
        '@type': 'Question',
        name: faq.q,
        acceptedAnswer: {
          '@type': 'Answer',
          text: faq.a,
        },
      })),
    });
  }

  return {
    '@context': 'https://schema.org',
    '@graph': graph,
  };
}
