import { requireSuperadminPage } from '@/lib/auth/guards';
import { createAdminClient } from '@/lib/supabase/admin';
import {
  SettingsForm,
  type PaymentMethod,
} from '@/components/admin/SettingsForm';
import {
  AdminTeamManager,
  type AdminMemberRow,
} from '@/components/admin/AdminTeamManager';
import styles from '@/components/admin/AdminUI.module.scss';

export default async function AdminSettingsPage() {
  const { supabase, user } = await requireSuperadminPage();
  const admin = createAdminClient();

  const [{ data: settings }, { data: adminRows }] = await Promise.all([
    supabase.from('site_settings').select('*').eq('id', 1).single(),
    admin
      .from('profiles')
      .select('id, email, full_name, created_at')
      .eq('role', 'superadmin')
      .order('created_at', { ascending: true }),
  ]);

  const initialMethods = (settings?.payment_methods as PaymentMethod[]) ?? [];
  const activeCount = initialMethods.filter((m) => m.active).length;
  const admins = (adminRows ?? []) as AdminMemberRow[];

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

      <AdminTeamManager admins={admins} currentUserId={user.id} />
    </div>
  );
}
