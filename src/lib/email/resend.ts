import { Resend } from 'resend';
import { escapeHtml } from '@/lib/security';

let resendInstance: Resend | null = null;

function getResend(): Resend {
  if (!resendInstance) {
    const apiKey = process.env.RESEND_API_KEY?.trim();
    if (!apiKey) {
      throw new Error('Falta configurar RESEND_API_KEY en el servidor.');
    }
    resendInstance = new Resend(apiKey);
  }
  return resendInstance;
}

function getFromEmail(): string {
  return (
    process.env.RESEND_FROM_EMAIL?.trim() ||
    'ZAGA Estudio <hola@zagaestudio.com>'
  );
}

/**
 * RESEND_DEV_TO solo aplica fuera de producción para evitar secuestro de correos reales.
 */
function getDevOverride(): string | undefined {
  if (process.env.NODE_ENV === 'production') return undefined;
  return process.env.RESEND_DEV_TO?.trim() || undefined;
}

function resolveRecipient(realEmail: string) {
  return getDevOverride() || realEmail;
}

function resolveSubject(subject: string, realEmail: string) {
  return getDevOverride() ? `[TEST → ${realEmail}] ${subject}` : subject;
}

export async function sendClassroomAccessEmail(params: {
  to: string;
  fullName: string;
  courseTitle: string;
  accessLink: string;
}) {
  const { to, fullName, courseTitle, accessLink } = params;
  const safeName = escapeHtml(fullName);
  const safeCourse = escapeHtml(courseTitle);
  const safeLink = escapeHtml(accessLink);

  const { error } = await getResend().emails.send({
    from: getFromEmail(),
    to: resolveRecipient(to),
    subject: resolveSubject(
      `¡Tu pago fue confirmado! Acceso a ${courseTitle} — ZAGA`,
      to
    ),
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 580px; margin: 0 auto; color: #1B1B6B;">
        <h2 style="color: #1B1B6B;">¡Bienvenido/a a ZAGA, ${safeName}!</h2>
        <p style="color: #333; line-height: 1.6;">
          Tu pago para el curso <strong>${safeCourse}</strong> ha sido verificado con éxito.
          Ya tienes acceso de por vida al aula virtual, clases grabadas, plantillas y actualizaciones.
        </p>
        <p style="margin: 28px 0;">
          <a href="${safeLink}"
             style="background-color: #F0325A; color: #ffffff; padding: 14px 24px;
                    text-decoration: none; border-radius: 8px; font-weight: bold; display: inline-block;">
            Crear mi contraseña y entrar al aula
          </a>
        </p>
        <p style="color: #666; font-size: 13px;">
          Si el botón no funciona, copia y pega este enlace en tu navegador:<br />
          <a href="${safeLink}" style="color: #1B1B6B;">${safeLink}</a>
        </p>
      </div>
    `,
  });

  if (error) {
    throw new Error(`Error enviando correo de acceso: ${error.message}`);
  }
}

/**
 * Para alumnos existentes que compran un nuevo curso: no fuerza cambio de contraseña.
 */
export async function sendCourseUnlockedEmail(params: {
  to: string;
  fullName: string;
  courseTitle: string;
  courseUrl: string;
}) {
  const { to, fullName, courseTitle, courseUrl } = params;
  const safeName = escapeHtml(fullName);
  const safeCourse = escapeHtml(courseTitle);
  const safeUrl = escapeHtml(courseUrl);

  const { error } = await getResend().emails.send({
    from: getFromEmail(),
    to: resolveRecipient(to),
    subject: resolveSubject(
      `¡Nuevo curso desbloqueado! ${courseTitle} — ZAGA`,
      to
    ),
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 580px; margin: 0 auto; color: #1B1B6B;">
        <h2 style="color: #1B1B6B;">¡Hola de nuevo, ${safeName}!</h2>
        <p style="color: #333; line-height: 1.6;">
          Tu pago para <strong>${safeCourse}</strong> fue verificado con éxito.
          Ya está disponible dentro de tu misma cuenta del Aula Virtual de ZAGA (usa tu correo y contraseña habituales).
        </p>
        <p style="margin: 28px 0;">
          <a href="${safeUrl}"
             style="background-color: #F0325A; color: #ffffff; padding: 14px 24px;
                    text-decoration: none; border-radius: 8px; font-weight: bold; display: inline-block;">
            Entrar al curso ahora
          </a>
        </p>
        <p style="color: #666; font-size: 13px;">
          Si olvidaste tu contraseña, puedes restablecerla en cualquier momento desde la pantalla de inicio de sesión.
        </p>
      </div>
    `,
  });

  if (error) {
    throw new Error(`Error enviando correo de curso desbloqueado: ${error.message}`);
  }
}

export async function sendEnrollmentNotifications(params: {
  studentEmail: string;
  studentName: string;
  studentPhone: string;
  courseTitle: string;
  amountDue: number;
  adminEmail: string;
}) {
  const {
    studentEmail,
    studentName,
    studentPhone,
    courseTitle,
    amountDue,
    adminEmail,
  } = params;

  const safeName = escapeHtml(studentName);
  const safeEmail = escapeHtml(studentEmail);
  const safePhone = escapeHtml(studentPhone);
  const safeCourse = escapeHtml(courseTitle);
  const safeAmount = escapeHtml(amountDue);

  const resend = getResend();
  const from = getFromEmail();

  const [studentRes, adminRes] = await Promise.all([
    resend.emails.send({
      from,
      to: resolveRecipient(studentEmail),
      subject: resolveSubject(
        `Recibimos tu registro en ${courseTitle} — ZAGA`,
        studentEmail
      ),
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 580px; margin: 0 auto; color: #1B1B6B;">
          <h2>¡Hola, ${safeName}!</h2>
          <p style="color: #333; line-height: 1.6;">
            Registramos tu inscripción al curso <strong>${safeCourse}</strong> (Monto: <strong>$${safeAmount} USD</strong>).
          </p>
          <p style="color: #333; line-height: 1.6;">
            Para activar tu acceso al aula virtual, realiza tu pago y envíanos el comprobante por WhatsApp.
            Apenas lo verifiquemos recibirás tus credenciales en este mismo correo.
          </p>
        </div>
      `,
    }),
    resend.emails.send({
      from,
      to: resolveRecipient(adminEmail),
      subject: resolveSubject(
        `Nuevo registro al curso: ${studentName}`,
        adminEmail
      ),
      html: `
        <div style="font-family: Arial, sans-serif; color: #1B1B6B;">
          <h3>Nueva inscripción pendiente de pago</h3>
          <ul>
            <li><strong>Alumno:</strong> ${safeName}</li>
            <li><strong>Correo:</strong> ${safeEmail}</li>
            <li><strong>WhatsApp:</strong> ${safePhone}</li>
            <li><strong>Curso:</strong> ${safeCourse}</li>
            <li><strong>Monto:</strong> $${safeAmount} USD</li>
          </ul>
        </div>
      `,
    }),
  ]);

  if (studentRes.error) {
    console.warn('[Resend student enrollment mail]:', studentRes.error.message);
  }
  if (adminRes.error) {
    console.warn('[Resend admin enrollment mail]:', adminRes.error.message);
  }
}

export async function sendContactLeadNotification(params: {
  fullName: string;
  email: string;
  phone: string | null;
  serviceInterest: string;
  message: string;
  adminEmail: string;
}) {
  const safeName = escapeHtml(params.fullName);
  const safeEmail = escapeHtml(params.email);
  const safePhone = escapeHtml(params.phone ?? 'No indicado');
  const safeService = escapeHtml(params.serviceInterest);
  const safeMessage = escapeHtml(params.message).replace(/\n/g, '<br />');

  const { error } = await getResend().emails.send({
    from: getFromEmail(),
    to: resolveRecipient(params.adminEmail),
    subject: resolveSubject(
      `Nuevo mensaje web (${params.serviceInterest}): ${params.fullName}`,
      params.adminEmail
    ),
    html: `
      <div style="font-family: Arial, sans-serif; color: #1B1B6B; max-width: 600px;">
        <h3>Nuevo contacto desde zagaestudio.com</h3>
        <ul>
          <li><strong>Nombre:</strong> ${safeName}</li>
          <li><strong>Correo:</strong> ${safeEmail}</li>
          <li><strong>Teléfono:</strong> ${safePhone}</li>
          <li><strong>Interés:</strong> ${safeService}</li>
        </ul>
        <p style="background: #f5f6fb; padding: 14px; border-radius: 6px; color: #222; line-height: 1.6;">
          ${safeMessage}
        </p>
      </div>
    `,
  });

  if (error) {
    console.warn('[Resend contact lead mail]:', error.message);
  }
}

export async function sendAdminInviteEmail({
  to,
  fullName,
  loginUrl,
  needsPasswordSetup,
}: {
  to: string;
  fullName: string;
  loginUrl: string;
  needsPasswordSetup: boolean;
}) {
  const safeName = escapeHtml(fullName);
  const safeUrl = escapeHtml(loginUrl);

  const bodyText = needsPasswordSetup
    ? 'Se ha creado tu acceso como <strong>Administrador</strong> de ZAGA Estudio Creativo. Haz clic en el botón para crear tu contraseña y entrar al panel:'
    : 'Tu cuenta ahora tiene permisos de <strong>Administrador</strong> en ZAGA Estudio Creativo. Puedes entrar con tu correo y contraseña actuales desde el botón:';

  const ctaLabel = needsPasswordSetup
    ? 'Crear contraseña y entrar al panel'
    : 'Entrar al panel administrativo';

  const { error } = await getResend().emails.send({
    from: getFromEmail(),
    to: resolveRecipient(to),
    subject: resolveSubject('Acceso de Administrador — ZAGA Estudio Creativo', to),
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 580px; margin: 0 auto; color: #1B1B6B;">
        <h2 style="color: #1B1B6B;">Hola, ${safeName}</h2>
        <p style="color: #333; line-height: 1.6;">${bodyText}</p>
        <p style="margin: 28px 0;">
          <a href="${safeUrl}"
             style="background-color: #FA2A7B; color: #ffffff; padding: 14px 24px;
                    text-decoration: none; font-weight: bold; display: inline-block;">
            ${ctaLabel}
          </a>
        </p>
        <p style="color: #666; font-size: 13px;">
          Si el botón no funciona, copia y pega este enlace en tu navegador:<br />
          <a href="${safeUrl}" style="color: #1B1B6B;">${safeUrl}</a>
        </p>
      </div>
    `,
  });

  if (error) {
    throw new Error(`Error enviando invitación administrativa: ${error.message}`);
  }
}
