import Link from 'next/link';

export default function NotFound() {
  return (
    <main
      style={{
        minHeight: '100svh',
        display: 'grid',
        placeItems: 'center',
        background: '#060714',
        color: '#ffffff',
        padding: '2rem',
        fontFamily: 'var(--font-body), sans-serif',
      }}
    >
      <div style={{ maxWidth: '520px', textAlign: 'center' }}>
        <p
          style={{
            fontFamily: 'var(--font-display), sans-serif',
            fontSize: '0.75rem',
            fontWeight: 700,
            letterSpacing: '0.2em',
            textTransform: 'uppercase',
            color: '#00c8f0',
            marginBottom: '1rem',
          }}
        >
          Error 404 · ZAGA Estudio Creativo
        </p>
        <h1
          style={{
            fontFamily: 'var(--font-display), sans-serif',
            fontSize: 'clamp(2.4rem, 6vw, 4rem)',
            fontWeight: 700,
            lineHeight: 0.98,
            letterSpacing: '-0.04em',
            margin: '0 0 1.15rem',
          }}
        >
          Página no encontrada<span style={{ color: '#f0325a' }}>.</span>
        </h1>
        <p
          style={{
            color: 'rgba(255,255,255,0.72)',
            lineHeight: 1.65,
            margin: '0 0 2rem',
          }}
        >
          La ruta que buscas fue movida o no existe. Puedes volver al inicio o
          explorar nuestros cursos y servicios.
        </p>
        <div
          style={{
            display: 'flex',
            justifyContent: 'center',
            gap: '1rem',
            flexWrap: 'wrap',
          }}
        >
          <Link
            href="/"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              padding: '0.85rem 1.6rem',
              background: '#f0325a',
              color: '#ffffff',
              textDecoration: 'none',
              fontFamily: 'var(--font-display), sans-serif',
              fontSize: '0.78rem',
              fontWeight: 700,
              letterSpacing: '0.14em',
              textTransform: 'uppercase',
            }}
          >
            Volver al inicio
          </Link>
          <Link
            href="/curso"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              padding: '0.85rem 1.6rem',
              border: '1px solid rgba(255,255,255,0.28)',
              color: '#ffffff',
              textDecoration: 'none',
              fontFamily: 'var(--font-display), sans-serif',
              fontSize: '0.78rem',
              fontWeight: 700,
              letterSpacing: '0.14em',
              textTransform: 'uppercase',
            }}
          >
            Ver cursos
          </Link>
        </div>
      </div>
    </main>
  );
}
