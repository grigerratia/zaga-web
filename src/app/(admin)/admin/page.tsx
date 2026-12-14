import Link from 'next/link';
import {
  ArrowUpRight,
  BookOpen,
  Download,
  Mail,
  Users,
} from 'lucide-react';
import { requireSuperadminPage } from '@/lib/auth/guards';
import { hasAdminPermission } from '@/lib/auth/permissions';
import { createClient } from '@/lib/supabase/server';
import styles from '@/components/admin/AdminUI.module.scss';

export default async function AdminOverviewPage() {
  const { isMaster, permissions } = await requireSuperadminPage('overview');
  const access = { isMaster, permissions };
  const canCourses = hasAdminPermission(access, 'courses');
  const canStudents = hasAdminPermission(access, 'students');
  const canMessages = hasAdminPermission(access, 'messages');

  const supabase = await createClient();

  const [
    { count: totalEnrollments },
    { count: pendingEnrollments },
    { count: activeStudents },
    { count: newLeads },
  ] = await Promise.all([
    supabase.from('enrollments').select('*', { count: 'exact', head: true }),
    supabase
      .from('enrollments')
      .select('*', { count: 'exact', head: true })
      .in('status', ['registered', 'payment_sent']),
    supabase
      .from('enrollments')
      .select('*', { count: 'exact', head: true })
      .in('status', ['paid', 'active']),
    supabase
      .from('contact_leads')
      .select('*', { count: 'exact', head: true })
      .eq('status', 'new'),
  ]);

  const stats = [
    {
      label: 'Registros totales',
      value: totalEnrollments ?? 0,
      hint: 'Histórico',
      href: canStudents ? '/admin/alumnos' : '/admin',
      tone: 'default' as const,
    },
    {
      label: 'Pendientes de pago',
      value: pendingEnrollments ?? 0,
      hint: 'Por validar',
      href: canStudents ? '/admin/alumnos' : '/admin',
      tone: (pendingEnrollments ?? 0) > 0 ? ('alert' as const) : ('default' as const),
    },
    {
      label: 'Alumnos con acceso',
      value: activeStudents ?? 0,
      hint: 'En aula',
      href: canStudents ? '/admin/alumnos' : '/admin',
      tone: 'cyan' as const,
    },
    {
      label: 'Contactos nuevos',
      value: newLeads ?? 0,
      hint: 'Sin leer',
      href: canMessages ? '/admin/mensajes' : '/admin',
      tone: (newLeads ?? 0) > 0 ? ('alert' as const) : ('default' as const),
    },
  ];

  return (
    <div className={styles.pageStack}>
      <header className={styles.headerBar}>
        <div className={styles.headerText}>
          <h1 className={styles.title}>
            Resumen<span className={styles.accentDot}>.</span>
          </h1>
        </div>

        {canCourses && (
          <div className={styles.headerActions}>
            <Link href="/admin/cursos" className={styles.btnPrimary}>
              <BookOpen size={15} strokeWidth={2.2} />
              Gestionar cursos
            </Link>
          </div>
        )}
      </header>

      <section className={styles.statsGrid} aria-label="Métricas clave">
        {stats.map((stat) => (
          <Link
            key={stat.label}
            href={stat.href}
            className={`${styles.statCard} ${
              stat.tone === 'alert'
                ? styles.statAlert
                : stat.tone === 'cyan'
                  ? styles.statAccentCyan
                  : ''
            }`}
          >
            <div className={styles.statTop}>
              <span className={styles.statLabel}>{stat.label}</span>
              <ArrowUpRight
                size={15}
                strokeWidth={2}
                className={styles.statArrow}
                aria-hidden="true"
              />
            </div>

            <div className={styles.statValueRow}>
              <span className={styles.statValue}>{stat.value}</span>
              <span className={styles.statHint}>{stat.hint}</span>
            </div>
          </Link>
        ))}
      </section>

      <section className={styles.panelCard} aria-label="Accesos rápidos">
        <div className={styles.panelHeader}>
          <h2 className={styles.panelTitle}>Accesos rápidos</h2>
        </div>

        <div className={styles.actionsRow}>
          {canCourses && (
            <Link href="/admin/cursos" className={styles.btnNavy}>
              <BookOpen size={15} strokeWidth={2} />
              Cursos y clases
            </Link>
          )}
          {canStudents && (
            <>
              <Link href="/admin/alumnos" className={styles.btnGhost}>
                <Users size={15} strokeWidth={2} />
                Validar pagos
              </Link>
              <a href="/api/export/enrollments" className={styles.btnGhost}>
                <Download size={15} strokeWidth={2} />
                Exportar CSV
              </a>
            </>
          )}
          {canMessages && (
            <Link href="/admin/mensajes" className={styles.btnGhost}>
              <Mail size={15} strokeWidth={2} />
              Mensajes
            </Link>
          )}
        </div>
      </section>
    </div>
  );
}
