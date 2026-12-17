import nodemailer from 'nodemailer';

let transporter = null;

function isSmtpConfigured() {
  return Boolean(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS);
}

function getTransporter() {
  if (!isSmtpConfigured()) {
    return null;
  }

  if (!transporter) {
    transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: Number(process.env.SMTP_PORT || 587),
      secure: process.env.SMTP_SECURE === 'true',
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
    });
  }

  return transporter;
}

/**
 * Send an email notification when SMTP is configured; otherwise log cleanly.
 */
export async function sendEmail({ to, subject, html, text }) {
  const from = process.env.SMTP_FROM || 'Evénto Concierge <no-reply@evento.app>';
  const mailTransporter = getTransporter();

  if (!mailTransporter) {
    console.info(`[Email Preview - SMTP not configured] To: ${to} | Subject: ${subject}`);
    return { delivered: false, mode: 'preview' };
  }

  try {
    const info = await mailTransporter.sendMail({
      from,
      to,
      subject,
      text,
      html,
    });
    return { delivered: true, mode: 'smtp', messageId: info.messageId };
  } catch (error) {
    console.warn(`Email delivery failed for ${to}:`, error.message);
    return { delivered: false, mode: 'error', error: error.message };
  }
}

export async function sendBookingConfirmationEmail(booking, event) {
  const formattedDate = new Date(event.date).toLocaleDateString('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  const subject = `Your Evénto Ticket Confirmation – ${event.title} (${booking.bookingCode})`;
  const text = [
    `Hello ${booking.attendeeName},`,
    '',
    `Your demo booking for "${event.title}" is confirmed!`,
    `Booking ID: ${booking.bookingCode}`,
    `Ticket Tier: ${booking.ticketTier} x ${booking.quantity}`,
    `Total Amount (Demo): $${booking.totalAmount.toFixed(2)}`,
    `Date & Time: ${formattedDate} at ${event.time}`,
    `Venue: ${event.venue}, ${event.city}`,
    '',
    'Present your QR ticket from your Evénto Dashboard at the venue entrance.',
    '',
    '— Evénto – Discover. Plan. Celebrate.',
  ].join('\n');

  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; background: #070B1E; color: #F8FAFC; padding: 32px; border-radius: 16px;">
      <h1 style="color: #C4B5FD; margin-top: 0;">Evénto Ticket Confirmed</h1>
      <p>Hello <strong>${booking.attendeeName}</strong>,</p>
      <p>Your reservation for <strong>${event.title}</strong> is confirmed (Demo Booking Flow).</p>
      <div style="background: #0F1633; border: 1px solid #4C1D95; border-radius: 12px; padding: 20px; margin: 20px 0;">
        <p style="margin: 6px 0;"><strong>Booking ID:</strong> ${booking.bookingCode}</p>
        <p style="margin: 6px 0;"><strong>Tier & Quantity:</strong> ${booking.ticketTier} × ${booking.quantity}</p>
        <p style="margin: 6px 0;"><strong>Total (Demo):</strong> $${booking.totalAmount.toFixed(2)}</p>
        <p style="margin: 6px 0;"><strong>When:</strong> ${formattedDate} at ${event.time}</p>
        <p style="margin: 6px 0;"><strong>Where:</strong> ${event.venue}, ${event.city}</p>
      </div>
      <p style="color: #CBD5E1; font-size: 13px;">Sign in to your Evénto dashboard anytime to download your QR ticket.</p>
    </div>
  `;

  return sendEmail({ to: booking.attendeeEmail, subject, text, html });
}
