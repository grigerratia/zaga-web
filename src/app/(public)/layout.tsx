import { getPublicSiteSettings } from '@/lib/courses/queries';
import { buildOrganizationGraphJsonLd } from '@/lib/seo';
import { JsonLd } from '@/components/seo/JsonLd';
import { SmoothScrollProvider } from '@/components/motion/SmoothScrollProvider';
import { ScrollProgress } from '@/components/layout/ScrollProgress';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';
import { WhatsAppFloat } from '@/components/layout/WhatsAppFloat';
import '@/styles/public/public.scss';

export default async function PublicLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { whatsapp, contactEmail } = await getPublicSiteSettings();

  return (
    <SmoothScrollProvider>
      <JsonLd data={buildOrganizationGraphJsonLd({ contactEmail, whatsapp })} />
      <div className="zaga-public">
        <ScrollProgress />
        <Navbar />
        {children}
        <Footer whatsapp={whatsapp} contactEmail={contactEmail} />
        <WhatsAppFloat phone={whatsapp} />
      </div>
    </SmoothScrollProvider>
  );
}
