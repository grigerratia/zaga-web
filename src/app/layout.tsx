import type { Metadata } from 'next';
import { Outfit, Plus_Jakarta_Sans } from 'next/font/google';
import { getSafeSiteUrl } from '@/lib/security';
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
    default: 'ZAGA Estudio Creativo',
    template: '%s | ZAGA Estudio Creativo',
  },
  description:
    'Estudio creativo de contenido estratégico para redes sociales, dirección visual y formación con inteligencia artificial.',
  openGraph: {
    type: 'website',
    locale: 'es_VE',
    siteName: 'ZAGA Estudio Creativo',
    title: 'ZAGA Estudio Creativo',
    description:
      'Estudio creativo de contenido estratégico para redes sociales, dirección visual y formación con inteligencia artificial.',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'ZAGA Estudio Creativo',
    description:
      'Estudio creativo de contenido estratégico para redes sociales y formación con IA.',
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
