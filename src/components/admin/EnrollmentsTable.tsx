'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  ChevronDown,
  Copy,
  Loader2,
  Mail,
  Search,
  Trash2,
} from 'lucide-react';
import {
  deleteEnrollmentAction,
  resendStudentAccessAction,
  updateEnrollmentStatusAction,
} from '@/app/(admin)/admin/actions';
import { EASE_ZAGA } from '@/components/motion/MotionPrimitives';
import styles from './AdminUI.module.scss';

export interface EnrollmentRow {
  id: string;
  full_name: string;
  email: string;
  phone: string;
  country: string;
  city: string;
  amount_due: number;
  status: 'registered' | 'payment_sent' | 'paid' | 'active' | 'cancelled';
  payment_method: string | null;
  payment_reference: string | null;
  created_at: string;
  courses: { title: string } | { title: string }[] | null;
}

const STATUS_LABELS: Record<EnrollmentRow['status'], string> = {
  registered: 'Registrado',
  payment_sent: 'Pago enviado',
  paid: 'Pagado',
  active: 'Activo',
  cancelled: 'Cancelado',
};

const STATUS_CLASS: Record<EnrollmentRow['status'], string> = {
  registered: styles.badgeRegistered,
  payment_sent: styles.badgePaymentSent,
  paid: styles.badgePaid,
  active: styles.badgeActive,
  cancelled: styles.badgeCancelled,
};

export function EnrollmentsTable({
  enrollments,
}: {
  enrollments: EnrollmentRow[];
}) {
  const router = useRouter();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [courseFilter, setCourseFilter] = useState<string>('all');
  const [loadingId, setLoadingId] = useState<string | null>(null);
  const [lastAccessLink, setLastAccessLink] = useState<string | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);
  const copyTimerRef = useRef<number | null>(null);
  const [feedback, setFeedback] = useState<{
    type: 'ok' | 'err';
    text: string;
  } | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  const courseOptions = useMemo(() => {
    const titles = new Set<string>();
    for (const row of enrollments) {
      const c = Array.isArray(row.courses) ? row.courses[0] : row.courses;
      if (c?.title) titles.add(c.title);
    }
    return Array.from(titles).sort((a, b) => a.localeCompare(b));
  }, [enrollments]);

  const filtered = enrollments.filter((row) => {
    const course = Array.isArray(row.courses) ? row.courses[0] : row.courses;
    const courseTitle = course?.title ?? '';
    const matchStatus = statusFilter === 'all' || row.status === statusFilter;
    const matchCourse = courseFilter === 'all' || courseTitle === courseFilter;
    const q = search.trim().toLowerCase();
    if (!q) return matchStatus && matchCourse;
    const matchText =
      row.full_name.toLowerCase().includes(q) ||
      row.email.toLowerCase().includes(q) ||
      row.phone.toLowerCase().includes(q) ||
      courseTitle.toLowerCase().includes(q);
    return matchStatus && matchCourse && matchText;
  });

  async function handleStatusChange(
    row: EnrollmentRow,
    newStatus: EnrollmentRow['status']
  ) {
    setLoadingId(row.id);
    setFeedback(null);
    setLastAccessLink(null);
    setCopiedLink(false);

    try {
      const res = await updateEnrollmentStatusAction({
        enrollment_id: row.id,
        status: newStatus,
        payment_method: row.payment_method ?? undefined,
        payment_reference: row.payment_reference ?? undefined,
      });

      if (!res.ok) {
        setFeedback({ type: 'err', text: res.error });
        return;
      }

      if (res.data?.accessLink) {
        setLastAccessLink(res.data.accessLink);
      }
      setFeedback({ type: 'ok', text: res.message ?? 'Estado actualizado.' });
      router.refresh();
    } catch {
      setFeedback({
        type: 'err',
        text: 'Error de conexión al actualizar el estado.',
      });
    } finally {
      setLoadingId(null);
    }
  }

  async function handleResend(row: EnrollmentRow) {
    setLoadingId(row.id);
    setFeedback(null);
    setLastAccessLink(null);
    setCopiedLink(false);

    try {
      const res = await resendStudentAccessAction(row.id);

      if (!res.ok) {
        setFeedback({ type: 'err', text: res.error });
        return;
      }

      if (res.data?.accessLink) {
        setLastAccessLink(res.data.accessLink);
      }
      setFeedback({ type: 'ok', text: res.message ?? 'Acceso reenviado.' });
      router.refresh();
    } catch {
      setFeedback({
        type: 'err',
        text: 'Error de conexión al reenviar el acceso.',
      });
    } finally {
      setLoadingId(null);
    }
  }

  async function handleDelete(row: EnrollmentRow) {
    if (
      !confirm(
        `¿Eliminar la inscripción de ${row.full_name}? Si tenía acceso a este curso, dejará de verlo en el aula.`
      )
    ) {
      return;
    }

    setLoadingId(row.id);
    setFeedback(null);
    setLastAccessLink(null);

    try {
      const res = await deleteEnrollmentAction(row.id);
      if (!res.ok) {
        setFeedback({ type: 'err', text: res.error });
        return;
      }
      setFeedback({ type: 'ok', text: res.message ?? 'Inscripción eliminada.' });
      router.refresh();
    } catch {
      setFeedback({
        type: 'err',
        text: 'Error de conexión al eliminar la inscripción.',
      });
    } finally {
      setLoadingId(null);
    }
  }

  async function handleCopyLink() {
    if (!lastAccessLink) return;
    try {
      await navigator.clipboard.writeText(lastAccessLink);
      setCopiedLink(true);
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
      copyTimerRef.current = window.setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      // Fallback silencioso
    }
  }

  return (
    <section
      className={styles.panelCard}
      aria-label="Listado de alumnos e inscripciones"
    >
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

            <div className={styles.alertBody}>
              <div>{feedback.text}</div>

              {lastAccessLink && (
                <div className={styles.accessLinkRow}>
                  <code className={styles.accessLinkCode}>
                    {lastAccessLink}
                  </code>
                  <button
                    type="button"
                    className={styles.btnSmNavy}
                    onClick={handleCopyLink}
                  >
                    {copiedLink ? (
                      <>
                        <Check size={13} strokeWidth={2.4} />
                        Copiado
                      </>
                    ) : (
                      <>
                        <Copy size={13} strokeWidth={2} />
                        Copiar enlace
                      </>
                    )}
                  </button>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className={styles.toolbar}>
        <div className={styles.underlineControl}>
          <Search size={15} strokeWidth={2} className={styles.controlIcon} />
          <input
            type="text"
            placeholder="Buscar por nombre, correo, WhatsApp o curso..."
            aria-label="Buscar inscripciones"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className={styles.cleanInput}
          />
        </div>

        {courseOptions.length > 1 && (
          <div className={styles.underlineControl}>
            <select
              value={courseFilter}
              onChange={(e) => setCourseFilter(e.target.value)}
              className={styles.cleanSelect}
              aria-label="Filtrar inscripciones por curso"
            >
              <option value="all">Todos los cursos</option>
              {courseOptions.map((cTitle) => (
                <option key={cTitle} value={cTitle}>
                  {cTitle}
                </option>
              ))}
            </select>
            <ChevronDown
              size={15}
              strokeWidth={2}
              className={styles.selectChevron}
              aria-hidden="true"
            />
          </div>
        )}

        <div className={styles.underlineControl}>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className={styles.cleanSelect}
            aria-label="Filtrar inscripciones por estado"
          >
            <option value="all">Todos los estados</option>
            <option value="registered">Registrado</option>
            <option value="payment_sent">Pago enviado</option>
            <option value="paid">Pagado</option>
            <option value="active">Activo</option>
            <option value="cancelled">Cancelado</option>
          </select>
          <ChevronDown
            size={15}
            strokeWidth={2}
            className={styles.selectChevron}
            aria-hidden="true"
          />
        </div>

        <div className={styles.toolbarCount}>
          <strong>{filtered.length}</strong> de {enrollments.length}
        </div>
      </div>

      <div className={styles.tableWrap}>
        <table className={styles.table}>
          <thead>
            <tr>
              <th>Alumno</th>
              <th>Ubicación / WhatsApp</th>
              <th>Curso / Monto</th>
              <th>Estado</th>
              <th>Acciones</th>
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={5} className={styles.emptyRow}>
                  {enrollments.length === 0
                    ? 'No hay inscripciones para mostrar todavía.'
                    : 'No hay inscripciones que coincidan con el filtro.'}
                </td>
              </tr>
            ) : (
              filtered.map((row) => {
                const course = Array.isArray(row.courses)
                  ? row.courses[0]
                  : row.courses;
                const isBusy = loadingId === row.id;

                return (
                  <tr key={row.id}>
                    <td>
                      <strong className={styles.cellPrimary}>
                        {row.full_name}
                      </strong>
                      <span className={styles.cellSub}>{row.email}</span>
                    </td>
                    <td>
                      <span className={styles.cellPrimary}>{row.phone}</span>
                      <span className={styles.cellSub}>
                        {row.city}, {row.country}
                      </span>
                    </td>
                    <td>
                      <span className={styles.cellSub} style={{ marginTop: 0 }}>
                        {course?.title ?? 'Curso ZAGA'}
                      </span>
                      <strong className={styles.cellAmount}>
                        ${row.amount_due} USD
                      </strong>
                    </td>
                    <td>
                      <span
                        className={`${styles.badge} ${
                          STATUS_CLASS[row.status]
                        }`}
                      >
                        {STATUS_LABELS[row.status]}
                      </span>
                    </td>
                    <td>
                      <div className={styles.inlineActions}>
                        <div className={styles.inlineSelectWrap}>
                          <select
                            disabled={isBusy}
                            value={row.status}
                            onChange={(e) =>
                              handleStatusChange(
                                row,
                                e.target.value as EnrollmentRow['status']
                              )
                            }
                            className={styles.inlineSelect}
                            aria-label={`Estado de ${row.full_name}`}
                          >
                            <option value="registered">Registrado</option>
                            <option value="payment_sent">Pago enviado</option>
                            <option value="paid">Pagado (enviar acceso)</option>
                            <option value="active">Activo</option>
                            <option value="cancelled">Cancelado</option>
                          </select>
                          {isBusy ? (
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

                        {(row.status === 'paid' || row.status === 'active') && (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleResend(row)}
                            className={styles.btnSmGhost}
                            title="Reenviar correo de acceso y mostrar enlace"
                          >
                            <Mail size={13} strokeWidth={2} />
                            Reenviar acceso
                          </button>
                        )}

                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => void handleDelete(row)}
                          className={styles.btnIconDangerSm}
                          aria-label={`Eliminar inscripción de ${row.full_name}`}
                          title="Eliminar inscripción"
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