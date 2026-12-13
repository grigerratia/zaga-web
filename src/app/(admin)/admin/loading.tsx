import styles from '@/components/admin/AdminUI.module.scss';

export default function AdminLoading() {
  return (
    <div className={styles.panelCard} style={{ color: '#5c6278' }}>
      Cargando sección...
    </div>
  );
}
