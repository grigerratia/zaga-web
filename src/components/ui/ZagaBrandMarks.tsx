export function ZagaWordmark({
  light = false,
  showSub = false,
}: {
  light?: boolean;
  showSub?: boolean;
}) {
  const ink = light ? '#FFFFFF' : '#1B1B6B';

  return (
    <span
      style={{
        display: 'inline-flex',
        flexDirection: 'column',
        lineHeight: 1,
        userSelect: 'none',
      }}
    >
      <svg
        width="98"
        height="35"
        viewBox="0 0 188 66"
        fill="none"
        aria-label="ZAGA Estudio Creativo"
      >
        <path
          d="M8 14H48L18 48H48"
          stroke={ink}
          strokeWidth="9.5"
          strokeLinecap="butt"
          strokeLinejoin="miter"
        />
        <circle cx="53" cy="48" r="5" fill="#F0325A" />

        <circle cx="82" cy="34" r="15.5" stroke={ink} strokeWidth="9" />
        <path d="M97.5 18V51" stroke={ink} strokeWidth="9" />

        <circle cx="126" cy="34" r="15.5" stroke={ink} strokeWidth="9" />
        <path d="M141.5 18V45" stroke={ink} strokeWidth="9" />

        <path
          d="M145 5C148.8 5 151.5 7.8 151.5 11.6C151.5 16.2 148 19.6 144.4 21.6L142 18.9C144.3 17.3 145.4 15.5 145.4 13.7C142.4 13.3 140.5 11.2 140.5 8.7C140.5 6.4 142.4 5 145 5Z"
          fill="#F0325A"
        />

        <path
          d="M108 55C118.5 62.5 133.5 62.5 144 55"
          stroke="#F0325A"
          strokeWidth="7.5"
          strokeLinecap="butt"
        />

        <circle cx="167" cy="34" r="15.5" stroke={ink} strokeWidth="9" />
        <path d="M182.5 18V51" stroke={ink} strokeWidth="9" />
      </svg>

      {showSub && (
        <span
          style={{
            fontSize: '0.56rem',
            letterSpacing: '0.24em',
            textTransform: 'uppercase',
            color: light ? 'rgba(255,255,255,0.65)' : '#1B1B6B',
            marginTop: '3px',
            fontWeight: 600,
          }}
        >
          Estudio Creativo
        </span>
      )}
    </span>
  );
}

/** Curva fucsia gruesa fiel al logo, con dibujo de trazo animado */
export function ZagaCurve({
  width = 180,
  className = '',
  animated = false,
}: {
  width?: number;
  className?: string;
  animated?: boolean;
}) {
  return (
    <svg
      width={width}
      height={Math.round(width * 0.2)}
      viewBox="0 0 180 36"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <path
        d="M8 6C54 30 126 30 172 6"
        stroke="#F0325A"
        strokeWidth="11"
        strokeLinecap="butt"
        className={animated ? 'zaga-curve-draw' : undefined}
      />
    </svg>
  );
}

export function ZagaApostrophe({
  size = 22,
  className = '',
}: {
  size?: number;
  className?: string;
}) {
  return (
    <svg
      width={size}
      height={Math.round(size * 1.45)}
      viewBox="0 0 22 32"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <path
        d="M11 2C16.8 2 21 6.2 21 12.2C21 19.6 15.8 25.2 9.2 29.4L5.5 25.4C9.5 22.8 11.4 19.8 11.6 17C6.8 16.4 3.5 13 3.5 9C3.5 5 6.8 2 11 2Z"
        fill="#F0325A"
      />
    </svg>
  );
}