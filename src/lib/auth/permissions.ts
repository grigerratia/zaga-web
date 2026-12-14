export type AdminPermission =
  | 'overview'
  | 'courses'
  | 'students'
  | 'messages'
  | 'settings'
  | 'team';

export const ALL_ADMIN_PERMISSIONS: readonly AdminPermission[] = [
  'overview',
  'courses',
  'students',
  'messages',
  'settings',
  'team',
];

export const ADMIN_PERMISSION_META: Array<{
  id: AdminPermission;
  label: string;
  description: string;
  href: string;
  masterOnly?: boolean;
}> = [
  {
    id: 'overview',
    label: 'Resumen',
    description: 'Métricas generales y accesos rápidos',
    href: '/admin',
  },
  {
    id: 'courses',
    label: 'Cursos y Clases',
    description: 'Crear cursos, módulos, videos y pruebas',
    href: '/admin/cursos',
  },
  {
    id: 'students',
    label: 'Alumnos y Pagos',
    description: 'Validar pagos, enviar accesos y exportar CSV',
    href: '/admin/alumnos',
  },
  {
    id: 'messages',
    label: 'Mensajes',
    description: 'Ver y gestionar solicitudes de contacto',
    href: '/admin/mensajes',
  },
  {
    id: 'settings',
    label: 'Configuración',
    description: 'WhatsApp, correo y métodos de pago',
    href: '/admin/configuracion',
  },
  {
    id: 'team',
    label: 'Equipo administrador',
    description: 'Invitar o gestionar otros administradores',
    href: '/admin/configuracion',
    masterOnly: true,
  },
];

export interface AdminAccess {
  isMaster: boolean;
  permissions: AdminPermission[];
}

const VALID_PERMISSIONS = new Set<string>(ALL_ADMIN_PERMISSIONS);

export function resolveAdminAccess(
  user?: {
    app_metadata?: Record<string, unknown>;
  } | null,
  profileRole?: string
): AdminAccess {
  if (profileRole !== undefined && profileRole !== 'superadmin') {
    return {
      isMaster: false,
      permissions: [],
    };
  }

  const meta = user?.app_metadata;

  if (meta?.zaga_is_master === true) {
    return {
      isMaster: true,
      permissions: [...ALL_ADMIN_PERMISSIONS],
    };
  }

  if (Array.isArray(meta?.zaga_admin_permissions)) {
    const permissions = meta.zaga_admin_permissions.filter(
      (p): p is AdminPermission =>
        typeof p === 'string' && VALID_PERMISSIONS.has(p)
    );
    return {
      isMaster: false,
      permissions,
    };
  }

  // Fallback seguro para cuentas superadmin previas sin zaga_admin_permissions explícito (nunca Master)
  return {
    isMaster: false,
    permissions: [...ALL_ADMIN_PERMISSIONS],
  };
}

export function hasAdminPermission(
  access: AdminAccess,
  perm: AdminPermission
): boolean {
  if (access.isMaster) return true;
  return access.permissions.includes(perm);
}

export function getFirstAllowedAdminRoute(access: AdminAccess): string {
  if (hasAdminPermission(access, 'overview')) return '/admin';
  if (hasAdminPermission(access, 'courses')) return '/admin/cursos';
  if (hasAdminPermission(access, 'students')) return '/admin/alumnos';
  if (hasAdminPermission(access, 'messages')) return '/admin/mensajes';
  if (
    hasAdminPermission(access, 'settings') ||
    hasAdminPermission(access, 'team')
  ) {
    return '/admin/configuracion';
  }
  return '/';
}
