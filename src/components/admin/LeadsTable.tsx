'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { AlertCircle, ChevronDown, Loader2, Search, Trash2 } from 'lucide-react';
import {
  deleteLeadAction,
  updateLeadStatusAction,
} from '@/app/(admin)/admin/actions';
import styles from './AdminUI.module.scss';

export interface Lead {
  id: string;
  full_name: string;
  email: string;
  phone: string | null;
  service_interest: string | null;
  message: string;
  status: 'new' | 'contacted' | 'closed';
  created_at: string;
}

const LEAD_STATUS_LABEL: Record<Lead['status'], string> = {
  new: 'Nuevo',
  contacted: 'Contactado',
  closed: 'Cerrado',
};

const LEAD_STATUS_CLASS: Record<Lead['status'], string> = {
  new: styles.badgeNew,
  contacted: styles.badgeContacted,
  closed: styles.badgeClosed,
};

function formatLeadDate(iso: string) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return new Intl.DateTimeFormat('es-VE', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(date);
}

export function LeadsTable({ leads }: { leads: Lead[] }) {
  const router = useRouter();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const filtered = leads.filter((lead) => {
    const matchStatus = statusFilter === 'all' || lead.status === statusFilter;
    const q = search.trim().toLowerCase();
    if (!q) return matchStatus;
    const matchText =
      lead.full_name.toLowerCase().includes(q) ||
      lead.email.toLowerCase().includes(q) ||
      (lead.phone ?? '').toLowerCase().includes(q) ||
      (lead.service_interest ?? '').toLowerCase().includes(q) ||
      lead.message.toLowerCase().includes(q);
    return matchStatus && matchText;
  });

  async function handleStatusChange(id: string, nextStatus: Lead['status']) {
    setUpdatingId(id);
    setErrorMsg(null);
    try {
      const res = await updateLeadStatusAction(id, nextStatus);
      if (!res.ok) {
        setErrorMsg(res.error);
        return;
      }
      router.refresh();
    } catch {
      setErrorMsg('Error de conexión al actualizar el contacto.');
    } finally {
      setUpdatingId(null);
    }
  }

  async function handleDelete(lead: Lead) {
    if (!confirm(`¿Eliminar el mensaje de ${lead.full_name}?`)) return;
    setUpdatingId(lead.id);
    setErrorMsg(null);
    try {
      const res = await deleteLeadAction(lead.id);
      if (!res.ok) {
        setErrorMsg(res.error);
        return;
      }
      router.refresh();
    } catch {
      setErrorMsg('Error de conexión al eliminar el mensaje.');
    } finally {
      setUpdatingId(null);
    }
  }

  return (
    <section className={styles.panelCard} aria-label="Listado de mensajes">
      {errorMsg && (
        <div className={styles.alert} role="alert" style={{ marginBottom: '1rem' }}>
          <AlertCircle size={17} strokeWidth={2} />
          <div className={styles.alertBody}>{errorMsg}</div>
        </div>
      )}

      <div className={styles.toolbar}>
        <div className={styles.underlineControl}>
          <Search size={15} strokeWidth={2} className={styles.controlIcon} />
          <input
            type="text"
            placeholder="Buscar por nombre, correo, servicio o mensaje..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className={styles.cleanInput}
          />
        </div>

        <div className={styles.underlineControl}>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className={styles.cleanSelect}
            aria-label="Filtrar por estado"
          >
            <option value="all">Todos los estados</option>
            <option value="new">Nuevos</option>
            <option value="contacted">Contactados</option>
            <option value="closed">Cerrados</option>
          </select>
          <ChevronDown
            size={15}
            strokeWidth={2}
            className={styles.selectChevron}
            aria-hidden="true"
          />
        </div>

        <div className={styles.toolbarCount}>
          <strong>{filtered.length}</strong> de {leads.length}
        </div>
      </div>

      <div className={styles.tableWrap}>
        <table className={styles.table}>
          <thead>
            <tr>
              <th>Contacto</th>
              <th>Servicio</th>
              <th>Mensaje</th>
              <th>Estado</th>
              <th>Actualizar</th>
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={5} className={styles.emptyRow}>
                  {leads.length === 0
                    ? 'Aún no hay mensajes registrados.'
                    : 'No hay mensajes que coincidan con el filtro.'}
                </td>
              </tr>
            ) : (
              filtered.map((lead) => {
                const isUpdating = updatingId === lead.id;
                return (
                  <tr key={lead.id}>
                    <td>
                      <strong className={styles.cellPrimary}>
                        {lead.full_name}
                      </strong>
                      <span className={styles.cellSub}>
                        {lead.email}
                        {lead.phone ? ` · ${lead.phone}` : ''}
                      </span>
                      <span className={styles.cellDate}>
                        {formatLeadDate(lead.created_at)}
                      </span>
                    </td>
                    <td>
                      <span className={styles.cellTag}>
                        {lead.service_interest ?? 'General'}
                      </span>
                    </td>
                    <td>
                      <div className={styles.cellMessage}>{lead.message}</div>
                    </td>
                    <td>
                      <span
                        className={`${styles.badge} ${
                          LEAD_STATUS_CLASS[lead.status]
                        }`}
                      >
                        {LEAD_STATUS_LABEL[lead.status]}
                      </span>
                    </td>
                    <td>
                      <div className={styles.inlineActions}>
                        <div className={styles.inlineSelectWrap}>
                          <select
                            disabled={isUpdating}
                            value={lead.status}
                            onChange={(e) =>
                              handleStatusChange(
                                lead.id,
                                e.target.value as Lead['status']
                              )
                            }
                            className={styles.inlineSelect}
                            aria-label={`Estado de ${lead.full_name}`}
                          >
                            <option value="new">Nuevo</option>
                            <option value="contacted">Contactado</option>
                            <option value="closed">Cerrado</option>
                          </select>
                          {isUpdating ? (
                            <Loader2
                              size={13}
                              strokeWidth={2.2}
                              className={`${styles.inlineSelectIcon} ${styles.spinIcon}`}
                            />
                          ) : (
                            <ChevronDown
                              size={13}
                              strokeWidth={2.2}
                              className={styles.inlineSelectIcon}
                              aria-hidden="true"
                            />
                          )}
                        </div>

                        <button
                          type="button"
                          disabled={isUpdating}
                          onClick={() => void handleDelete(lead)}
                          className={styles.btnIconDangerSm}
                          aria-label={`Eliminar mensaje de ${lead.full_name}`}
                          title="Eliminar mensaje"
                        >
                          <Trash2 size={14} strokeWidth={2} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}