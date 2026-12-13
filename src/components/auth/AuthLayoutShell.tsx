import type { ReactNode } from 'react';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import styles from './AuthShell.module.scss';

export function AuthLayoutShell({
  title,
  subtitle,
  backHref = '/',
  backLabel = 'Inicio',
  children,
}: {
  title: string;
  subtitle?: string;
  backHref?: string;
  backLabel?: string;
  children: ReactNode;
}) {
  return (
    <main className={styles.authPage}>
      <div className={styles.authWrap}>
        <div className={styles.topBar}>
          <Link href={backHref} className={styles.backLink}>
            <ArrowLeft size={15} strokeWidth={2} />
            <span>{backLabel}</span>
          </Link>
          <img
            src="/images/logo-zaga.png"
            alt="ZAGA Estudio Creativo"
            className={styles.brandLogo}
          />
        </div>

        <section className={styles.card}>
          <div className={styles.formHeader}>
            <h1 className={styles.formTitle}>{title}</h1>
            {subtitle && <p className={styles.formSub}>{subtitle}</p>}
          </div>

          {children}
        </section>
      </div>
    </main>
  );
}
