import crypto from 'crypto';

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isUuid(value: string): boolean {
  return UUID_REGEX.test(value);
}

/**
 * Garantiza que una ruta de redirección sea interna y segura (previene Open Redirect).
 */
export function sanitizeRedirectPath(
  raw: string | null | undefined,
  fallback = '/'
): string {
  if (!raw) return fallback;
  const trimmed = raw.trim();
  if (
    !trimmed.startsWith('/') ||
    trimmed.startsWith('//') ||
    trimmed.startsWith('/\\') ||
    trimmed.includes('\r') ||
    trimmed.includes('\n')
  ) {
    return fallback;
  }
  try {
    const parsed = new URL(trimmed, 'https://zaga.local');
    if (parsed.origin !== 'https://zaga.local') return fallback;
    return `${parsed.pathname}${parsed.search}${parsed.hash}`;
  } catch {
    return fallback;
  }
}

export function escapeHtml(value: unknown): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Escapa celdas CSV según RFC 4180 y neutraliza fórmulas de Excel/Sheets (CWE-1236).
 */
export function escapeCsvCell(value: unknown): string {
  let str = String(value ?? '');
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  if (
    str.includes(',') ||
    str.includes('"') ||
    str.includes('\n') ||
    str.includes('\r')
  ) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function sanitizeWhatsappNumber(
  raw: string | null | undefined,
  fallback = '584120837354'
): string {
  const digits = String(raw ?? '').replace(/\D/g, '');
  return digits.length >= 10 ? digits : fallback;
}

export function getSafeSiteUrl(): string {
  const raw = process.env.NEXT_PUBLIC_SITE_URL?.trim() || 'http://localhost:3000';
  return raw.replace(/\/+$/, '');
}

function getHmacSecret(): string {
  return (
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    'zaga-dev-fallback-secret'
  );
}

/**
 * Firma HMAC-SHA256 para autorizar el acceso a /curso/pago?e=<id>&t=<token>
 * y a markPaymentSentAction sin requerir sesión de usuario.
 */
export function signEnrollmentToken(enrollmentId: string): string {
  return crypto
    .createHmac('sha256', getHmacSecret())
    .update(`enrollment:${enrollmentId}`)
    .digest('hex')
    .slice(0, 32);
}

export function verifyEnrollmentToken(
  enrollmentId: string,
  token: string | null | undefined
): boolean {
  if (!enrollmentId || !token || !isUuid(enrollmentId)) return false;
  const expected = signEnrollmentToken(enrollmentId);
  const a = Buffer.from(token);
  const b = Buffer.from(expected);
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

/**
 * Verificación centralizada de Cloudflare Turnstile con timeout y manejo seguro de fallos.
 */
export async function verifyTurnstileToken(token?: string): Promise<boolean> {
  const secret = process.env.TURNSTILE_SECRET_KEY?.trim();
  if (!secret) return true;
  if (!token || token.trim().length === 0) return false;

  try {
    const formData = new FormData();
    formData.append('secret', secret);
    formData.append('response', token.trim());

    const res = await fetch(
      'https://challenges.cloudflare.com/turnstile/v0/siteverify',
      {
        method: 'POST',
        body: formData,
        signal: AbortSignal.timeout(8000),
      }
    );

    if (!res.ok) return false;
    const data = (await res.json()) as { success?: boolean };
    return Boolean(data.success);
  } catch (err) {
    console.error('[Turnstile verify error]:', err);
    return false;
  }
}

/**
 * Limitador ligero en memoria por ventana deslizante (defensa en profundidad en Server Actions).
 */
const rateLimitStore = new Map<string, number[]>();

export function checkRateLimit(
  key: string,
  limit = 10,
  windowMs = 60_000
): boolean {
  const now = Date.now();
  const timestamps = (rateLimitStore.get(key) ?? []).filter(
    (ts) => now - ts < windowMs
  );

  if (timestamps.length >= limit) {
    rateLimitStore.set(key, timestamps);
    return false;
  }

  timestamps.push(now);
  rateLimitStore.set(key, timestamps);

  // Evitar crecimiento indefinido en instancias de larga vida
  if (rateLimitStore.size > 500) {
    for (const [k, list] of rateLimitStore.entries()) {
      const fresh = list.filter((ts) => now - ts < windowMs);
      if (fresh.length === 0) rateLimitStore.delete(k);
      else rateLimitStore.set(k, fresh);
    }
  }

  return true;
}

/**
 * Resuelve el origen correcto detrás de proxies (Vercel / reverse proxy)
 * para rutas de autenticación server-side.
 */
export function resolveRequestOrigin(request: Request): string {
  const url = new URL(request.url);
  const forwardedHost = request.headers.get('x-forwarded-host');
  const forwardedProto = request.headers.get('x-forwarded-proto') || 'https';
  if (forwardedHost && process.env.NODE_ENV === 'production') {
    return `${forwardedProto}://${forwardedHost}`;
  }
  return url.origin;
}
