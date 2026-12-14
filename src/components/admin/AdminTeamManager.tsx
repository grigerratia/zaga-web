'use client';

import { FormEvent, useState } from 'react';
import { useRouter } from 'next/navigation';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  ShieldCheck,
  UserMinus,
  UserPlus,
} from 'lucide-react';
import {
  inviteAdminAction,
  revokeAdminAction,
} from '@/app/(admin)/admin/actions';
import { EASE_ZAGA } from '@/components/motion/MotionPrimitives';
import styles from './AdminUI.module.scss';

export interface AdminMemberRow {
  id: string;
  email: string;
  full_name: string | null;
  created_at: string;
}

export function AdminTeamManager({
  admins,
  currentUserId,
}: {
  admins: AdminMemberRow[];
  currentUserId: string;
}) {
  const router = useRouter();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const [revokingId, setRevokingId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{
    type: 'ok' | 'err';
    text: string;
  } | null>(null);

  async function handleInvite(e: FormEvent) {
    e.preventDefault();
    if (busy || !fullName.trim() || !email.trim()) return;
    setBusy(true);
    setFeedback(null);

    try {
      const res = await inviteAdminAction({
        full_name: fullName.trim(),
        email: email.trim(),
      });
      if (!res.ok) {
        setFeedback({ type: 'err', text: res.error });
        return;
      }
      setFullName('');
      setEmail('');
      setFeedback({
        type: 'ok',
        text: res.message ?? 'Administrador agregado.',
      });
      router.refresh();
    } catch {
      setFeedback({
        type: 'err',
        text: 'Error de conexión al invitar administrador.',
      });
    } finally {
      setBusy(false);
    }
  }

  async function handleRevoke(member: AdminMemberRow) {
    if (
      !confirm(
        `¿Quitar permisos de administrador a ${member.full_name || member.email}?`
      )
    ) {
      return;
    }
    setRevokingId(member.id);
    setFeedback(null);

    try {
      const res = await revokeAdminAction(member.id);
      if (!res.ok) {
        setFeedback({ type: 'err', text: res.error });
        return;
      }
      setFeedback({
        type: 'ok',
        text: res.message ?? 'Permisos revocados.',
      });
      router.refresh();
    } catch {
      setFeedback({
        type: 'err',
        text: 'Error de conexión al revocar acceso.',
      });
    } finally {
      setRevokingId(null);
    }
  }

  return (
    <section className={styles.panelCard} aria-label="Equipo administrador">
      <div className={styles.panelHeader}>
        <div>
          <h2 className={styles.panelTitle}>Equipo administrador</h2>
          <p className={styles.subtitle}>
            Solo un administrador existente puede invitar o retirar cuentas con
            acceso a este panel.
          </p>
        </div>

        <span className={styles.badge}>
          <ShieldCheck size={14} strokeWidth={2} />
          {admins.length} {admins.length === 1 ? 'admin activo' : 'admins activos'}
        </span>
      </div>

      <AnimatePresence mode="wait">
        {feedback && (
          <motion.div
            key={`${feedback.type}-${feedback.text}`}
            className={`${styles.alert} ${
              feedback.type === 'ok' ? styles.alertOk : ''
            }`}
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.25, ease: EASE_ZAGA }}
            role={feedback.type === 'err' ? 'alert' : 'status'}
          >
            {feedback.type === 'ok' ? (
              <CheckCircle2 size={17} strokeWidth={2} />
            ) : (
              <AlertCircle size={17} strokeWidth={2} />
            )}
            <div className={styles.alertBody}>{feedback.text}</div>
          </motion.div>
        )}
      </AnimatePresence>

      <form onSubmit={handleInvite} className={styles.formStack}>
        <div className={styles.formGridTwo}>
          <div className={styles.fieldGroup}>
            <label htmlFor="admin-invite-name" className={styles.fieldLabel}>
              Nombre completo
            </label>
            <div className={styles.underlineControl}>
              <input
                id="admin-invite-name"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Ej. María Pérez"
                required
                className={styles.cleanInput}
              />
            </div>
          </div>

          <div className={styles.fieldGroup}>
            <label htmlFor="admin-invite-email" className={styles.fieldLabel}>
              Correo electrónico
            </label>
            <div className={styles.underlineControl}>
              <input
                id="admin-invite-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="nombre@zagaestudio.com"
                required
                className={styles.cleanInput}
              />
            </div>
          </div>
        </div>

        <div className={styles.formFooterRow}>
          <button
            type="submit"
            disabled={busy || !fullName.trim() || !email.trim()}
            className={styles.btnNavy}
          >
            {busy ? (
              <>
                <Loader2 size={15} strokeWidth={2.2} className={styles.spinIcon} />
                Enviando acceso...
              </>
            ) : (
              <>
                <UserPlus size={15} strokeWidth={2.2} />
                Invitar administrador
              </>
            )}
          </button>
        </div>
      </form>

      <div className={styles.tableWrap} style={{ marginTop: '1.5rem' }}>
        <table className={styles.table}>
          <thead>
            <tr>
              <th>Administrador</th>
              <th>Rol</th>
              <th>Acciones</th>
            </tr>
          </thead>
          <tbody>
            {admins.map((member) => {
              const isSelf = member.id === currentUserId;
              const isLast = admins.length <= 1;
              return (
                <tr key={member.id}>
                  <td>
                    <span className={styles.cellPrimary}>
                      {member.full_name?.trim() || 'Administrador ZAGA'}
                      {isSelf ? ' (Tú)' : ''}
                    </span>
                    <span className={styles.cellSub}>{member.email}</span>
                  </td>
                  <td>
                    <span className={`${styles.badge} ${styles.badgeActive}`}>
                      Superadmin
                    </span>
                  </td>
                  <td>
                    {isSelf ? (
                      <span className={styles.cellDate}>Sesión actual</span>
                    ) : (
                      <button
                        type="button"
                        disabled={isLast || revokingId === member.id}
                        onClick={() => void handleRevoke(member)}
                        className={styles.btnSmGhost}
                        style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}
                      >
                        <UserMinus size={14} strokeWidth={2} />
                        {revokingId === member.id
                          ? 'Quitando...'
                          : 'Quitar acceso'}
                      </button>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}
