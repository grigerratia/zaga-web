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
  initials,
  progressPct,
  completedCount,
  totalLessons,
  completedLessonIds,
  passedQuizIds,
  modules,
  children,
}: {
  courseSlug: string;
  courseTitle: string;
  displayName: string;
  initials: string;
  progressPct: number;
  completedCount: number;
  totalLessons: number;
  completedLessonIds: string[];
  passedQuizIds: string[];
  modules: PlayerModuleNav[];
  children: ReactNode;
}) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const completedSet = new Set(completedLessonIds);
  const passedQuizSet = new Set(passedQuizIds);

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
          <Menu size={16} strokeWidth={2} />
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

      <aside
        data-lenis-prevent
        className={`${styles.sidebar} ${
          mobileOpen ? styles.sidebarOpen : ''
        }`}
      >
        <div className={styles.sidebarHeader}>
          <div className={styles.sidebarTopRow}>
            <Link
              href="/curso/aula"
              className={styles.backCoursesLink}
              onClick={() => setMobileOpen(false)}
            >
              <ArrowLeft size={15} strokeWidth={2} />
              <span>Mis cursos</span>
            </Link>

            <button
              type="button"
              className={styles.closeDrawerBtn}
              onClick={() => setMobileOpen(false)}
              aria-label="Cerrar temario"
            >
              <X size={16} strokeWidth={2} />
            </button>
          </div>

          <h2 className={styles.courseSummaryTitle}>{courseTitle}</h2>

          <div className={styles.progressTrackLight}>
            <div
              className={styles.progressFill}
              style={{ width: `${progressPct}%` }}
            />
          </div>
          <div className={styles.progressMetaRow}>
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
                {mod.position}. {mod.title}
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
                const passed = passedQuizSet.has(quiz.id);

                return (
                  <Link
                    key={quiz.id}
                    href={href}
                    aria-current={isActive ? 'page' : undefined}
                    className={`${styles.navItem} ${
                      isActive ? styles.active : ''
                    }`}
                    onClick={() => setMobileOpen(false)}
                  >
                    {passed ? (
                      <CheckCircle2
                        size={16}
                        strokeWidth={2}
                        className={styles.doneIcon}
                      />
                    ) : (
                      <FileQuestion
                        size={16}
                        strokeWidth={2}
                        className={styles.quizIcon}
                      />
                    )}
                    <span>Evaluación: {quiz.title}</span>
                  </Link>
                );
              })}
            </div>
          ))}
        </nav>

        <div className={styles.sidebarFooter}>
          <div className={styles.footerUser}>
            <div className={styles.userAvatar} aria-hidden="true">
              {initials}
            </div>
            <span>{displayName}</span>
          </div>

          <div className={styles.footerActions}>
            <Link
              href="/"
              className={styles.footerIconBtn}
              title="Ir al inicio"
              aria-label="Ir al inicio"
              onClick={() => setMobileOpen(false)}
            >
              <Home size={16} strokeWidth={2} />
            </Link>

            <form action="/auth/signout" method="post">
              <button
                type="submit"
                className={styles.footerIconBtn}
                title="Cerrar sesión"
                aria-label="Cerrar sesión"
              >
                <LogOut size={16} strokeWidth={2} />
              </button>
            </form>
          </div>
        </div>
      </aside>

      <main className={styles.mainWorkspace}>
        <div className={styles.workspaceInner}>{children}</div>
      </main>
    </div>
  );
}
