import type { Metadata } from 'next';
import { Outfit, Plus_Jakarta_Sans } from 'next/font/google';
import { getSafeSiteUrl } from '@/lib/security';
import { DEFAULT_OG_IMAGE_PATH, SITE_NAME } from '@/lib/seo';
import './globals.css';

const outfit = Outfit({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700', '800'],
  variable: '--font-display',
  display: 'swap',
});

const jakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-body',
  display: 'swap',
});

const siteUrl = getSafeSiteUrl();

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: `${SITE_NAME} | Estrategia, Dirección Visual y Cursos`,
    template: `%s | ${SITE_NAME}`,
  },
  description:
    'Estudio creativo de estrategia digital, gestión de redes sociales, pauta publicitaria y cursos online con inteligencia artificial.',
  keywords: [
    'estudio creativo',
    'gestión de redes sociales',
    'pauta publicitaria',
    'Meta Ads',
    'dirección visual',
    'cursos con inteligencia artificial',
    'ZAGA Estudio Creativo',
  ],
  authors: [{ name: SITE_NAME, url: siteUrl }],
  creator: SITE_NAME,
  publisher: SITE_NAME,
  robots: {
    index: true,
    follow: true,
  },
  openGraph: {
    type: 'website',
    locale: 'es_VE',
    siteName: SITE_NAME,
    title: `${SITE_NAME} | Estrategia, Dirección Visual y Cursos`,
    description:
      'Estudio creativo de estrategia digital, gestión de redes sociales, pauta publicitaria y cursos online con inteligencia artificial.',
    images: [
      {
        url: DEFAULT_OG_IMAGE_PATH,
        width: 1200,
        height: 630,
        alt: `${SITE_NAME} — Estrategia, Dirección Visual y Formación`,
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: `${SITE_NAME} | Estrategia, Dirección Visual y Cursos`,
    description:
      'Estudio creativo de estrategia digital, redes sociales, pauta y cursos con inteligencia artificial.',
    images: [DEFAULT_OG_IMAGE_PATH],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="es"
      suppressHydrationWarning
      className={`${outfit.variable} ${jakarta.variable}`}
    >
      <body
        suppressHydrationWarning
        style={{ fontFamily: 'var(--font-body), sans-serif', margin: 0 }}
      >
        {children}
      </body>
    </html>
  );
}
