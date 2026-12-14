import { Download } from 'lucide-react';
import { requireSuperadminPage } from '@/lib/auth/guards';
import { createClient } from '@/lib/supabase/server';
import { EnrollmentsTable } from '@/components/admin/EnrollmentsTable';
import styles from '@/components/admin/AdminUI.module.scss';

export default async function AdminStudentsPage() {
  await requireSuperadminPage('students');
  const supabase = await createClient();

  const { data: enrollments } = await supabase
    .from('enrollments')
    .select('*, courses(title)')
    .order('created_at', { ascending: false });

  const rows = enrollments ?? [];
  const pendingCount = rows.filter(
    (r) => r.status === 'registered' || r.status === 'payment_sent'
  ).length;

  return (
    <div className={styles.pageStack}>
      <header className={styles.headerBar}>
        <div className={styles.headerText}>
          <h1 className={styles.title}>
            Alumnos<span className={styles.accentDot}>.</span>
          </h1>
          <p className={styles.subtitle}>
            Al cambiar un registro a <strong>Pagado</strong>, enviamos su acceso
            al aula automáticamente.
          </p>
        </div>

        <div className={styles.headerActions}>
          {pendingCount > 0 && (
            <span
              className={`${styles.counterPill} ${styles.counterPillAlert}`}
            >
              Por validar <strong>{pendingCount}</strong>
            </span>
          )}
          <a href="/api/export/enrollments" className={styles.btnNavy}>
            <Download size={15} strokeWidth={2.2} />
            Exportar CSV
          </a>
        </div>
      </header>

      <EnrollmentsTable enrollments={rows} />
    </div>
  );
}
