'use client';

import { FormEvent, Fragment, useState } from 'react';
import { useRouter } from 'next/navigation';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Crown,
  Loader2,
  Mail,
  ShieldCheck,
  SlidersHorizontal,
  UserMinus,
  UserPlus,
} from 'lucide-react';
import {
  inviteAdminAction,
  resendAdminInviteAction,
  revokeAdminAction,
  updateAdminPermissionsAction,
} from '@/app/(admin)/admin/actions';
import {
  ADMIN_PERMISSION_META,
  ALL_ADMIN_PERMISSIONS,
  type AdminPermission,
} from '@/lib/auth/permissions';
import { EASE_ZAGA } from '@/components/motion/MotionPrimitives';
import styles from './AdminUI.module.scss';

export interface AdminMemberRow {
  id: string;
  email: string;
  full_name: string | null;
  created_at: string;
  isMaster: boolean;
  permissions: AdminPermission[];
  hasSignedIn: boolean;
}

const DEFAULT_INVITE_PERMS: AdminPermission[] = [
  'overview',
  'courses',
  'students',
];

function togglePerm(
  list: AdminPermission[],
  perm: AdminPermission
): AdminPermission[] {
  return list.includes(perm)
    ? list.filter((p) => p !== perm)
    : [...list, perm];
}

export function AdminTeamManager({
  admins,
  currentUserId,
  currentUserIsMaster,
}: {
  admins: AdminMemberRow[];
  currentUserId: string;
  currentUserIsMaster: boolean;
}) {
  const router = useRouter();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [invitePerms, setInvitePerms] =
    useState<AdminPermission[]>(DEFAULT_INVITE_PERMS);
  const [busy, setBusy] = useState(false);

  const [editingMemberId, setEditingMemberId] = useState<string | null>(null);
  const [editingPerms, setEditingPerms] = useState<AdminPermission[]>([]);
  const [savingEdit, setSavingEdit] = useState(false);
  const [resendingId, setResendingId] = useState<string | null>(null);
  const [revokingId, setRevokingId] = useState<string | null>(null);

  const [feedback, setFeedback] = useState<{
    type: 'ok' | 'err';
    text: string;
  } | null>(null);

  const selectablePermissions = ADMIN_PERMISSION_META.filter(
    (p) => currentUserIsMaster || !p.masterOnly
  );

  async function handleInvite(e: FormEvent) {
    e.preventDefault();
    if (busy || !fullName.trim() || !email.trim()) return;
    if (invitePerms.length === 0) {
      setFeedback({
        type: 'err',
        text: 'Selecciona al menos un módulo para el administrador.',
      });
      return;
    }

    setBusy(true);
    setFeedback(null);

    try {
      const res = await inviteAdminAction({
        full_name: fullName.trim(),
        email: email.trim(),
        permissions: invitePerms,
      });
      if (!res.ok) {
        setFeedback({ type: 'err', text: res.error });
        return;
      }
      setFullName('');
      setEmail('');
      setInvitePerms(DEFAULT_INVITE_PERMS);
      setFeedback({
        type: 'ok',
        text: res.message ?? 'Administrador invitado.',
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

  async function handleSaveMemberPerms(profileId: string) {
    if (savingEdit || editingPerms.length === 0) return;
    setSavingEdit(true);
    setFeedback(null);

    try {
      const res = await updateAdminPermissionsAction({
        profile_id: profileId,
        permissions: editingPerms,
      });
      if (!res.ok) {
        setFeedback({ type: 'err', text: res.error });
        return;
      }
      setEditingMemberId(null);
      setFeedback({
        type: 'ok',
        text: res.message ?? 'Permisos actualizados.',
      });
      router.refresh();
    } catch {
      setFeedback({
        type: 'err',
        text: 'Error de conexión al actualizar permisos.',
      });
    } finally {
      setSavingEdit(false);
    }
  }

  async function handleResend(member: AdminMemberRow) {
    setResendingId(member.id);
    setFeedback(null);

    try {
      const res = await resendAdminInviteAction(member.id);
      if (!res.ok) {
        setFeedback({ type: 'err', text: res.error });
        return;
      }
      setFeedback({
        type: 'ok',
        text: res.message ?? 'Enlace enviado.',
      });
    } catch {
      setFeedback({
        type: 'err',
        text: 'Error de conexión al reenviar enlace.',
      });
    } finally {
      setResendingId(null);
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
      if (editingMemberId === member.id) setEditingMemberId(null);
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
            Solo el usuario <strong>Master</strong> (y quien tenga este permiso
            delegado) puede invitar administradores o definir a qué módulos del
            panel pueden acceder.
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

        <div className={styles.permBlock}>
          <div className={styles.permHeaderRow}>
            <span className={styles.fieldLabel}>
              Módulos permitidos para este administrador
            </span>
            <div className={styles.permPresets}>
              <button
                type="button"
                className={styles.permPresetBtn}
                onClick={() => setInvitePerms(['overview', 'courses'])}
              >
                Solo cursos
              </button>
              <button
                type="button"
                className={styles.permPresetBtn}
                onClick={() =>
                  setInvitePerms([
                    'overview',
                    'courses',
                    'students',
                    'messages',
                  ])
                }
              >
                Operaciones
              </button>
              <button
                type="button"
                className={styles.permPresetBtn}
                onClick={() =>
                  setInvitePerms(
                    currentUserIsMaster
                      ? [...ALL_ADMIN_PERMISSIONS]
                      : ['overview', 'courses', 'students', 'messages', 'settings']
                  )
                }
              >
                Todos los disponibles
              </button>
            </div>
          </div>

          <div className={styles.permGrid}>
            {selectablePermissions.map((perm) => {
              const active = invitePerms.includes(perm.id);
              return (
                <button
                  key={perm.id}
                  type="button"
                  onClick={() =>
                    setInvitePerms((prev) => togglePerm(prev, perm.id))
                  }
                  className={`${styles.permTile} ${
                    active ? styles.permTileActive : ''
                  }`}
                  aria-pressed={active}
                >
                  <strong>
                    {active && <Check size={14} strokeWidth={2.4} />}
                    {perm.label}
                  </strong>
                  <small>{perm.description}</small>
                </button>
              );
            })}
          </div>
        </div>

        <div className={styles.formFooterRow}>
          <button
            type="submit"
            disabled={
              busy ||
              !fullName.trim() ||
              !email.trim() ||
              invitePerms.length === 0
            }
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
              <th>Nivel y acceso</th>
              <th>Acciones</th>
            </tr>
          </thead>
          <tbody>
            {admins.map((member) => {
              const isSelf = member.id === currentUserId;
              const isEditing = editingMemberId === member.id;
              const canEditMember =
                !isSelf &&
                !member.isMaster &&
                (currentUserIsMaster || !member.permissions.includes('team'));

              return (
                <Fragment key={member.id}>
                  <tr>
                    <td>
                      <span className={styles.cellPrimary}>
                        {member.full_name?.trim() || 'Administrador ZAGA'}
                        {isSelf ? ' (Tú)' : ''}
                      </span>
                      <span className={styles.cellSub}>{member.email}</span>
                      {!member.hasSignedIn && (
                        <span className={styles.cellDate}>
                          Pendiente por crear contraseña
                        </span>
                      )}
                    </td>
                    <td>
                      <div className={styles.permChips}>
                        {member.isMaster ? (
                          <span
                            className={`${styles.badge} ${styles.badgeMaster}`}
                          >
                            <Crown size={12} strokeWidth={2.2} />
                            Master
                          </span>
                        ) : (
                          <>
                            <span
                              className={`${styles.badge} ${styles.badgeActive}`}
                            >
                              Admin
                            </span>
                            {member.permissions.map((permId) => {
                              const meta = ADMIN_PERMISSION_META.find(
                                (m) => m.id === permId
                              );
                              return (
                                <span
                                  key={permId}
                                  className={`${styles.permChip} ${
                                    permId === 'team'
                                      ? styles.permChipMaster
                                      : ''
                                  }`}
                                >
                                  {meta?.label ?? permId}
                                </span>
                              );
                            })}
                          </>
                        )}
                      </div>
                    </td>
                    <td>
                      {member.isMaster ? (
                        <span className={styles.cellDate}>
                          Control total permanente
                        </span>
                      ) : isSelf ? (
                        <span className={styles.cellDate}>Sesión actual</span>
                      ) : canEditMember ? (
                        <div className={styles.inlineActions}>
                          <button
                            type="button"
                            onClick={() => {
                              if (isEditing) {
                                setEditingMemberId(null);
                              } else {
                                setEditingMemberId(member.id);
                                setEditingPerms(member.permissions);
                              }
                            }}
                            className={styles.btnSmGhost}
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '0.35rem',
                            }}
                          >
                            <SlidersHorizontal size={13} strokeWidth={2} />
                            {isEditing ? 'Cerrar' : 'Permisos'}
                          </button>

                          <button
                            type="button"
                            disabled={resendingId === member.id}
                            onClick={() => void handleResend(member)}
                            className={styles.btnSmGhost}
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '0.35rem',
                            }}
                          >
                            <Mail size={13} strokeWidth={2} />
                            {resendingId === member.id
                              ? 'Enviando...'
                              : 'Reenviar acceso'}
                          </button>

                          <button
                            type="button"
                            disabled={revokingId === member.id}
                            onClick={() => void handleRevoke(member)}
                            className={styles.btnSmGhost}
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '0.35rem',
                              color: '#fa2a7b',
                            }}
                          >
                            <UserMinus size={13} strokeWidth={2} />
                            {revokingId === member.id
                              ? 'Quitando...'
                              : 'Quitar'}
                          </button>
                        </div>
                      ) : (
                        <span className={styles.cellDate}>
                          Solo editable por Master
                        </span>
                      )}
                    </td>
                  </tr>

                  {isEditing && (
                    <tr>
                      <td colSpan={3} style={{ padding: '0 0.9rem 1rem' }}>
                        <div className={styles.inlineEditDrawer}>
                          <span className={styles.fieldLabel}>
                            Editar permisos de {member.full_name || member.email}
                          </span>
                          <div className={styles.permGrid}>
                            {selectablePermissions.map((perm) => {
                              const active = editingPerms.includes(perm.id);
                              return (
                                <button
                                  key={perm.id}
                                  type="button"
                                  onClick={() =>
                                    setEditingPerms((prev) =>
                                      togglePerm(prev, perm.id)
                                    )
                                  }
                                  className={`${styles.permTile} ${
                                    active ? styles.permTileActive : ''
                                  }`}
                                >
                                  <strong>
                                    {active && (
                                      <Check size={14} strokeWidth={2.4} />
                                    )}
                                    {perm.label}
                                  </strong>
                                  <small>{perm.description}</small>
                                </button>
                              );
                            })}
                          </div>
                          <div className={styles.inlineActions}>
                            <button
                              type="button"
                              disabled={savingEdit || editingPerms.length === 0}
                              onClick={() =>
                                void handleSaveMemberPerms(member.id)
                              }
                              className={styles.btnSmNavy}
                            >
                              {savingEdit
                                ? 'Guardando...'
                                : 'Guardar permisos'}
                            </button>
                            <button
                              type="button"
                              className={styles.btnSmGhost}
                              onClick={() => setEditingMemberId(null)}
                            >
                              Cancelar
                            </button>
                          </div>
                        </div>
                      </td>
                    </tr>
                  )}
                </Fragment>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}
