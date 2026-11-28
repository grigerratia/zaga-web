import Link from 'next/link';
import {
  ArrowUpRight,
  BookOpen,
  Download,
  Mail,
  Users,
} from 'lucide-react';
import { createClient } from '@/lib/supabase/server';
import styles from '@/components/admin/AdminUI.module.scss';

export default async function AdminOverviewPage() {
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
      href: '/admin/alumnos',
      tone: 'default' as const,
    },
    {
      label: 'Pendientes de pago',
      value: pendingEnrollments ?? 0,
      hint: 'Por validar',
      href: '/admin/alumnos',
      tone: (pendingEnrollments ?? 0) > 0 ? ('alert' as const) : ('default' as const),
    },
    {
      label: 'Alumnos con acceso',
      value: activeStudents ?? 0,
      hint: 'En aula',
      href: '/admin/alumnos',
      tone: 'cyan' as const,
    },
    {
      label: 'Contactos nuevos',
      value: newLeads ?? 0,
      hint: 'Sin leer',
      href: '/admin/mensajes',
      tone: (newLeads ?? 0) > 0 ? ('alert' as const) : ('default' as const),
    },
  ];

  return (
    <div className={styles.pageStack}>
      <header className={styles.headerBar}>
        <div className={styles.headerText}>
          <span className={styles.kicker}>Panel Superadmin · ZAGA</span>
          <h1 className={styles.title}>
            Resumen general<span className={styles.accentDot}>.</span>
          </h1>
          <p className={styles.subtitle}>
            Gestiona cursos, videos, evaluaciones, alumnos, mensajes y precios
            desde un solo lugar.
          </p>
        </div>

        <div className={styles.headerActions}>
          <Link href="/admin/cursos" className={styles.btnPrimary}>
            <BookOpen size={15} strokeWidth={2.2} />
            Gestionar cursos
          </Link>
        </div>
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
            <span className={styles.cornerTL} aria-hidden="true" />
            <span className={styles.cornerBR} aria-hidden="true" />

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
        <span className={styles.cornerTL} aria-hidden="true" />
        <span className={styles.cornerBR} aria-hidden="true" />

        <div className={styles.panelHeader}>
          <div>
            <span className={styles.panelKicker}>Operación diaria</span>
            <h2 className={styles.panelTitle}>Accesos rápidos</h2>
          </div>
        </div>

        <div className={styles.actionsRow}>
          <Link href="/admin/cursos" className={styles.btnNavy}>
            <BookOpen size={15} strokeWidth={2} />
            Subir clases y pruebas
          </Link>
          <Link href="/admin/alumnos" className={styles.btnGhost}>
            <Users size={15} strokeWidth={2} />
            Aprobar pagos de alumnos
          </Link>
          <Link href="/admin/mensajes" className={styles.btnGhost}>
            <Mail size={15} strokeWidth={2} />
            Revisar mensajes
          </Link>
          <a href="/api/export/enrollments" className={styles.btnGhost}>
            <Download size={15} strokeWidth={2} />
            Descargar CSV de alumnos
          </a>
        </div>
      </section>
    </div>
  );
}