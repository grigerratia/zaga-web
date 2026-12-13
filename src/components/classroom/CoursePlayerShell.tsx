'use client';

import { type ReactNode, useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  ArrowLeft,
  CheckCircle2,
  Circle,
  FileQuestion,
  Home,
  LogOut,
  Menu,
  X,
} from 'lucide-react';
import styles from './ClassroomShell.module.scss';

export interface PlayerModuleNav {
  id: string;
  title: string;
  position: number;
  lessons: Array<{ id: string; title: string }>;
  quizzes: Array<{ id: string; title: string }>;
}

export function CoursePlayerShell({
  courseSlug,
  courseTitle,
  displayName,
  displayEmail,
  initials,
  progressPct,
  completedCount,
  totalLessons,
  completedLessonIds,
  modules,
  children,
}: {
  courseSlug: string;
  courseTitle: string;
  displayName: string;
  displayEmail: string;
  initials: string;
  progressPct: number;
  completedCount: number;
  totalLessons: number;
  completedLessonIds: string[];
  modules: PlayerModuleNav[];
  children: ReactNode;
}) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const completedSet = new Set(completedLessonIds);

  useEffect(() => {
    if (!mobileOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [mobileOpen]);

  return (
    <div className={styles.shell}>
      {/* Barra móvil */}
      <header className={styles.mobileTopBar}>
        <div className={styles.mobileBrand}>
          <span>{progressPct}% completado</span>
          <strong>{courseTitle}</strong>
        </div>
        <button
          type="button"
          className={styles.mobileMenuBtn}
          onClick={() => setMobileOpen(true)}
          aria-expanded={mobileOpen}
          aria-label="Abrir temario del curso"
        >
          <Menu size={15} strokeWidth={2} />
          Temario
        </button>
      </header>

      {mobileOpen && (
        <div
          className={styles.drawerBackdrop}
          onClick={() => setMobileOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Sidebar oscuro del reproductor */}
      <aside
        data-lenis-prevent
        className={`${styles.sidebar} ${
          mobileOpen ? styles.sidebarOpen : ''
        }`}
      >
        <div className={styles.sidebarTopRow}>
          <span className={styles.brandBadge}>ZAGA · Aula</span>
          <button
            type="button"
            className={styles.closeDrawerBtn}
            onClick={() => setMobileOpen(false)}
            aria-label="Cerrar temario"
          >
            <X size={16} strokeWidth={2} />
          </button>
        </div>

        <div className={styles.profileCard}>
          <div className={styles.profileAvatar}>{initials}</div>
          <div className={styles.profileMeta}>
            <strong>{displayName}</strong>
            <small>{displayEmail}</small>
          </div>
        </div>

        <div className={styles.quickLinksGrid}>
          <Link
            href="/"
            className={styles.quickLink}
            onClick={() => setMobileOpen(false)}
          >
            <Home size={13} strokeWidth={2} />
            Home
          </Link>
          <Link
            href="/curso/aula"
            className={styles.quickLink}
            onClick={() => setMobileOpen(false)}
          >
            <ArrowLeft size={13} strokeWidth={2} />
            Cursos
          </Link>
        </div>

        <div className={styles.courseSummaryBox}>
          <span className={styles.cornerTL} aria-hidden="true" />
          <span className={styles.cornerBR} aria-hidden="true" />
          <span className={styles.courseSummaryKicker}>Curso actual</span>
          <h2 className={styles.courseSummaryTitle}>{courseTitle}</h2>

          <div className={styles.progressTrackDark}>
            <div
              className={styles.progressFill}
              style={{ width: `${progressPct}%` }}
            />
          </div>
          <div className={styles.progressMetaDark}>
            <span>
              {completedCount}/{totalLessons} clases
            </span>
            <strong>{progressPct}%</strong>
          </div>
        </div>

        <nav className={styles.sidebarNav} aria-label="Temario del curso">
          {modules.map((mod) => (
            <div key={mod.id} className={styles.navGroup}>
              <div className={styles.moduleHeading}>
                <span>{String(mod.position).padStart(2, '0')}</span>
                {mod.title}
              </div>

              {mod.lessons.map((lesson) => {
                const href = `/curso/aula/${courseSlug}/clase/${lesson.id}`;
                const isActive = pathname === href;
                const done = completedSet.has(lesson.id);

                return (
                  <Link
                    key={lesson.id}
                    href={href}
                    aria-current={isActive ? 'page' : undefined}
                    className={`${styles.navItem} ${
                      isActive ? styles.active : ''
                    }`}
                    onClick={() => setMobileOpen(false)}
                  >
                    {done ? (
                      <CheckCircle2
                        size={16}
                        strokeWidth={2}
                        className={styles.doneIcon}
                      />
                    ) : (
                      <Circle
                        size={16}
                        strokeWidth={1.8}
                        className={styles.pendingIcon}
                      />
                    )}
                    <span>{lesson.title}</span>
                  </Link>
                );
              })}

              {mod.quizzes.map((quiz) => {
                const href = `/curso/aula/${courseSlug}/prueba/${quiz.id}`;
                const isActive = pathname === href;

                return (
                  <Link
                    key={quiz.id}
                    href={href}
                    aria-current={isActive ? 'page' : undefined}
                    className={`${styles.navItem} ${styles.quizItem} ${
                      isActive ? styles.active : ''
                    }`}
                    onClick={() => setMobileOpen(false)}
                  >
                    <FileQuestion size={16} strokeWidth={2} />
                    <span>Prueba: {quiz.title}</span>
                  </Link>
                );
              })}
            </div>
          ))}
        </nav>

        <div className={styles.sidebarFooter}>
          <form action="/auth/signout" method="post">
            <button type="submit" className={styles.signoutBtn}>
              <LogOut size={14} strokeWidth={2} />
              Salir del aula
            </button>
          </form>
        </div>
      </aside>

      {/* Área principal de clase / prueba */}
      <main className={styles.mainWorkspace}>
        <div className={styles.workspaceInner}>{children}</div>
      </main>
    </div>
  );
}