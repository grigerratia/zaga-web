export function ZagaWordmark({
  light = false,
}: {
  light?: boolean;
  showSub?: boolean;
}) {
  return (
    <span
      style={{
        position: 'relative',
        display: 'inline-block',
        height: '36px',
        aspectRatio: '2953 / 1070',
        lineHeight: 0,
        userSelect: 'none',
      }}
    >
      <img
        src="/images/logo-zaga.png"
        alt="ZAGA Estudio Creativo"
        width={100}
        height={36}
        style={{
          position: 'absolute',
          inset: 0,
          width: '100%',
          height: '100%',
          objectFit: 'contain',
          opacity: light ? 0 : 1,
          transition: 'opacity 0.25s ease',
        }}
      />
      <img
        src="/images/logo-zaga-white.png"
        alt=""
        aria-hidden="true"
        width={100}
        height={36}
        style={{
          position: 'absolute',
          inset: 0,
          width: '100%',
          height: '100%',
          objectFit: 'contain',
          opacity: light ? 1 : 0,
          transition: 'opacity 0.25s ease',
        }}
      />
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