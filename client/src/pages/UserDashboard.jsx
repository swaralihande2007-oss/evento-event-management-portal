import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Calendar, Heart, KeyRound, MapPin, QrCode, Ticket, UserCog, XCircle } from 'lucide-react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import EventCard from '../components/common/EventCard';
import EventImage from '../components/common/EventImage';
import TicketModal from '../components/common/TicketModal';
import EmptyState from '../components/common/EmptyState';
import { PageLoader } from '../components/common/LoadingSkeleton';
import { formatCurrency, formatEventDate } from '../utils/formatters';

export default function UserDashboard() {
  const { user, updateLocalUser } = useAuth();
  const toast = useToast();

  const [activeTab, setActiveTab] = useState('upcoming');
  const [bookings, setBookings] = useState([]);
  const [wishlistEvents, setWishlistEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [ticketBooking, setTicketBooking] = useState(null);
  const [cancellingId, setCancellingId] = useState(null);

  const [name, setName] = useState(user?.name || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [city, setCity] = useState(user?.city || '');
  const [bio, setBio] = useState(user?.bio || '');
  const [savingProfile, setSavingProfile] = useState(false);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [savingPassword, setSavingPassword] = useState(false);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    try {
      const [bookingsRes, wishlistRes] = await Promise.all([
        api.getMyBookings(),
        api.getWishlist(),
      ]);
      setBookings(bookingsRes.bookings || []);
      setWishlistEvents(wishlistRes.events || []);
    } catch (err) {
      toast.error(err.message || 'Failed to load bookings.');
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const handleCancelBooking = async (bookingId) => {
    if (!window.confirm('Cancel this booking and restore ticket availability?')) return;
    setCancellingId(bookingId);
    try {
      const res = await api.cancelBooking(bookingId);
      toast.success(res.message);
      await loadDashboard();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setCancellingId(null);
    }
  };

  const handleProfileSave = async (e) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const res = await api.updateProfile({ name, phone, city, bio });
      updateLocalUser(res.user);
      toast.success(res.message);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSavingProfile(false);
    }
  };

  const handlePasswordSave = async (e) => {
    e.preventDefault();
    setSavingPassword(true);
    try {
      const res = await api.changePassword({ currentPassword, newPassword });
      toast.success(res.message);
      setCurrentPassword('');
      setNewPassword('');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSavingPassword(false);
    }
  };

  if (loading) return <PageLoader label="Loading your bookings..." />;

  const now = new Date();
  const upcomingBookings = bookings.filter(
    (b) => b.status !== 'cancelled' && (!b.event?.date || new Date(b.event.date) >= now)
  );
  const pastOrCancelled = bookings.filter(
    (b) => b.status === 'cancelled' || (b.event?.date && new Date(b.event.date) < now)
  );

  const tabs = [
    { id: 'upcoming', label: `Upcoming (${upcomingBookings.length})`, icon: Ticket },
    { id: 'past', label: `Past (${pastOrCancelled.length})`, icon: Calendar },
    { id: 'wishlist', label: `Saved (${wishlistEvents.length})`, icon: Heart },
    { id: 'profile', label: 'Profile', icon: UserCog },
  ];

  const displayedBookings = activeTab === 'upcoming' ? upcomingBookings : pastOrCancelled;

  return (
    <div className="page-enter mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-extrabold text-plum">My Bookings</h1>
          <p className="mt-1 text-sm text-plum-500">
            Signed in as <strong className="text-plum">{user?.name}</strong>
          </p>
        </div>
        <Link to="/explore" className="btn-primary text-xs">
          Explore Events
        </Link>
      </div>

      {/* Tabs */}
      <div className="mb-8 flex gap-2 overflow-x-auto pb-1">
        {tabs.map((t) => {
          const Icon = t.icon;
          const active = activeTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveTab(t.id)}
              className={`inline-flex items-center gap-2 whitespace-nowrap rounded-full px-4 py-2 text-xs font-semibold transition-all ${
                active
                  ? 'bg-plum text-offwhite shadow-sm'
                  : 'border border-lavender-300 bg-white text-plum-700 hover:bg-lavender-100'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {t.label}
            </button>
          );
        })}
      </div>

      {(activeTab === 'upcoming' || activeTab === 'past') && (
        <>
          {displayedBookings.length === 0 ? (
            <EmptyState
              title={activeTab === 'upcoming' ? 'No upcoming bookings' : 'No past or cancelled bookings'}
              description="Discover curated events and book your next experience."
              actionLabel="Browse Events"
              actionTo="/explore"
            />
          ) : (
            <div className="grid gap-5 lg:grid-cols-2">
              {displayedBookings.map((booking) => {
                const evt = booking.event || {};
                const statusBadge =
                  booking.status === 'checked_in'
                    ? 'bg-emerald-100 text-emerald-800'
                    : booking.status === 'cancelled'
                    ? 'bg-rose-100 text-rose-800'
                    : 'bg-lavender text-plum';

                return (
                  <div
                    key={booking._id}
                    className="surface-card flex flex-col justify-between overflow-hidden p-4 sm:flex-row sm:gap-4"
                  >
                    <div className="h-36 w-full shrink-0 overflow-hidden rounded-2xl bg-lavender-100 sm:h-auto sm:w-36">
                      <EventImage
                        src={evt.imageUrl}
                        category={evt.category}
                        alt={evt.title || 'Event'}
                        className="h-full w-full object-cover"
                      />
                    </div>

                    <div className="mt-3 flex flex-1 flex-col justify-between sm:mt-0">
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono text-xs font-bold text-plum-500">
                            {booking.bookingCode}
                          </span>
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold capitalize ${statusBadge}`}
                          >
                            {booking.status.replace('_', ' ')}
                          </span>
                        </div>

                        <Link
                          to={evt._id ? `/events/${evt._id}` : '/explore'}
                          className="mt-1 block font-display text-base font-bold text-plum hover:text-lilac-700"
                        >
                          {evt.title || 'Event Unavailable'}
                        </Link>

                        <div className="mt-2 space-y-1 text-xs text-plum-500">
                          <p className="flex items-center gap-1.5">
                            <Calendar className="h-3.5 w-3.5 text-lilac-700" />
                            {formatEventDate(evt.date)} · {evt.time}
                          </p>
                          <p className="flex items-center gap-1.5">
                            <MapPin className="h-3.5 w-3.5 text-lilac-700" />
                            {evt.venue}, {evt.city}
                          </p>
                          <p className="font-medium text-plum">
                            {booking.ticketTier} × {booking.quantity} · {formatCurrency(booking.totalAmount)}
                          </p>
                        </div>
                      </div>

                      <div className="mt-4 flex flex-wrap gap-2 border-t border-lavender-200 pt-3">
                        <button
                          type="button"
                          onClick={() => setTicketBooking(booking)}
                          className="btn-dark px-3.5 py-1.5 text-xs"
                        >
                          <QrCode className="h-3.5 w-3.5" />
                          View QR Ticket
                        </button>

                        {booking.status === 'confirmed' && (
                          <button
                            type="button"
                            disabled={cancellingId === booking._id}
                            onClick={() => handleCancelBooking(booking._id)}
                            className="btn-secondary px-3.5 py-1.5 text-xs text-rose-700 hover:bg-rose-50"
                          >
                            <XCircle className="h-3.5 w-3.5" />
                            {cancellingId === booking._id ? 'Cancelling...' : 'Cancel'}
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}

      {activeTab === 'wishlist' && (
        <>
          {wishlistEvents.length === 0 ? (
            <EmptyState
              icon={Heart}
              title="No saved events yet"
              description="Tap the heart icon on any event card to keep it handy here."
              actionLabel="Explore Events"
              actionTo="/explore"
            />
          ) : (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {wishlistEvents.map((event) => (
                <EventCard key={event._id} event={event} />
              ))}
            </div>
          )}
        </>
      )}

      {activeTab === 'profile' && (
        <div className="grid gap-6 lg:grid-cols-2">
          <form onSubmit={handleProfileSave} className="surface-card space-y-4 p-6">
            <h2 className="font-display text-lg font-bold text-plum">Profile Information</h2>
            <div>
              <label htmlFor="prof-name" className="mb-1 block text-xs font-medium text-plum-700">
                Full Name *
              </label>
              <input
                id="prof-name"
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="input-field"
              />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="prof-phone" className="mb-1 block text-xs font-medium text-plum-700">
                  Phone
                </label>
                <input
                  id="prof-phone"
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="input-field"
                />
              </div>
              <div>
                <label htmlFor="prof-city" className="mb-1 block text-xs font-medium text-plum-700">
                  City
                </label>
                <input
                  id="prof-city"
                  type="text"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="input-field"
                />
              </div>
            </div>
            <div>
              <label htmlFor="prof-bio" className="mb-1 block text-xs font-medium text-plum-700">
                Bio
              </label>
              <textarea
                id="prof-bio"
                rows={3}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                className="input-field"
              />
            </div>
            <button type="submit" disabled={savingProfile} className="btn-dark">
              {savingProfile ? 'Saving...' : 'Save Changes'}
            </button>
          </form>

          <form onSubmit={handlePasswordSave} className="surface-card space-y-4 p-6">
            <div className="flex items-center gap-2">
              <KeyRound className="h-4 w-4 text-lilac-700" />
              <h2 className="font-display text-lg font-bold text-plum">Update Password</h2>
            </div>
            <div>
              <label htmlFor="curr-pass" className="mb-1 block text-xs font-medium text-plum-700">
                Current Password
              </label>
              <input
                id="curr-pass"
                type="password"
                required
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                className="input-field"
              />
            </div>
            <div>
              <label htmlFor="new-pass" className="mb-1 block text-xs font-medium text-plum-700">
                New Password
              </label>
              <input
                id="new-pass"
                type="password"
                required
                minLength={6}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="input-field"
              />
            </div>
            <button type="submit" disabled={savingPassword} className="btn-secondary">
              {savingPassword ? 'Updating...' : 'Change Password'}
            </button>
          </form>
        </div>
      )}

      <TicketModal
        isOpen={Boolean(ticketBooking)}
        onClose={() => setTicketBooking(null)}
        booking={ticketBooking}
      />
    </div>
  );
}
