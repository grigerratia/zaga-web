import { requireSuperadminPage } from '@/lib/auth/guards';
import { AdminShellClient } from '@/components/admin/AdminShellClient';

function getInitials(name: string, email: string) {
  const source = name.trim() || email;
  return source
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? '')
    .join('');
}

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { user, profile, isMaster, permissions } =
    await requireSuperadminPage();

  const displayName = profile.full_name?.trim() || 'Administrador ZAGA';
  const displayEmail = profile.email ?? user.email ?? '';

  return (
    <AdminShellClient
      userId={user.id}
      displayName={displayName}
      displayEmail={displayEmail}
      initials={getInitials(displayName, displayEmail)}
      isMaster={isMaster}
      permissions={permissions}
    >
      {children}
    </AdminShellClient>
  );
}
