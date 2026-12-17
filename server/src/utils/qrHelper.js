import crypto from 'crypto';
import QRCode from 'qrcode';

function getQrSecret() {
  return process.env.QR_SECRET || process.env.JWT_SECRET || 'evento-dev-qr-secret-change-me';
}

/**
 * Generate a unique human-friendly booking code (e.g., EVT-2026-A9K4M2).
 */
export function generateBookingCode() {
  const year = new Date().getFullYear();
  const randomPart = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `EVT-${year}-${randomPart}`;
}

/**
 * Create a signed token embedded into the ticket QR code.
 */
export function signTicketToken({ bookingCode, eventId, userId }) {
  const payload = `${bookingCode}|${eventId}|${userId}`;
  const signature = crypto
    .createHmac('sha256', getQrSecret())
    .update(payload)
    .digest('hex')
    .slice(0, 24);
  return `${bookingCode}.${signature}`;
}

/**
 * Verify a scanned/entered QR token against a booking record.
 */
export function verifyTicketToken(token, booking) {
  if (!token || !booking) return false;
  const expected = signTicketToken({
    bookingCode: booking.bookingCode,
    eventId: String(booking.event._id || booking.event),
    userId: String(booking.user._id || booking.user),
  });

  if (token.length !== expected.length) {
    return false;
  }

  return crypto.timingSafeEqual(Buffer.from(token), Buffer.from(expected));
}

/**
 * Generate a PNG data URL for a ticket QR payload.
 */
export async function generateQrDataUrl(qrPayload) {
  return QRCode.toDataURL(qrPayload, {
    width: 280,
    margin: 2,
    color: {
      dark: '#070B1E',
      light: '#FFFFFF',
    },
  });
}
