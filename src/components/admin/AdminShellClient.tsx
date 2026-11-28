'use client';

import { type ReactNode, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  BookOpen,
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
import styles from './AdminShell.module.scss';

const NAV_ITEMS = [
  { href: '/admin', label: 'Resumen', icon: LayoutDashboard, exact: true },
  { href: '/admin/cursos', label: 'Cursos, Clases y Pruebas', icon: BookOpen },
  { href: '/admin/alumnos', label: 'Alumnos y Pagos', icon: Users },
  { href: '/admin/mensajes', label: 'Mensajes de Contacto', icon: Mail },
  { href: '/admin/configuracion', label: 'Configuración', icon: Settings },
] as const;

export function AdminShellClient({
  displayName,
  displayEmail,
  initials,
  children,
}: {
  displayName: string;
  displayEmail: string;
  initials: string;
  children: ReactNode;
}) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className={styles.shell}>
      {/* Barra móvil */}
      <header className={styles.mobileTopBar}>
        <div className={styles.mobileBrand}>
          <span>ZAGA · Admin</span>
          <strong>Panel de control</strong>
        </div>
        <button
          type="button"
          className={styles.mobileMenuBtn}
          onClick={() => setMobileOpen(true)}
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

      {/* Sidebar oscuro */}
      <aside
        data-lenis-prevent
        className={`${styles.sidebar} ${
          mobileOpen ? styles.sidebarOpen : ''
        }`}
      >
        <div className={styles.sidebarTopRow}>
          <Link
            href="/admin"
            className={styles.brandMark}
            onClick={() => setMobileOpen(false)}
          >
            ZAGA<span>.admin</span>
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
            Home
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

        <span className={styles.navSectionLabel}>Gestión del estudio</span>

        <nav
          data-lenis-prevent
          className={styles.sidebarNav}
          aria-label="Navegación de administración"
        >
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive =
              'exact' in item && item.exact
                ? pathname === item.href
                : pathname === item.href || pathname.startsWith(`${item.href}/`);

            return (
              <Link
                key={item.href}
                href={item.href}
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
          <form action="/auth/signout" method="post">
            <button type="submit" className={styles.signoutBtn}>
              <LogOut size={14} strokeWidth={2} />
              Cerrar sesión
            </button>
          </form>
        </div>
      </aside>

      {/* Área principal */}
      <main className={styles.mainWorkspace}>
        <div className={styles.workspaceInner}>{children}</div>
      </main>
    </div>
  );
}