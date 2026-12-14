'use client';

import { type ReactNode, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  BookOpen,
  Compass,
  GraduationCap,
  Home,
  LayoutDashboard,
  LogOut,
  Mail,
  Menu,
  Settings,
  Users,
  X,
} from 'lucide-react';
import {
  hasAdminPermission,
  type AdminPermission,
} from '@/lib/auth/permissions';
import { AdminOnboardingTour } from './AdminOnboardingTour';
import styles from './AdminShell.module.scss';

const NAV_ITEMS = [
  {
    href: '/admin',
    label: 'Resumen',
    icon: LayoutDashboard,
    tourId: 'overview',
    requiredPerm: 'overview' as AdminPermission,
    exact: true,
  },
  {
    href: '/admin/cursos',
    label: 'Cursos y Clases',
    icon: BookOpen,
    tourId: 'courses',
    requiredPerm: 'courses' as AdminPermission,
  },
  {
    href: '/admin/alumnos',
    label: 'Alumnos y Pagos',
    icon: Users,
    tourId: 'students',
    requiredPerm: 'students' as AdminPermission,
  },
  {
    href: '/admin/mensajes',
    label: 'Mensajes',
    icon: Mail,
    tourId: 'messages',
    requiredPerm: 'messages' as AdminPermission,
  },
  {
    href: '/admin/configuracion',
    label: 'Configuración',
    icon: Settings,
    tourId: 'settings',
    requiredAny: ['settings', 'team'] as AdminPermission[],
  },
];

export function AdminShellClient({
  userId,
  displayName,
  displayEmail,
  initials,
  isMaster,
  permissions,
  children,
}: {
  userId: string;
  displayName: string;
  displayEmail: string;
  initials: string;
  isMaster: boolean;
  permissions: AdminPermission[];
  children: ReactNode;
}) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [tourOpen, setTourOpen] = useState(false);

  const visibleNavItems = useMemo(() => {
    const access = { isMaster, permissions };
    return NAV_ITEMS.filter((item) => {
      if (item.requiredAny) {
        return item.requiredAny.some((p) => hasAdminPermission(access, p));
      }
      if (item.requiredPerm) {
        return hasAdminPermission(access, item.requiredPerm);
      }
      return true;
    });
  }, [isMaster, permissions]);

  const allowedTourIds = useMemo(
    () => visibleNavItems.map((i) => i.tourId),
    [visibleNavItems]
  );

  useEffect(() => {
    if (!mobileOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [mobileOpen]);

  return (
    <div className={styles.shell}>
      <header className={styles.mobileTopBar}>
        <Link href="/admin" className={styles.mobileBrand}>
          <img
            src="/images/logo-zaga-white.png"
            alt="ZAGA Estudio Creativo"
            className={styles.brandLogoSm}
          />
          <span className={styles.adminTag}>
            {isMaster ? 'Master' : 'Admin'}
          </span>
        </Link>

        <button
          type="button"
          className={styles.mobileMenuBtn}
          onClick={() => setMobileOpen(true)}
          aria-expanded={mobileOpen}
          aria-label="Abrir menú de administración"
        >
          <Menu size={15} strokeWidth={2} />
          Menú
        </button>
      </header>

      {mobileOpen && (
        <div
          className={styles.drawerBackdrop}
          onClick={() => setMobileOpen(false)}
          aria-hidden="true"
        />
      )}

      <aside
        data-lenis-prevent
        className={`${styles.sidebar} ${
          mobileOpen ? styles.sidebarOpen : ''
        }`}
      >
        <div className={styles.sidebarTopRow}>
          <Link
            href="/admin"
            className={styles.brandLink}
            onClick={() => setMobileOpen(false)}
          >
            <img
              src="/images/logo-zaga-white.png"
              alt="ZAGA Estudio Creativo"
              className={styles.brandLogo}
            />
            <span className={styles.adminTag}>
              {isMaster ? 'Master' : 'Admin'}
            </span>
          </Link>

          <button
            type="button"
            className={styles.closeDrawerBtn}
            onClick={() => setMobileOpen(false)}
            aria-label="Cerrar menú"
          >
            <X size={16} strokeWidth={2} />
          </button>
        </div>

        <div className={styles.profileCard}>
          <div className={styles.profileAvatar}>{initials}</div>
          <div className={styles.profileMeta}>
            <strong>{displayName}</strong>
            <small>{displayEmail}</small>
          </div>
        </div>

        <div className={styles.quickLinksGrid}>
          <Link
            href="/"
            className={styles.quickLink}
            onClick={() => setMobileOpen(false)}
          >
            <Home size={13} strokeWidth={2} />
            Inicio
          </Link>
          <Link
            href="/curso/aula"
            className={styles.quickLink}
            onClick={() => setMobileOpen(false)}
          >
            <GraduationCap size={14} strokeWidth={2} />
            Aula
          </Link>
        </div>

        <nav
          data-lenis-prevent
          className={styles.sidebarNav}
          aria-label="Navegación de administración"
        >
          {visibleNavItems.map((item) => {
            const Icon = item.icon;
            const isActive = item.exact
              ? pathname === item.href
              : pathname === item.href || pathname.startsWith(`${item.href}/`);

            return (
              <Link
                key={item.href}
                href={item.href}
                data-tour={item.tourId}
                aria-current={isActive ? 'page' : undefined}
                className={`${styles.navItem} ${
                  isActive ? styles.active : ''
                }`}
                onClick={() => setMobileOpen(false)}
              >
                <Icon size={17} strokeWidth={2} />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className={styles.sidebarFooter}>
          <button
            type="button"
            className={styles.tourBtn}
            onClick={() => {
              setMobileOpen(false);
              setTourOpen(true);
            }}
          >
            <Compass size={14} strokeWidth={2} />
            Guía rápida
          </button>

          <form action="/auth/signout" method="post">
            <button type="submit" className={styles.signoutBtn}>
              <LogOut size={14} strokeWidth={2} />
              Cerrar sesión
            </button>
          </form>
        </div>
      </aside>

      <main className={styles.mainWorkspace}>
        <div className={styles.workspaceInner}>{children}</div>
      </main>

      <AdminOnboardingTour
        userId={userId}
        allowedTourIds={allowedTourIds}
        isOpenExternal={tourOpen}
        onCloseExternal={() => setTourOpen(false)}
      />
    </div>
  );
}
