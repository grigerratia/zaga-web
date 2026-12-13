'use client';

import Link from 'next/link';
import { ArrowRight, Home, LogOut, Shield } from 'lucide-react';
import styles from './ClassroomShell.module.scss';

export interface HubCourseItem {
  id: string;
  slug: string;
  title: string;
  subtitle: string | null;
  coverImageUrl: string | null;
  doneCount: number;
  totalCount: number;
  pct: number;
}

export function ClassroomHubClient({
  displayName,
  initials,
  isSuperadmin,
  courses,
}: {
  displayName: string;
  displayEmail?: string;
  initials: string;
  isSuperadmin: boolean;
  courses: HubCourseItem[];
}) {
  return (
    <div className={styles.hubPage}>
      <header className={styles.hubTopBar}>
        <div className={styles.hubTopBarInner}>
          <Link href="/curso/aula" className={styles.brandRow}>
            <img
              src="/images/logo-zaga-white.png"
              alt="ZAGA Estudio Creativo"
              className={styles.brandLogo}
            />
            <span className={styles.brandPill}>Aula</span>
          </Link>

          <nav className={styles.hubNavActions} aria-label="Navegación">
            <Link href="/" className={styles.topLink}>
              <Home size={15} strokeWidth={2} />
              <span>Inicio</span>
            </Link>

            {isSuperadmin && (
              <Link href="/admin" className={styles.topLink}>
                <Shield size={15} strokeWidth={2} />
                <span>Admin</span>
              </Link>
            )}

            <div className={styles.userChip}>
              <div className={styles.userAvatar} aria-hidden="true">
                {initials}
              </div>
              <span className={styles.userName}>{displayName}</span>
            </div>

            <form action="/auth/signout" method="post">
              <button type="submit" className={styles.topLink}>
                <LogOut size={15} strokeWidth={2} />
                <span>Salir</span>
              </button>
            </form>
          </nav>
        </div>
      </header>

      <main className={styles.hubMain}>
        <h1 className={styles.hubHeading}>Mis cursos</h1>

        {courses.length === 0 ? (
          <div className={styles.emptyStateCard}>
            <h2>Aún no tienes cursos activos</h2>
            <p>
              Si ya enviaste tu pago, activaremos tu cuenta pronto. También
              puedes ver los cursos disponibles.
            </p>
            <Link href="/curso" className={styles.emptyActionBtn}>
              Ver cursos
            </Link>
          </div>
        ) : (
          <div className={styles.coursesGrid}>
            {courses.map((course) => {
              const ctaLabel =
                course.pct >= 100
                  ? 'Repasar curso'
                  : course.pct > 0
                    ? 'Continuar'
                    : 'Empezar';

              return (
                <article key={course.id} className={styles.courseCard}>
                  <div className={styles.courseCardMedia}>
                    {course.coverImageUrl ? (
                      <img src={course.coverImageUrl} alt={course.title} />
                    ) : (
                      <span className={styles.mediaFallbackMark}>ZAGA</span>
                    )}
                  </div>

                  <div className={styles.courseCardBody}>
                    <h2>{course.title}</h2>
                    {course.subtitle && <p>{course.subtitle}</p>}

                    <div className={styles.cardProgressWrap}>
                      <div className={styles.progressTrackLight}>
                        <div
                          className={styles.progressFill}
                          style={{ width: `${course.pct}%` }}
                        />
                      </div>
                      <div className={styles.progressMetaLight}>
                        <span>
                          {course.doneCount} de {course.totalCount} clases
                        </span>
                        <strong>{course.pct}%</strong>
                      </div>
                    </div>

                    <Link
                      href={`/curso/aula/${course.slug}`}
                      className={styles.enterCourseBtn}
                    >
                      <span>{ctaLabel}</span>
                      <ArrowRight size={15} strokeWidth={2} />
                    </Link>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}
