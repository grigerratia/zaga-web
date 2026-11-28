import { Resend } from 'resend';

const resend = new Resend(process.env.RESEND_API_KEY);
const FROM_EMAIL =
  process.env.RESEND_FROM_EMAIL || 'ZAGA Estudio <hola@zagaestudio.com>';
const DEV_TO = process.env.RESEND_DEV_TO?.trim();

function resolveRecipient(realEmail: string) {
  return DEV_TO || realEmail;
}

function resolveSubject(subject: string, realEmail: string) {
  return DEV_TO ? `[TEST → ${realEmail}] ${subject}` : subject;
}

export async function sendClassroomAccessEmail(params: {
  to: string;
  fullName: string;
  courseTitle: string;
  accessLink: string;
}) {
  const { to, fullName, courseTitle, accessLink } = params;

  const { error } = await resend.emails.send({
    from: FROM_EMAIL,
    to: resolveRecipient(to),
    subject: resolveSubject(
      `¡Tu pago fue confirmado! Acceso a ${courseTitle} — ZAGA`,
      to
    ),
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 580px; margin: 0 auto; color: #1B1B6B;">
        <h2 style="color: #1B1B6B;">¡Bienvenido/a a ZAGA, ${fullName}!</h2>
        <p style="color: #333; line-height: 1.6;">
          Tu pago para el curso <strong>${courseTitle}</strong> ha sido verificado con éxito.
          Ya tienes acceso de por vida al aula virtual, clases grabadas, plantillas y actualizaciones.
        </p>
        <p style="margin: 28px 0;">
          <a href="${accessLink}"
             style="background-color: #F0325A; color: #ffffff; padding: 14px 24px;
                    text-decoration: none; border-radius: 8px; font-weight: bold; display: inline-block;">
            Crear mi contraseña y entrar al aula
          </a>
        </p>
        <p style="color: #666; font-size: 13px;">
          Si el botón no funciona, copia y pega este enlace en tu navegador:<br />
          <a href="${accessLink}" style="color: #1B1B6B;">${accessLink}</a>
        </p>
      </div>
    `,
  });

  if (error) {
    throw new Error(`Error enviando correo de acceso: ${error.message}`);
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

  await Promise.all([
    resend.emails.send({
      from: FROM_EMAIL,
      to: resolveRecipient(studentEmail),
      subject: resolveSubject(
        `Recibimos tu registro en ${courseTitle} — ZAGA`,
        studentEmail
      ),
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 580px; margin: 0 auto; color: #1B1B6B;">
          <h2>¡Hola, ${studentName}!</h2>
          <p style="color: #333; line-height: 1.6;">
            Registramos tu inscripción al curso <strong>${courseTitle}</strong> (Monto: <strong>$${amountDue} USD</strong>).
          </p>
          <p style="color: #333; line-height: 1.6;">
            Para activar tu acceso al aula virtual, realiza tu pago y envíanos el comprobante por WhatsApp.
            Apenas lo verifiquemos recibirás tus credenciales en este mismo correo.
          </p>
        </div>
      `,
    }),
    resend.emails.send({
      from: FROM_EMAIL,
      to: resolveRecipient(adminEmail),
      subject: resolveSubject(
        `Nuevo registro al curso: ${studentName}`,
        adminEmail
      ),
      html: `
        <div style="font-family: Arial, sans-serif; color: #1B1B6B;">
          <h3>Nueva inscripción pendiente de pago</h3>
          <ul>
            <li><strong>Alumno:</strong> ${studentName}</li>
            <li><strong>Correo:</strong> ${studentEmail}</li>
            <li><strong>WhatsApp:</strong> ${studentPhone}</li>
            <li><strong>Curso:</strong> ${courseTitle}</li>
            <li><strong>Monto:</strong> $${amountDue} USD</li>
          </ul>
        </div>
      `,
    }),
  ]);
}