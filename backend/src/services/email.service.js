import nodemailer from "nodemailer";

const escapeHtml = (value) =>
  String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");

export const sendRegistrationConfirmation = async (booking) => {
  const port = Number(process.env.SMTP_PORT);
  if (!process.env.SMTP_HOST || !port || !process.env.SMTP_FROM) {
    const error = new Error("SMTP settings are not configured");
    error.code = "EMAIL_NOT_CONFIGURED";
    throw error;
  }
  if (
    (process.env.SMTP_USER && !process.env.SMTP_PASSWORD) ||
    (!process.env.SMTP_USER && process.env.SMTP_PASSWORD)
  ) {
    const error = new Error("SMTP authentication settings are incomplete");
    error.code = "EMAIL_CONFIGURATION_INVALID";
    throw error;
  }

  const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port,
    secure: process.env.SMTP_SECURE === "true" || port === 465,
    ...(process.env.SMTP_USER
      ? {
          auth: {
            user: process.env.SMTP_USER,
            pass: process.env.SMTP_PASSWORD,
          },
        }
      : {}),
  });

  const name = escapeHtml(booking.participant.name);
  const eventName = escapeHtml(booking.event_name);
  const categoryName = escapeHtml(booking.ticket_category_name);
  const registrationId = escapeHtml(booking.id);

  await transporter.sendMail({
    from: process.env.SMTP_FROM,
    to: booking.participant.email,
    subject: `Registration confirmed: ${booking.event_name}`,
    text: `Hello ${booking.participant.name}, your registration for ${booking.event_name} (${booking.ticket_category_name}) is confirmed. Registration ID: ${booking.id}.`,
    html: `<p>Hello ${name},</p><p>Your registration for <strong>${eventName}</strong> (${categoryName}) is confirmed.</p><p>Registration ID: <code>${registrationId}</code></p>`,
  });
};
