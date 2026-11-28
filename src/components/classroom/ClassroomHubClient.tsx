'use client';

import { useState } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  BookOpen,
  Home,
  LogOut,
  Menu,
  Shield,
  X,
} from 'lucide-react';
import {
  AnimatedCurve,
  BlurScatterText,
  EASE_ZAGA,
} from '@/components/motion/MotionPrimitives';
import { KineticButton } from '@/components/ui/KineticButton';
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
  displayEmail,
  initials,
  isSuperadmin,
  courses,
}: {
  displayName: string;
  displayEmail: string;
  initials: string;
  isSuperadmin: boolean;
  courses: HubCourseItem[];
}) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const firstName = displayName.split(' ')[0] || 'Alumno';

  return (
    <div className={styles.shell}>
      {/* Barra móvil */}
      <header className={styles.mobileTopBar}>
        <div className={styles.mobileBrand}>
          <span>ZAGA · Campus</span>
          <strong>Mi Aula Virtual</strong>
        </div>
        <button
          type="button"
          className={styles.mobileMenuBtn}
          onClick={() => setMobileOpen(true)}
          aria-label="Abrir menú del campus"
        >
          <Menu size={15} strokeWidth={2} />
          Menú
        </button>
      </header>

      {mobileOpen && (
        <div
          className={styles.drawerBackdrop}
          onClick={() => setMobileOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Sidebar oscuro */}
      <aside
        className={`${styles.sidebar} ${
          mobileOpen ? styles.sidebarOpen : ''
        }`}
      >
        <div className={styles.sidebarTopRow}>
          <span className={styles.brandBadge}>ZAGA · Campus</span>
          <button
            type="button"
            className={styles.closeDrawerBtn}
            onClick={() => setMobileOpen(false)}
            aria-label="Cerrar menú"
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

        <div className={styles.quickLinksSingle}>
          <Link
            href="/"
            className={styles.quickLink}
            onClick={() => setMobileOpen(false)}
          >
            <Home size={14} strokeWidth={2} />
            Ir a la Home
          </Link>
        </div>

        <nav data-lenis-prevent className={styles.sidebarNav} aria-label="Navegación del campus">
          <div className={styles.navGroup}>
            <div className={styles.moduleHeading}>
              <span>01</span> Navegación
            </div>
            <Link
              href="/curso/aula"
              className={`${styles.navItem} ${styles.active}`}
              onClick={() => setMobileOpen(false)}
            >
              <BookOpen size={16} strokeWidth={2} />
              <span>Mis Cursos ({courses.length})</span>
            </Link>

            {isSuperadmin && (
              <Link
                href="/admin"
                className={styles.navItem}
                onClick={() => setMobileOpen(false)}
              >
                <Shield size={16} strokeWidth={2} />
                <span>Panel Superadmin</span>
              </Link>
            )}
          </div>
        </nav>

        <div className={styles.sidebarFooter}>
          <form action="/auth/signout" method="post">
            <button type="submit" className={styles.signoutBtn}>
              <LogOut size={14} strokeWidth={2} />
              Cerrar sesión
            </button>
          </form>
        </div>
      </aside>

      {/* Área principal */}
      <main className={styles.mainWorkspace}>
        <div className={styles.workspaceInner}>
          <header className={styles.hubHeader}>
            <span className={styles.hubKicker}>Campus Virtual · ZAGA</span>
            <BlurScatterText
              as="h1"
              mode="word"
              className={styles.hubTitle}
              lines={[`Hola, ${firstName}.`]}
              accentLastChar
              accentClassName={styles.accentDot}
              duration={0.8}
              spread={0.42}
            />
            <div className={styles.hubCurve}>
              <AnimatedCurve width={135} delay={0.2} />
            </div>
            <p className={styles.hubSub}>
              Selecciona el programa en el que deseas continuar aprendiendo hoy.
            </p>
          </header>

          {courses.length === 0 ? (
            <motion.div
              className={styles.emptyStateCard}
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, ease: EASE_ZAGA }}
            >
              <span className={styles.cornerTL} aria-hidden="true" />
              <span className={styles.cornerBR} aria-hidden="true" />
              <h2>Aún no tienes cursos activos</h2>
              <p>
                Si ya enviaste tu comprobante de pago, activaremos tu acceso muy
                pronto. También puedes revisar el programa disponible.
              </p>
              <KineticButton
                href="/curso"
                label="Ver curso disponible"
                variant="fuchsia"
              />
            </motion.div>
          ) : (
            <div className={styles.coursesGrid}>
              {courses.map((course, idx) => (
                <motion.article
                  key={course.id}
                  className={styles.courseCard}
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{
                    duration: 0.42,
                    delay: idx * 0.06,
                    ease: EASE_ZAGA,
                  }}
                >
                  <span className={styles.cornerTL} aria-hidden="true" />
                  <span className={styles.cornerBR} aria-hidden="true" />

                  <div className={styles.courseCardMedia}>
                    {course.coverImageUrl ? (
                      <img src={course.coverImageUrl} alt={course.title} />
                    ) : (
                      <span className={styles.mediaFallbackMark}>
                        ZAGA STUDIO
                      </span>
                    )}
                  </div>

                  <div className={styles.courseCardBody}>
                    <h3>{course.title}</h3>
                    <p>
                      {course.subtitle ??
                        'Acceso de por vida, plantillas en Notion y actualizaciones.'}
                    </p>

                    <div className={styles.cardProgressWrap}>
                      <div className={styles.progressTrackLight}>
                        <div
                          className={styles.progressFill}
                          style={{ width: `${course.pct}%` }}
                        />
                      </div>
                      <div className={styles.progressMetaLight}>
                        <span>
                          {course.doneCount}/{course.totalCount} clases
                        </span>
                        <strong>{course.pct}%</strong>
                      </div>
                    </div>

                    <Link
                      href={`/curso/aula/${course.slug}`}
                      className={styles.enterCourseBtn}
                    >
                      <span>
                        {course.pct > 0 ? 'Continuar curso' : 'Entrar al curso'}
                      </span>
                      <ArrowRight size={15} strokeWidth={2.2} />
                    </Link>
                  </div>
                </motion.article>
              ))}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}