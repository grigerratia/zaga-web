import { Download } from 'lucide-react';
import { createClient } from '@/lib/supabase/server';
import { EnrollmentsTable } from '@/components/admin/EnrollmentsTable';
import styles from '@/components/admin/AdminUI.module.scss';

export default async function AdminStudentsPage() {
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
          <span className={styles.kicker}>Estudiantes · ZAGA</span>
          <h1 className={styles.title}>
            Alumnos e inscripciones<span className={styles.accentDot}>.</span>
          </h1>
          <p className={styles.subtitle}>
            Al cambiar un alumno a <strong>Pagado</strong>, el sistema crea su
            cuenta y le envía su enlace de acceso al aula automáticamente.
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