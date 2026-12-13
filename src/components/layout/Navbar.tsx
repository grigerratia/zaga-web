'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { AnimatePresence, motion } from 'framer-motion';
import { Plus, Minus } from 'lucide-react';
import { ZagaWordmark } from '@/components/ui/ZagaBrandMarks';
import { EASE_ZAGA } from '@/components/motion/MotionPrimitives';
import { KineticButton } from '@/components/ui/KineticButton';
import styles from './Navbar.module.scss';

const NAV_ITEMS = [
  {
    num: '01',
    href: '/',
    label: 'Inicio',
    caption: 'ZAGA Estudio Creativo',
    image:
      'https://images.unsplash.com/photo-1600508774634-4e11d34730e2?auto=format&fit=crop&w=900&q=80',
  },
  {
    num: '02',
    href: '/servicios',
    label: 'Servicios',
    caption: 'Cuatro disciplinas de agencia',
    hasChildren: true,
    image:
      'https://images.unsplash.com/photo-1552664730-d307ca884978?auto=format&fit=crop&w=900&q=80',
  },
  {
    num: '03',
    href: '/curso',
    label: 'Curso IA',
    caption: 'Formación oficial · Enero 2027',
    image:
      'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=900&q=80',
  },
  {
    num: '04',
    href: '/nosotros',
    label: 'Nosotros',
    caption: 'Criterio, estética y sistema',
    image:
      'https://images.unsplash.com/photo-1522071820081-009f0129c71c?auto=format&fit=crop&w=900&q=80',
  },
  {
    num: '05',
    href: '/portafolio',
    label: 'Portafolio',
    caption: 'Proyectos y resultados',
    image:
      'https://images.unsplash.com/photo-1558655146-9f40138edfeb?auto=format&fit=crop&w=900&q=80',
  },
  {
    num: '06',
    href: '/contacto',
    label: 'Contacto',
    caption: 'Hablemos de tu marca',
    image:
      'https://images.unsplash.com/photo-1517245386807-bb43f82c33c4?auto=format&fit=crop&w=900&q=80',
  },
];

const SERVICE_LINKS = [
  { href: '/servicios/gestion-redes-sociales', title: 'Gestión de redes sociales' },
  { href: '/servicios/pauta-publicitaria', title: 'Pauta publicitaria' },
  { href: '/servicios/zaga-in-house', title: 'ZAGA IN HOUSE' },
  { href: '/servicios/asesorias-1-1', title: 'Asesorías 1:1' },
];

const SLAT_COUNT = 6;

  export function Navbar() {
  const pathname = usePathname();
  const [prevPathname, setPrevPathname] = useState(pathname);
  const [menuOpen, setMenuOpen] = useState(false);
  const [isOverDark, setIsOverDark] = useState(false);
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const [servicesExpanded, setServicesExpanded] = useState(false);

  // Cerrar el menú automáticamente al cambiar de ruta (patrón recomendado en React 19)
  if (prevPathname !== pathname) {
    setPrevPathname(pathname);
    if (menuOpen) setMenuOpen(false);
    if (servicesExpanded) setServicesExpanded(false);
    if (hoveredIdx !== null) setHoveredIdx(null);
  }

  function closeMenu() {
    setMenuOpen(false);
    setServicesExpanded(false);
    setHoveredIdx(null);
  }

  // Cerrar con tecla Escape
  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [menuOpen]);

  // Detección camaleónica de secciones oscuras (cachea nodos y solo refresca al mutar data-nav-theme)
  useEffect(() => {
    let raf = 0;
    let lightLocks: Element[] = [];
    let darkSections: Element[] = [];

    function collectNodes() {
      lightLocks = Array.from(
        document.querySelectorAll('[data-nav-theme="light-lock"]')
      );
      darkSections = Array.from(
        document.querySelectorAll('[data-nav-theme="dark"]')
      );
    }

    function detectTheme() {
      raf = 0;
      const probeY = 40;

      for (let i = 0; i < lightLocks.length; i++) {
        const rect = lightLocks[i].getBoundingClientRect();
        if (rect.top <= probeY && rect.bottom >= probeY) {
          setIsOverDark((prev) => (prev === false ? prev : false));
          return;
        }
      }

      let dark = false;
      for (let i = 0; i < darkSections.length; i++) {
        const rect = darkSections[i].getBoundingClientRect();
        if (rect.top <= probeY && rect.bottom >= probeY) {
          dark = true;
          break;
        }
      }

      setIsOverDark((prev) => (prev === dark ? prev : dark));
    }

    function schedule() {
      if (raf !== 0) return;
      raf = window.requestAnimationFrame(detectTheme);
    }

    function onMutation() {
      collectNodes();
      schedule();
    }

    collectNodes();
    detectTheme();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);

    const observer = new MutationObserver(onMutation);
    observer.observe(document.body, {
      attributes: true,
      subtree: true,
      attributeFilter: ['data-nav-theme'],
    });

    return () => {
      if (raf !== 0) window.cancelAnimationFrame(raf);
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
      observer.disconnect();
    };
  }, [pathname]);

  const useLightInk = isOverDark || menuOpen;
  const activeRouteIdx = Math.max(
    NAV_ITEMS.findIndex((i) =>
      i.href === '/' ? pathname === '/' : pathname.startsWith(i.href)
    ),
    0
  );
  const previewItem = NAV_ITEMS[hoveredIdx ?? activeRouteIdx];

  return (
    <>
      <header className={`${styles.header} ${useLightInk ? styles.lightInk : ''}`}>
        <div className={styles.bar}>
          <Link href="/" className={styles.brand} onClick={() => setMenuOpen(false)}>
            <ZagaWordmark light={useLightInk} />
          </Link>

          <div className={styles.right}>
            <Link href="/login" className={styles.aulaLink}>
              Aula
            </Link>
            <Link href="/curso" className={styles.courseShortcut}>
              <span className={styles.pulseDot} />
              Curso IA
            </Link>

            <button
              type="button"
              className={styles.menuTrigger}
              aria-expanded={menuOpen}
              aria-label={menuOpen ? 'Cerrar menú' : 'Abrir menú'}
              onClick={() => setMenuOpen((prev) => !prev)}
            >
              <span>{menuOpen ? 'Cerrar' : 'Menú'}</span>
              <span className={`${styles.menuLines} ${menuOpen ? styles.open : ''}`}>
                <span />
                <span />
              </span>
            </button>
          </div>
        </div>
      </header>

      <AnimatePresence>
        {menuOpen && (
          <motion.div
            className={styles.overlay}
            data-lenis-prevent
            role="dialog"
            aria-modal="true"
            aria-label="Menú principal"
            initial={{ opacity: 1 }}
            exit={{ opacity: 1, transition: { duration: 0.45 } }}
          >
            {/* Telón de 6 rendijas oscuras en cascada */}
            <div className={styles.slatsBackdrop} aria-hidden="true">
              {Array.from({ length: SLAT_COUNT }).map((_, idx) => (
                <motion.div
                  key={idx}
                  className={styles.slat}
                  initial={{ scaleY: 0 }}
                  animate={{ scaleY: 1 }}
                  exit={{ scaleY: 0 }}
                  transition={{
                    duration: 0.55,
                    delay: idx * 0.032,
                    ease: EASE_ZAGA,
                  }}
                />
              ))}
            </div>

            <motion.div
              className={styles.overlayContent}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.35, delay: 0.16, ease: EASE_ZAGA }}
            >
              <div className={styles.overlayInner}>
                {/* Columna izquierda: Enlaces editoriales gigantes */}
                <nav
                  className={styles.navList}
                  onMouseLeave={() => setHoveredIdx(null)}
                >
                  {NAV_ITEMS.map((item, idx) => {
                    const isCurrent =
                      item.href === '/'
                        ? pathname === '/'
                        : pathname.startsWith(item.href);
                    const isHighlighted =
                      hoveredIdx !== null ? hoveredIdx === idx : isCurrent;
                    const isDimmed = hoveredIdx !== null && hoveredIdx !== idx;

                    return (
                      <motion.div
                        key={item.href}
                        className={styles.navItemWrap}
                        initial={{ opacity: 0, filter: 'blur(12px)', y: 18 }}
                        animate={{ opacity: 1, filter: 'blur(0px)', y: 0 }}
                        exit={{ opacity: 0, y: -8 }}
                        transition={{
                          duration: 0.65,
                          delay: 0.18 + idx * 0.045,
                          ease: EASE_ZAGA,
                        }}
                      >
                        <div className={styles.navItemRow}>
                          <Link
                            href={item.href}
                            onClick={closeMenu}
                            onMouseEnter={() => setHoveredIdx(idx)}
                            className={`${styles.navMainLink} ${
                              isDimmed ? styles.dimmed : ''
                            }`}
                          >
                            <span className={styles.navIndex}>{item.num}</span>
                            <span>{item.label}</span>
                            {isHighlighted && (
                              <motion.span
                                layoutId="zaga-menu-dot"
                                className={styles.activeMarker}
                                transition={{
                                  type: 'spring',
                                  stiffness: 320,
                                  damping: 26,
                                }}
                              />
                            )}
                          </Link>

                          {item.hasChildren && (
                            <button
                              type="button"
                              className={styles.subToggle}
                              aria-expanded={servicesExpanded}
                              aria-label="Mostrar los 4 servicios"
                              onClick={() =>
                                setServicesExpanded((prev) => !prev)
                              }
                            >
                              {servicesExpanded ? (
                                <Minus size={16} />
                              ) : (
                                <Plus size={16} />
                              )}
                            </button>
                          )}
                        </div>

                        {item.hasChildren && (
                          <AnimatePresence initial={false}>
                            {servicesExpanded && (
                              <motion.div
                                initial={{ height: 0, opacity: 0 }}
                                animate={{ height: 'auto', opacity: 1 }}
                                exit={{ height: 0, opacity: 0 }}
                                transition={{ duration: 0.4, ease: EASE_ZAGA }}
                                style={{ overflow: 'hidden' }}
                              >
                                <div className={styles.subLinks}>
                                  {SERVICE_LINKS.map((sub) => (
                                    <Link key={sub.href} href={sub.href} onClick={closeMenu}>
                                      
                                      {sub.title}
                                    </Link>
                                  ))}
                                </div>
                              </motion.div>
                            )}
                          </AnimatePresence>
                        )}
                      </motion.div>
                    );
                  })}
                </nav>

                {/* Columna derecha: Fotografía editorial con cortina reactiva */}
                <div className={styles.previewCol}>
                  <div className={styles.previewFrame}>
                    <AnimatePresence mode="sync">
                      <motion.img
                        key={previewItem.image}
                        src={previewItem.image}
                        alt={previewItem.label}
                        className={styles.previewImg}
                        initial={{ clipPath: 'inset(100% 0% 0% 0%)', scale: 1.1 }}
                        animate={{ clipPath: 'inset(0% 0% 0% 0%)', scale: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.65, ease: EASE_ZAGA }}
                      />
                    </AnimatePresence>
                  </div>

                  <div className={styles.previewMeta}>
                    <span>{previewItem.num} · {previewItem.label}</span>
                    <span>{previewItem.caption}</span>
                  </div>
                </div>
              </div>

              {/* Pie del menú con tus KineticButtons */}
              <div className={styles.overlayFoot}>
                <div className={styles.footActions}>
                  <KineticButton
                    href="/curso/registro"
                    label="Inscribirme al curso"
                    variant="lightFuchsia"
                  />
                  <KineticButton
                    href="/login"
                    label="Entrar al aula"
                    variant="light"
                  />
                </div>

                <span className={styles.footMeta}>
                  @zaga_estudio · Redes Sociales + IA
                </span>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}