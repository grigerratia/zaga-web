import { createClient } from '@/lib/supabase/server';
import { LeadsTable } from '@/components/admin/LeadsTable';
import styles from '@/components/admin/AdminUI.module.scss';

export default async function AdminLeadsPage() {
  const supabase = await createClient();

  const { data: leads } = await supabase
    .from('contact_leads')
    .select('*')
    .order('created_at', { ascending: false });

  const allLeads = leads ?? [];
  const newCount = allLeads.filter((l) => l.status === 'new').length;

  return (
    <div className={styles.pageStack}>
      <header className={styles.headerBar}>
        <div className={styles.headerText}>
          <span className={styles.kicker}>CRM · ZAGA</span>
          <h1 className={styles.title}>
            Mensajes y solicitudes<span className={styles.accentDot}>.</span>
          </h1>
          <p className={styles.subtitle}>
            Contactos recibidos desde los formularios públicos de servicios y
            contacto.
          </p>
        </div>

        <div className={styles.headerCounters}>
          <span className={styles.counterPill}>
            Total <strong>{allLeads.length}</strong>
          </span>
          {newCount > 0 && (
            <span
              className={`${styles.counterPill} ${styles.counterPillAlert}`}
            >
              Nuevos <strong>{newCount}</strong>
            </span>
          )}
        </div>
      </header>

      <LeadsTable leads={allLeads} />
    </div>
  );
}