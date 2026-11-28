import { createClient } from '@/lib/supabase/server';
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
  const supabase = await createClient();
  const { data: settings } = await supabase
    .from('site_settings')
    .select('whatsapp_number')
    .eq('id', 1)
    .maybeSingle();

  const whatsapp =
    settings?.whatsapp_number ??
    process.env.NEXT_PUBLIC_WHATSAPP_NUMBER ??
    '584120837354';

  return (
    <div className="zaga-public">
      <ScrollProgress />
      <Navbar />
      {children}
      <Footer whatsapp={whatsapp} />
      <WhatsAppFloat phone={whatsapp} />
    </div>
  );
}