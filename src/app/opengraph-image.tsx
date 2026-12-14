import { ImageResponse } from 'next/og';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';

export const alt =
  'ZAGA Estudio Creativo — Estrategia, Dirección Visual y Formación';
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = 'image/png';

export default async function Image() {
  const logoBuffer = await readFile(
    join(process.cwd(), 'public/images/logo-zaga-white.png')
  );
  const logoBase64 = `data:image/png;base64,${logoBuffer.toString('base64')}`;

  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          padding: '64px 76px',
          background: '#060714',
          color: '#ffffff',
          position: 'relative',
          fontFamily: 'sans-serif',
        }}
      >
        {/* Subtle studio glow */}
        <div
          style={{
            position: 'absolute',
            top: '-120px',
            right: '-80px',
            width: '520px',
            height: '520px',
            borderRadius: '9999px',
            background:
              'radial-gradient(circle, rgba(250,42,123,0.28) 0%, rgba(250,42,123,0) 70%)',
          }}
        />
        <div
          style={{
            position: 'absolute',
            bottom: '-140px',
            left: '-60px',
            width: '480px',
            height: '480px',
            borderRadius: '9999px',
            background:
              'radial-gradient(circle, rgba(0,200,240,0.2) 0%, rgba(0,200,240,0) 70%)',
          }}
        />

        {/* Top Row: ZAGA Logo */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <img
            src={logoBase64}
            alt="ZAGA"
            width={155}
            height={56}
            style={{ objectFit: 'contain' }}
          />
          <span
            style={{
              fontSize: 18,
              letterSpacing: '0.18em',
              textTransform: 'uppercase',
              color: '#00c8f0',
              fontWeight: 600,
            }}
          >
            Estudio Creativo
          </span>
        </div>

        {/* Center Headline */}
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: '20px',
            maxWidth: '940px',
          }}
        >
          <div
            style={{
              fontSize: 64,
              fontWeight: 700,
              lineHeight: 1.08,
              letterSpacing: '-0.03em',
              color: '#ffffff',
            }}
          >
            Estrategia, dirección visual y sistemas con IA.
          </div>
          <div
            style={{
              fontSize: 26,
              lineHeight: 1.4,
              color: 'rgba(255,255,255,0.74)',
            }}
          >
            Gestión de redes, pauta publicitaria, equipos In House y academia online.
          </div>
        </div>

        {/* Bottom Meta */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            borderTop: '1px solid rgba(255,255,255,0.14)',
            paddingTop: '24px',
            fontSize: 20,
            color: 'rgba(255,255,255,0.6)',
          }}
        >
          <span>zagaestudio.com</span>
          <span style={{ color: '#fa2a7b', fontWeight: 600 }}>
            Servicios &amp; Academia
          </span>
        </div>
      </div>
    ),
    { ...size }
  );
}
