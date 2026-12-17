import { useEffect, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { ArrowLeft, Calendar, CheckCircle2, Info, MapPin, Minus, Plus, QrCode } from 'lucide-react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import EventImage from '../components/common/EventImage';
import TicketModal from '../components/common/TicketModal';
import { PageLoader } from '../components/common/LoadingSkeleton';
import { formatCurrency, formatEventDate } from '../utils/formatters';

export default function BookingPage() {
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const { user } = useAuth();
  const toast = useToast();

  const [event, setEvent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selectedTierName, setSelectedTierName] = useState(searchParams.get('tier') || '');
  const [quantity, setQuantity] = useState(1);

  const [attendeeName, setAttendeeName] = useState(user?.name || '');
  const [attendeeEmail, setAttendeeEmail] = useState(user?.email || '');
  const [attendeePhone, setAttendeePhone] = useState(user?.phone || '');
  const [specialRequests, setSpecialRequests] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [confirmedBooking, setConfirmedBooking] = useState(null);
  const [qrDataUrl, setQrDataUrl] = useState('');
  const [showTicketModal, setShowTicketModal] = useState(false);

  useEffect(() => {
    if (user) {
      setAttendeeName((prev) => prev || user.name || '');
      setAttendeeEmail((prev) => prev || user.email || '');
      setAttendeePhone((prev) => prev || user.phone || '');
    }
  }, [user]);

  useEffect(() => {
    let active = true;
    api
      .getEventById(id)
      .then((data) => {
        if (!active) return;
        setEvent(data.event);
        const tiers = data.event?.ticketTiers || [];
        const requested = searchParams.get('tier');
        const matched = tiers.find((t) => t.name === requested && t.capacity - t.sold > 0);
        const firstAvailable = matched || tiers.find((t) => t.capacity - t.sold > 0) || tiers[0];
        if (firstAvailable) setSelectedTierName(firstAvailable.name);
      })
      .catch((err) => toast.error(err.message))
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [id, searchParams, toast]);

  if (loading) return <PageLoader label="Loading booking details..." />;

  if (!event) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center">
        <h1 className="font-display text-2xl font-bold text-plum">Event not found</h1>
        <Link to="/explore" className="btn-primary mt-6">
          Explore Events
        </Link>
      </div>
    );
  }

  const activeTier =
    event.ticketTiers?.find((t) => t.name === selectedTierName) || event.ticketTiers?.[0];
  const remainingForTier = activeTier ? Math.max(0, activeTier.capacity - activeTier.sold) : 0;
  const maxSelectable = Math.min(20, Math.max(1, remainingForTier));

  const unitPrice = Number(activeTier?.price || 0);
  const subtotal = unitPrice * quantity;
  const serviceFee = subtotal > 0 ? Number((subtotal * 0.05).toFixed(2)) : 0;
  const totalAmount = Number((subtotal + serviceFee).toFixed(2));

  const handleConfirmBooking = async (e) => {
    e.preventDefault();
    if (!activeTier || remainingForTier < quantity) {
      toast.error('Not enough tickets remaining in this tier.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await api.createBooking({
        eventId: event._id,
        ticketTier: activeTier.name,
        quantity,
        attendeeName,
        attendeeEmail,
        attendeePhone,
        specialRequests,
      });

      setConfirmedBooking(res.booking);
      setQrDataUrl(res.qrDataUrl || '');
      toast.success(res.message);
    } catch (err) {
      toast.error(err.message || 'Booking failed.');
    } finally {
      setSubmitting(false);
    }
  };

  if (confirmedBooking) {
    return (
      <div className="page-enter mx-auto max-w-2xl px-4 py-12 sm:px-6">
        <div className="surface-card p-8 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-700">
            <CheckCircle2 className="h-8 w-8" />
          </div>
          <span className="badge-pill mt-4">Demo Booking Confirmed</span>
          <h1 className="mt-3 font-display text-2xl font-extrabold text-plum sm:text-3xl">
            Reservation Confirmed
          </h1>
          <p className="mt-1.5 text-sm text-plum-500">
            {event.title} · {formatEventDate(event.date)}
          </p>

          <div className="mt-6 grid gap-3 rounded-2xl border border-lavender-200 bg-offwhite p-5 text-left sm:grid-cols-2">
            <div>
              <p className="text-[11px] uppercase tracking-wider text-plum-400">Booking ID</p>
              <p className="mt-0.5 font-mono text-lg font-bold text-plum">
                {confirmedBooking.bookingCode}
              </p>
            </div>
            <div>
              <p className="text-[11px] uppercase tracking-wider text-plum-400">Tickets</p>
              <p className="mt-0.5 text-sm font-semibold text-plum">
                {confirmedBooking.ticketTier} × {confirmedBooking.quantity} (
                {formatCurrency(confirmedBooking.totalAmount)})
              </p>
            </div>
          </div>

          {qrDataUrl && (
            <div className="mt-6 inline-flex flex-col items-center rounded-2xl border border-lavender-300 bg-white p-4">
              <img src={qrDataUrl} alt="Ticket QR Code" className="h-36 w-36" />
              <p className="mt-1.5 font-mono text-xs font-bold text-plum">
                {confirmedBooking.bookingCode}
              </p>
            </div>
          )}

          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={() => setShowTicketModal(true)}
              className="btn-dark"
            >
              <QrCode className="h-4 w-4" />
              Download Pass
            </button>
            <Link to="/dashboard/user" className="btn-secondary">
              Go to My Bookings
            </Link>
          </div>
        </div>

        <TicketModal
          isOpen={showTicketModal}
          onClose={() => setShowTicketModal(false)}
          booking={confirmedBooking}
          initialQrUrl={qrDataUrl}
        />
      </div>
    );
  }

  return (
    <div className="page-enter mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
      <Link to={`/events/${event._id}`} className="btn-ghost mb-5 px-2 text-xs">
        <ArrowLeft className="h-4 w-4" />
        Back to Event
      </Link>

      <div className="mb-7 flex items-start gap-3 rounded-2xl border border-lavender-300 bg-lavender/60 px-4 py-3.5 text-xs text-plum">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-lilac-700" />
        <p>
          <strong>Demo Booking Flow:</strong> No payment is charged. Confirming saves your booking to MongoDB and issues a verifiable QR ticket.
        </p>
      </div>

      <div className="grid gap-8 lg:grid-cols-12">
        {/* Left Form */}
        <form onSubmit={handleConfirmBooking} className="surface-card space-y-6 p-6 sm:p-8 lg:col-span-7">
          <h1 className="font-display text-2xl font-extrabold text-plum">Book Your Tickets</h1>

          <div>
            <label className="mb-2 block text-xs font-semibold uppercase tracking-wider text-plum-500">
              Select Ticket Tier
            </label>
            <div className="grid gap-3 sm:grid-cols-2">
              {event.ticketTiers?.map((tier) => {
                const rem = Math.max(0, tier.capacity - tier.sold);
                const selected = activeTier?.name === tier.name;
                return (
                  <button
                    key={tier.name}
                    type="button"
                    disabled={rem === 0}
                    onClick={() => {
                      setSelectedTierName(tier.name);
                      setQuantity((q) => Math.min(q, Math.max(1, rem)));
                    }}
                    className={`rounded-2xl border p-3.5 text-left transition-all ${
                      selected
                        ? 'border-lilac-600 bg-lavender/60'
                        : 'border-lavender-200 bg-offwhite hover:border-lilac'
                    } ${rem === 0 ? 'cursor-not-allowed opacity-45' : ''}`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-bold text-plum">{tier.name}</span>
                      <span className="font-display font-extrabold text-plum">
                        {formatCurrency(tier.price)}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-plum-500">
                      {rem === 0 ? 'Sold out' : `${rem} available`}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="mb-2 block text-xs font-semibold uppercase tracking-wider text-plum-500">
              Quantity
            </label>
            <div className="inline-flex items-center gap-4 rounded-2xl border border-lavender-300 bg-offwhite px-3.5 py-1.5">
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                aria-label="Decrease quantity"
                className="flex h-8 w-8 items-center justify-center rounded-xl bg-white text-plum shadow-sm hover:bg-lavender"
              >
                <Minus className="h-4 w-4" />
              </button>
              <span className="min-w-[1.5rem] text-center font-display text-base font-bold text-plum">
                {quantity}
              </span>
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.min(maxSelectable, q + 1))}
                aria-label="Increase quantity"
                className="flex h-8 w-8 items-center justify-center rounded-xl bg-white text-plum shadow-sm hover:bg-lavender"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="space-y-4 border-t border-lavender-200 pt-5">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-plum-500">
              Attendee Details
            </h2>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="book-name" className="mb-1 block text-xs font-medium text-plum-700">
                  Full Name *
                </label>
                <input
                  id="book-name"
                  type="text"
                  required
                  value={attendeeName}
                  onChange={(e) => setAttendeeName(e.target.value)}
                  className="input-field"
                />
              </div>
              <div>
                <label htmlFor="book-phone" className="mb-1 block text-xs font-medium text-plum-700">
                  Phone Number *
                </label>
                <input
                  id="book-phone"
                  type="tel"
                  required
                  value={attendeePhone}
                  onChange={(e) => setAttendeePhone(e.target.value)}
                  placeholder="+1 (555) 234-5678"
                  className="input-field"
                />
              </div>
            </div>

            <div>
              <label htmlFor="book-email" className="mb-1 block text-xs font-medium text-plum-700">
                Email Address *
              </label>
              <input
                id="book-email"
                type="email"
                required
                value={attendeeEmail}
                onChange={(e) => setAttendeeEmail(e.target.value)}
                className="input-field"
              />
            </div>

            <div>
              <label htmlFor="book-notes" className="mb-1 block text-xs font-medium text-plum-700">
                Notes (Optional)
              </label>
              <input
                id="book-notes"
                type="text"
                value={specialRequests}
                onChange={(e) => setSpecialRequests(e.target.value)}
                placeholder="Any seating or accessibility notes"
                className="input-field"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting || remainingForTier < quantity}
            className="btn-dark w-full py-3.5 text-sm"
          >
            {submitting
              ? 'Confirming Reservation...'
              : `Confirm Demo Booking · ${formatCurrency(totalAmount)}`}
          </button>
        </form>

        {/* Summary Card */}
        <aside className="lg:col-span-5">
          <div className="surface-card sticky top-24 overflow-hidden">
            <div className="aspect-[16/9] bg-lavender-100">
              <EventImage
                src={event.imageUrl}
                category={event.category}
                alt={event.title}
                className="h-full w-full object-cover"
              />
            </div>

            <div className="space-y-4 p-6">
              <div>
                <span className="badge-pill">{event.category}</span>
                <h2 className="mt-2 font-display text-lg font-bold text-plum">{event.title}</h2>
              </div>

              <div className="space-y-1.5 text-xs text-plum-500">
                <p className="flex items-center gap-2">
                  <Calendar className="h-3.5 w-3.5 text-lilac-700" />
                  {formatEventDate(event.date)} at {event.time}
                </p>
                <p className="flex items-center gap-2">
                  <MapPin className="h-3.5 w-3.5 text-lilac-700" />
                  {event.venue}, {event.city}
                </p>
              </div>

              <div className="space-y-2 border-t border-lavender-200 pt-4 text-sm">
                <div className="flex justify-between text-plum-700">
                  <span>
                    {activeTier?.name} × {quantity}
                  </span>
                  <span>{formatCurrency(subtotal)}</span>
                </div>
                <div className="flex justify-between text-plum-500">
                  <span>Service Fee (5%)</span>
                  <span>{formatCurrency(serviceFee)}</span>
                </div>
                <div className="flex justify-between border-t border-lavender-200 pt-3 font-display text-lg font-extrabold text-plum">
                  <span>Total (Demo)</span>
                  <span>{formatCurrency(totalAmount)}</span>
                </div>
              </div>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
