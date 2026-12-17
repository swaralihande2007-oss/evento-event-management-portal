import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { Calendar, CheckCircle2, Download, MapPin, Printer, Sparkles, Ticket, User } from 'lucide-react';
import Modal from './Modal';
import { formatCurrency, formatEventDate } from '../../utils/formatters';

export default function TicketModal({ isOpen, onClose, booking, initialQrUrl }) {
  const [qrDataUrl, setQrDataUrl] = useState(initialQrUrl || '');

  useEffect(() => {
    let active = true;
    if (!booking?.qrToken) return;

    if (initialQrUrl) {
      setQrDataUrl(initialQrUrl);
      return;
    }

    QRCode.toDataURL(booking.qrToken, {
      width: 280,
      margin: 2,
      color: { dark: '#393047', light: '#FFFFFF' },
    })
      .then((url) => {
        if (active) setQrDataUrl(url);
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, [booking, initialQrUrl]);

  if (!booking) return null;

  const event = booking.event || {};

  const handleDownloadPngTicket = () => {
    const canvas = document.createElement('canvas');
    canvas.width = 960;
    canvas.height = 480;
    const ctx = canvas.getContext('2d');

    const grad = ctx.createLinearGradient(0, 0, 960, 480);
    grad.addColorStop(0, '#F8F6FF');
    grad.addColorStop(0.55, '#E9DFFF');
    grad.addColorStop(1, '#F1D9E7');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 960, 480);

    ctx.strokeStyle = '#B99AEF';
    ctx.lineWidth = 4;
    ctx.strokeRect(18, 18, 924, 444);

    ctx.fillStyle = '#746787';
    ctx.font = 'bold 18px sans-serif';
    ctx.fillText('EVÉNTO · VERIFIED E-TICKET (DEMO BOOKING)', 48, 66);

    ctx.fillStyle = '#393047';
    ctx.font = 'bold 34px sans-serif';
    ctx.fillText((event.title || 'Evénto Experience').slice(0, 36), 48, 124);

    ctx.fillStyle = '#534766';
    ctx.font = '20px sans-serif';
    ctx.fillText(`Date: ${formatEventDate(event.date)} · ${event.time || ''}`, 48, 178);
    ctx.fillText(`Venue: ${event.venue || ''}, ${event.city || ''}`, 48, 214);
    ctx.fillText(`Attendee: ${booking.attendeeName}`, 48, 266);
    ctx.fillText(`Tier: ${booking.ticketTier} × ${booking.quantity}`, 48, 302);
    ctx.fillText(`Total (Demo): ${formatCurrency(booking.totalAmount)}`, 48, 338);

    ctx.fillStyle = '#393047';
    ctx.fillRect(48, 376, 300, 48);
    ctx.fillStyle = '#F8F6FF';
    ctx.font = 'bold 22px monospace';
    ctx.fillText(booking.bookingCode, 68, 408);

    ctx.setLineDash([8, 8]);
    ctx.strokeStyle = '#B99AEF';
    ctx.beginPath();
    ctx.moveTo(640, 36);
    ctx.lineTo(640, 444);
    ctx.stroke();

    if (qrDataUrl) {
      const img = new Image();
      img.onload = () => {
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(682, 92, 236, 236);
        ctx.drawImage(img, 692, 102, 216, 216);
        ctx.fillStyle = '#534766';
        ctx.font = '15px sans-serif';
        ctx.fillText('Scan at venue entrance', 720, 362);

        const link = document.createElement('a');
        link.download = `Evento-Ticket-${booking.bookingCode}.png`;
        link.href = canvas.toDataURL('image/png');
        link.click();
      };
      img.src = qrDataUrl;
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Your Evénto Pass" maxWidth="max-w-2xl">
      <div className="space-y-6">
        <div className="overflow-hidden rounded-3xl border border-lavender-300 bg-gradient-to-br from-offwhite via-lavender-100 to-blush-100 shadow-card">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-lavender-300/60 bg-white/80 px-6 py-3.5">
            <span className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-plum">
              <Sparkles className="h-4 w-4 text-lilac-700" />
              Evénto Digital Pass
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-800">
              <CheckCircle2 className="h-3.5 w-3.5" />
              {booking.status === 'checked_in'
                ? 'Checked In'
                : booking.status === 'cancelled'
                ? 'Cancelled'
                : 'Confirmed (Demo)'}
            </span>
          </div>

          <div className="grid gap-6 p-6 md:grid-cols-[1fr_auto]">
            <div className="space-y-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-plum-500">
                  {event.category || 'Experience'}
                </p>
                <h3 className="mt-1 font-display text-2xl font-extrabold text-plum">
                  {event.title || 'Evénto Celebration'}
                </h3>
              </div>

              <div className="grid gap-2.5 text-sm text-plum-700 sm:grid-cols-2">
                <div className="flex items-center gap-2">
                  <Calendar className="h-4 w-4 text-lilac-700" />
                  <span>
                    {formatEventDate(event.date)} · {event.time}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <MapPin className="h-4 w-4 text-lilac-700" />
                  <span>
                    {event.venue}, {event.city}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <User className="h-4 w-4 text-lilac-700" />
                  <span>{booking.attendeeName}</span>
                </div>
                <div className="flex items-center gap-2">
                  <Ticket className="h-4 w-4 text-lilac-700" />
                  <span>
                    {booking.ticketTier} × {booking.quantity}
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <div className="rounded-2xl border border-lavender-300 bg-white px-4 py-2">
                  <p className="text-[10px] uppercase tracking-widest text-plum-400">Booking ID</p>
                  <p className="font-mono text-base font-bold text-plum">{booking.bookingCode}</p>
                </div>
                <div className="rounded-2xl border border-lavender-300 bg-white px-4 py-2">
                  <p className="text-[10px] uppercase tracking-widest text-plum-400">Total (Demo)</p>
                  <p className="font-display text-base font-bold text-plum">
                    {formatCurrency(booking.totalAmount)}
                  </p>
                </div>
              </div>
            </div>

            <div className="flex flex-col items-center justify-center rounded-2xl border border-lavender-300 bg-white p-4 text-plum">
              {qrDataUrl ? (
                <img src={qrDataUrl} alt={`QR Code for ${booking.bookingCode}`} className="h-40 w-40" />
              ) : (
                <div className="flex h-40 w-40 items-center justify-center text-xs text-plum-400">
                  Generating QR...
                </div>
              )}
              <p className="mt-2 font-mono text-[11px] font-bold text-plum">{booking.bookingCode}</p>
              <p className="text-[10px] text-plum-500">Present at venue gate</p>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs text-plum-500">Demo booking flow · Instant QR verification ready.</p>
          <div className="flex items-center gap-3">
            <button type="button" onClick={() => window.print()} className="btn-secondary">
              <Printer className="h-4 w-4" />
              Print
            </button>
            <button type="button" onClick={handleDownloadPngTicket} className="btn-primary">
              <Download className="h-4 w-4" />
              Download PNG
            </button>
          </div>
        </div>
      </div>
    </Modal>
  );
}
