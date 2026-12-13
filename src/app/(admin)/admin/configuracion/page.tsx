import { createClient } from '@/lib/supabase/server';
import {
  SettingsForm,
  type PaymentMethod,
} from '@/components/admin/SettingsForm';
import styles from '@/components/admin/AdminUI.module.scss';

export default async function AdminSettingsPage() {
  const supabase = await createClient();
  const { data: settings } = await supabase
    .from('site_settings')
    .select('*')
    .eq('id', 1)
    .single();

  const initialMethods = (settings?.payment_methods as PaymentMethod[]) ?? [];
  const activeCount = initialMethods.filter((m) => m.active).length;

  return (
    <div className={styles.pageStack}>
      <header className={styles.headerBar}>
        <div className={styles.headerText}>
          <h1 className={styles.title}>
            Configuración<span className={styles.accentDot}>.</span>
          </h1>
        </div>

        <div className={styles.headerCounters}>
          <span className={styles.counterPill}>
            Métodos activos <strong>{activeCount}</strong>
          </span>
        </div>
      </header>

      <SettingsForm
        initialWhatsapp={settings?.whatsapp_number ?? '584120837354'}
        initialEmail={settings?.contact_email ?? 'hola@zagaestudio.com'}
        initialMethods={initialMethods}
      />
    </div>
  );
}
