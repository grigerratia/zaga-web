import { redirect } from 'next/navigation';
import { requireSuperadminPage } from '@/lib/auth/guards';
import {
  getFirstAllowedAdminRoute,
  hasAdminPermission,
  resolveAdminAccess,
} from '@/lib/auth/permissions';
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
  const { supabase, user, isMaster, permissions } =
    await requireSuperadminPage();
  const access = { isMaster, permissions };

  const canManageSettings = hasAdminPermission(access, 'settings');
  const canManageTeam = hasAdminPermission(access, 'team');

  if (!canManageSettings && !canManageTeam) {
    redirect(getFirstAllowedAdminRoute(access));
  }

  const admin = createAdminClient();

  const [settingsResult, adminRowsResult] = await Promise.all([
    canManageSettings
      ? supabase.from('site_settings').select('*').eq('id', 1).single()
      : Promise.resolve({ data: null }),
    canManageTeam
      ? admin
          .from('profiles')
          .select('id, email, full_name, created_at')
          .eq('role', 'superadmin')
          .order('created_at', { ascending: true })
      : Promise.resolve({ data: [] }),
  ]);

  const settings = settingsResult.data;
  const initialMethods = (settings?.payment_methods as PaymentMethod[]) ?? [];
  const activeCount = initialMethods.filter((m) => m.active).length;

  const rawAdmins = (adminRowsResult.data ?? []) as Array<{
    id: string;
    email: string;
    full_name: string | null;
    created_at: string;
  }>;

  const authResults = canManageTeam
    ? await Promise.all(
        rawAdmins.map((row) => admin.auth.admin.getUserById(row.id))
      )
    : [];

  const admins: AdminMemberRow[] = rawAdmins.map((row, idx) => {
    const authUser = authResults[idx]?.data?.user ?? null;
    const memberAccess = resolveAdminAccess(authUser);
    return {
      ...row,
      isMaster: memberAccess.isMaster,
      permissions: memberAccess.permissions,
      hasSignedIn: Boolean(authUser?.last_sign_in_at),
    };
  });

  return (
    <div className={styles.pageStack}>
      <header className={styles.headerBar}>
        <div className={styles.headerText}>
          <h1 className={styles.title}>
            Configuración<span className={styles.accentDot}>.</span>
          </h1>
        </div>

        <div className={styles.headerCounters}>
          {canManageSettings && (
            <span className={styles.counterPill}>
              Métodos activos <strong>{activeCount}</strong>
            </span>
          )}
          {canManageTeam && (
            <span className={styles.counterPill}>
              Admins activos <strong>{admins.length}</strong>
            </span>
          )}
        </div>
      </header>

      {canManageSettings && (
        <SettingsForm
          initialWhatsapp={settings?.whatsapp_number ?? '584120837354'}
          initialEmail={settings?.contact_email ?? 'hola@zagaestudio.com'}
          initialMethods={initialMethods}
        />
      )}

      {canManageTeam && (
        <AdminTeamManager
          admins={admins}
          currentUserId={user.id}
          currentUserIsMaster={isMaster}
        />
      )}
    </div>
  );
}
