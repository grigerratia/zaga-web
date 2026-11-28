import { createClient } from '@/lib/supabase/server';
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
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: profile } = user
    ? await supabase
        .from('profiles')
        .select('full_name, email, role')
        .eq('id', user.id)
        .single()
    : { data: null };

  const displayName = profile?.full_name?.trim() || 'Superadmin ZAGA';
  const displayEmail = profile?.email ?? user?.email ?? '';

  return (
    <AdminShellClient
      displayName={displayName}
      displayEmail={displayEmail}
      initials={getInitials(displayName, displayEmail)}
    >
      {children}
    </AdminShellClient>
  );
}