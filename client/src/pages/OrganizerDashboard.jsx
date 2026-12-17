import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CalendarPlus,
  CheckCircle2,
  Edit3,
  Eye,
  EyeOff,
  ImagePlus,
  Plus,
  QrCode,
  Search,
  Trash2,
  Users,
} from 'lucide-react';
import { api } from '../services/api';
import { useToast } from '../context/ToastContext';
import EventImage from '../components/common/EventImage';
import EmptyState from '../components/common/EmptyState';
import { PageLoader } from '../components/common/LoadingSkeleton';
import { CATEGORY_IMAGE_MAP } from '../utils/eventImages';
import { formatCurrency, formatEventDate } from '../utils/formatters';

const CATEGORIES = ['Weddings', 'Concerts', 'Birthdays', 'Corporate', 'Festivals', 'Galas', 'Workshops'];
const PRESET_IMAGES = [
  { label: 'Concert', url: CATEGORY_IMAGE_MAP.Concerts.photo },
  { label: 'Wedding', url: CATEGORY_IMAGE_MAP.Weddings.photo },
  { label: 'Birthday', url: CATEGORY_IMAGE_MAP.Birthdays.photo },
  { label: 'Corporate', url: CATEGORY_IMAGE_MAP.Corporate.photo },
  { label: 'Festival', url: CATEGORY_IMAGE_MAP.Festivals.photo },
  { label: 'Gala', url: CATEGORY_IMAGE_MAP.Galas.photo },
];

const EMPTY_FORM = {
  title: '',
  subtitle: '',
  description: '',
  category: 'Concerts',
  date: '',
  time: '7:00 PM',
  duration: '4 hours',
  venue: '',
  address: '',
  city: '',
  tags: '',
  highlights: '',
  imageUrl: CATEGORY_IMAGE_MAP.Concerts.photo,
  status: 'published',
  ticketTiers: [
    { name: 'General Admission', price: 50, capacity: 150, description: 'Standard entry' },
    { name: 'VIP Experience', price: 125, capacity: 40, description: 'Priority lounge & welcome drink' },
  ],
};

export default function OrganizerDashboard() {
  const toast = useToast();
  const [activeTab, setActiveTab] = useState('events');
  const [events, setEvents] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);

  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState('');
  const [savingEvent, setSavingEvent] = useState(false);

  const [bookingEventFilter, setBookingEventFilter] = useState('all');
  const [verifyInput, setVerifyInput] = useState('');
  const [verifyResult, setVerifyResult] = useState(null);
  const [verifying, setVerifying] = useState(false);

  const loadOrganizerData = useCallback(async () => {
    setLoading(true);
    try {
      const [eventsRes, bookingsRes] = await Promise.all([
        api.getOrganizerEvents(),
        api.getOrganizerBookings(),
      ]);
      setEvents(eventsRes.events || []);
      setBookings(bookingsRes.bookings || []);
    } catch (err) {
      toast.error(err.message || 'Unable to load organizer dashboard.');
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    loadOrganizerData();
  }, [loadOrganizerData]);

  const startCreateEvent = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setImageFile(null);
    setImagePreview('');
    setActiveTab('editor');
  };

  const startEditEvent = (evt) => {
    setEditingId(evt._id);
    setForm({
      title: evt.title || '',
      subtitle: evt.subtitle || '',
      description: evt.description || '',
      category: evt.category || 'Concerts',
      date: evt.date ? new Date(evt.date).toISOString().slice(0, 10) : '',
      time: evt.time || '7:00 PM',
      duration: evt.duration || '4 hours',
      venue: evt.venue || '',
      address: evt.address || '',
      city: evt.city || '',
      tags: (evt.tags || []).join(', '),
      highlights: (evt.highlights || []).join(', '),
      imageUrl: evt.imageUrl || CATEGORY_IMAGE_MAP.Concerts.photo,
      status: evt.status || 'published',
      ticketTiers:
        evt.ticketTiers?.length > 0
          ? evt.ticketTiers.map((t) => ({ ...t }))
          : EMPTY_FORM.ticketTiers,
    });
    setImageFile(null);
    setImagePreview(evt.imageUrl || '');
    setActiveTab('editor');
  };

  const handleImageFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImageFile(file);
    setImagePreview(URL.createObjectURL(file));
  };

  const updateTier = (index, field, value) => {
    setForm((prev) => {
      const nextTiers = prev.ticketTiers.map((tier, idx) =>
        idx === index ? { ...tier, [field]: value } : tier
      );
      return { ...prev, ticketTiers: nextTiers };
    });
  };

  const addTier = () => {
    setForm((prev) => ({
      ...prev,
      ticketTiers: [
        ...prev.ticketTiers,
        { name: `Tier ${prev.ticketTiers.length + 1}`, price: 75, capacity: 50, description: '' },
      ],
    }));
  };

  const removeTier = (index) => {
    if (form.ticketTiers.length <= 1) {
      toast.info('At least one ticket tier is required.');
      return;
    }
    setForm((prev) => ({
      ...prev,
      ticketTiers: prev.ticketTiers.filter((_, idx) => idx !== index),
    }));
  };

  const handleSaveEvent = async (e) => {
    e.preventDefault();
    setSavingEvent(true);
    try {
      const fd = new FormData();
      fd.append('title', form.title);
      fd.append('subtitle', form.subtitle);
      fd.append('description', form.description);
      fd.append('category', form.category);
      fd.append('date', form.date);
      fd.append('time', form.time);
      fd.append('duration', form.duration);
      fd.append('venue', form.venue);
      fd.append('address', form.address);
      fd.append('city', form.city);
      fd.append('tags', form.tags);
      fd.append('highlights', form.highlights);
      fd.append('status', form.status);
      fd.append('ticketTiers', JSON.stringify(form.ticketTiers));

      if (imageFile) {
        fd.append('image', imageFile);
      } else {
        fd.append('imageUrl', form.imageUrl);
      }

      if (editingId) {
        const res = await api.updateEvent(editingId, fd);
        toast.success(res.message);
      } else {
        const res = await api.createEvent(fd);
        toast.success(res.message);
      }

      await loadOrganizerData();
      setActiveTab('events');
    } catch (err) {
      toast.error(err.message || 'Could not save event.');
    } finally {
      setSavingEvent(false);
    }
  };

  const handleTogglePublish = async (evt) => {
    const nextStatus = evt.status === 'published' ? 'draft' : 'published';
    try {
      const res = await api.updateEventStatus(evt._id, nextStatus);
      toast.success(res.message);
      await loadOrganizerData();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleDeleteEvent = async (evt) => {
    if (!window.confirm(`Delete "${evt.title}" permanently?`)) return;
    try {
      const res = await api.deleteEvent(evt._id);
      toast.success(res.message);
      await loadOrganizerData();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleCheckIn = async (bookingId) => {
    try {
      const res = await api.checkInBooking(bookingId);
      toast.success(res.message);
      await loadOrganizerData();
      if (verifyResult?.booking?._id === bookingId) {
        setVerifyResult((prev) =>
          prev ? { ...prev, valid: false, booking: res.booking, message: 'Checked in!' } : null
        );
      }
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleVerifySubmit = async (e) => {
    e.preventDefault();
    if (!verifyInput.trim()) return;
    setVerifying(true);
    setVerifyResult(null);
    try {
      const res = await api.verifyBookingCode(verifyInput.trim());
      setVerifyResult(res);
    } catch (err) {
      setVerifyResult({ valid: false, message: err.message || 'Verification failed.' });
    } finally {
      setVerifying(false);
    }
  };

  if (loading) return <PageLoader label="Loading Organizer Dashboard..." />;

  const totalTicketsSold = events.reduce((sum, e) => sum + (e.ticketsSold || 0), 0);
  const totalRevenue = bookings
    .filter((b) => b.status !== 'cancelled')
    .reduce((sum, b) => sum + (b.totalAmount || 0), 0);

  const filteredBookings =
    bookingEventFilter === 'all'
      ? bookings
      : bookings.filter((b) => String(b.event?._id) === bookingEventFilter);

  return (
    <div className="page-enter mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-extrabold text-plum">Organizer Dashboard</h1>
          <p className="mt-1 text-sm text-plum-500">
            Create events, track bookings, and check in guests.
          </p>
        </div>

        <button type="button" onClick={startCreateEvent} className="btn-dark">
          <CalendarPlus className="h-4 w-4" />
          New Event
        </button>
      </div>

      {/* Simple 3-Metric Summary */}
      <div className="mb-8 grid gap-4 sm:grid-cols-3">
        {[
          { label: 'Your Events', value: events.length },
          { label: 'Tickets Sold', value: totalTicketsSold.toLocaleString() },
          { label: 'Demo Revenue', value: formatCurrency(totalRevenue) },
        ].map((stat) => (
          <div key={stat.label} className="surface-card p-5">
            <p className="text-xs font-medium text-plum-400">{stat.label}</p>
            <p className="mt-1 font-display text-2xl font-extrabold text-plum">{stat.value}</p>
          </div>
        ))}
      </div>

      {/* 3 Clean Tabs */}
      <div className="mb-8 flex gap-2 overflow-x-auto pb-1">
        {[
          { id: 'events', label: `My Events (${events.length})` },
          { id: 'editor', label: editingId ? 'Edit Event' : 'Create Event' },
          { id: 'bookings', label: `Attendees & Check-In (${bookings.length})` },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`whitespace-nowrap rounded-full px-4 py-2 text-xs font-semibold transition-all ${
              activeTab === tab.id
                ? 'bg-plum text-offwhite shadow-sm'
                : 'border border-lavender-300 bg-white text-plum-700 hover:bg-lavender-100'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* TAB 1: MY EVENTS */}
      {activeTab === 'events' && (
        <>
          {events.length === 0 ? (
            <EmptyState
              title="No events yet"
              description="Create your first event to start accepting bookings."
              actionLabel="Create Event"
              onAction={startCreateEvent}
            />
          ) : (
            <div className="space-y-4">
              {events.map((evt) => (
                <div
                  key={evt._id}
                  className="surface-card flex flex-col justify-between gap-4 p-4 lg:flex-row lg:items-center"
                >
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
                    <div className="h-20 w-32 shrink-0 overflow-hidden rounded-2xl bg-lavender-100">
                      <EventImage
                        src={evt.imageUrl}
                        category={evt.category}
                        alt={evt.title}
                        className="h-full w-full object-cover"
                      />
                    </div>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="badge-pill">{evt.category}</span>
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold capitalize ${
                            evt.status === 'published'
                              ? 'bg-emerald-100 text-emerald-800'
                              : evt.status === 'cancelled'
                              ? 'bg-rose-100 text-rose-800'
                              : 'bg-amber-100 text-amber-800'
                          }`}
                        >
                          {evt.status}
                        </span>
                      </div>
                      <Link
                        to={`/events/${evt._id}`}
                        className="mt-1 block font-display text-base font-bold text-plum hover:text-lilac-700"
                      >
                        {evt.title}
                      </Link>
                      <p className="text-xs text-plum-500">
                        {formatEventDate(evt.date)} · {evt.city} · {evt.ticketsSold}/{evt.totalCapacity} sold
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => startEditEvent(evt)}
                      className="btn-secondary px-3.5 py-1.5 text-xs"
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => handleTogglePublish(evt)}
                      className="btn-secondary px-3.5 py-1.5 text-xs"
                    >
                      {evt.status === 'published' ? (
                        <>
                          <EyeOff className="h-3.5 w-3.5" /> Unpublish
                        </>
                      ) : (
                        <>
                          <Eye className="h-3.5 w-3.5" /> Publish
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteEvent(evt)}
                      className="btn-secondary px-3.5 py-1.5 text-xs text-rose-700 hover:bg-rose-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      )}

      {/* TAB 2: CREATE / EDIT EVENT */}
      {activeTab === 'editor' && (
        <form onSubmit={handleSaveEvent} className="surface-card space-y-6 p-6 sm:p-8">
          <div className="flex items-center justify-between border-b border-lavender-200 pb-4">
            <h2 className="font-display text-xl font-bold text-plum">
              {editingId ? 'Edit Event' : 'Create Event'}
            </h2>
            <button type="button" onClick={() => setActiveTab('events')} className="btn-ghost text-xs">
              Cancel
            </button>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <label htmlFor="evt-title" className="mb-1 block text-xs font-medium text-plum-700">
                Event Title *
              </label>
              <input
                id="evt-title"
                type="text"
                required
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder="Starlight Rooftop Jazz Night"
                className="input-field"
              />
            </div>

            <div>
              <label htmlFor="evt-subtitle" className="mb-1 block text-xs font-medium text-plum-700">
                Subtitle
              </label>
              <input
                id="evt-subtitle"
                type="text"
                value={form.subtitle}
                onChange={(e) => setForm({ ...form, subtitle: e.target.value })}
                placeholder="Twilight acoustic showcase"
                className="input-field"
              />
            </div>
          </div>

          <div>
            <label htmlFor="evt-desc" className="mb-1 block text-xs font-medium text-plum-700">
              Description *
            </label>
            <textarea
              id="evt-desc"
              rows={4}
              required
              minLength={20}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="Describe your event..."
              className="input-field"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label htmlFor="evt-cat" className="mb-1 block text-xs font-medium text-plum-700">
                Category *
              </label>
              <select
                id="evt-cat"
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                className="input-field"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="evt-date" className="mb-1 block text-xs font-medium text-plum-700">
                Date *
              </label>
              <input
                id="evt-date"
                type="date"
                required
                value={form.date}
                onChange={(e) => setForm({ ...form, date: e.target.value })}
                className="input-field"
              />
            </div>
            <div>
              <label htmlFor="evt-time" className="mb-1 block text-xs font-medium text-plum-700">
                Start Time *
              </label>
              <input
                id="evt-time"
                type="text"
                required
                value={form.time}
                onChange={(e) => setForm({ ...form, time: e.target.value })}
                className="input-field"
              />
            </div>
            <div>
              <label htmlFor="evt-status" className="mb-1 block text-xs font-medium text-plum-700">
                Status
              </label>
              <select
                id="evt-status"
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value })}
                className="input-field"
              >
                <option value="published">Published</option>
                <option value="draft">Draft</option>
                <option value="cancelled">Cancelled</option>
              </select>
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-3">
            <div>
              <label htmlFor="evt-venue" className="mb-1 block text-xs font-medium text-plum-700">
                Venue *
              </label>
              <input
                id="evt-venue"
                type="text"
                required
                value={form.venue}
                onChange={(e) => setForm({ ...form, venue: e.target.value })}
                className="input-field"
              />
            </div>
            <div>
              <label htmlFor="evt-address" className="mb-1 block text-xs font-medium text-plum-700">
                Address
              </label>
              <input
                id="evt-address"
                type="text"
                value={form.address}
                onChange={(e) => setForm({ ...form, address: e.target.value })}
                className="input-field"
              />
            </div>
            <div>
              <label htmlFor="evt-city" className="mb-1 block text-xs font-medium text-plum-700">
                City *
              </label>
              <input
                id="evt-city"
                type="text"
                required
                value={form.city}
                onChange={(e) => setForm({ ...form, city: e.target.value })}
                className="input-field"
              />
            </div>
          </div>

          {/* Image Upload */}
          <div className="rounded-2xl border border-lavender-200 bg-offwhite p-5">
            <h3 className="flex items-center gap-2 font-display text-sm font-bold text-plum">
              <ImagePlus className="h-4 w-4 text-lilac-700" />
              Event Cover Image
            </h3>
            <div className="mt-4 grid gap-4 md:grid-cols-2">
              <div>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleImageFileChange}
                  className="block w-full text-xs text-plum-500 file:mr-3 file:rounded-xl file:border-0 file:bg-plum file:px-4 file:py-2 file:text-xs file:font-semibold file:text-offwhite hover:file:bg-plum-700"
                />

                <p className="mb-1.5 mt-4 text-xs text-plum-500">Or select a curated photo:</p>
                <div className="flex flex-wrap gap-1.5">
                  {PRESET_IMAGES.map((preset) => (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() => {
                        setImageFile(null);
                        setImagePreview(preset.url);
                        setForm({ ...form, imageUrl: preset.url });
                      }}
                      className={`rounded-full border px-3 py-1 text-xs font-medium ${
                        !imageFile && form.imageUrl === preset.url
                          ? 'border-plum bg-plum text-white'
                          : 'border-lavender-300 bg-white text-plum-700'
                      }`}
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="overflow-hidden rounded-2xl border border-lavender-200 bg-white">
                <EventImage
                  src={imagePreview || form.imageUrl}
                  category={form.category}
                  alt="Cover preview"
                  className="h-40 w-full object-cover"
                />
              </div>
            </div>
          </div>

          {/* Ticket Tiers */}
          <div className="rounded-2xl border border-lavender-200 bg-offwhite p-5">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="font-display text-sm font-bold text-plum">Ticket Tiers</h3>
              <button type="button" onClick={addTier} className="btn-secondary px-3 py-1.5 text-xs">
                <Plus className="h-3.5 w-3.5" />
                Add Tier
              </button>
            </div>

            <div className="space-y-3">
              {form.ticketTiers.map((tier, idx) => (
                <div
                  key={idx}
                  className="grid gap-3 rounded-2xl border border-lavender-200 bg-white p-3.5 md:grid-cols-12"
                >
                  <div className="md:col-span-3">
                    <label className="mb-1 block text-[11px] text-plum-400">Name *</label>
                    <input
                      type="text"
                      required
                      value={tier.name}
                      onChange={(e) => updateTier(idx, 'name', e.target.value)}
                      className="input-field py-2 text-xs"
                    />
                  </div>
                  <div className="md:col-span-2">
                    <label className="mb-1 block text-[11px] text-plum-400">Price ($) *</label>
                    <input
                      type="number"
                      min="0"
                      required
                      value={tier.price}
                      onChange={(e) => updateTier(idx, 'price', Number(e.target.value))}
                      className="input-field py-2 text-xs"
                    />
                  </div>
                  <div className="md:col-span-2">
                    <label className="mb-1 block text-[11px] text-plum-400">Capacity *</label>
                    <input
                      type="number"
                      min="1"
                      required
                      value={tier.capacity}
                      onChange={(e) => updateTier(idx, 'capacity', Number(e.target.value))}
                      className="input-field py-2 text-xs"
                    />
                  </div>
                  <div className="md:col-span-4">
                    <label className="mb-1 block text-[11px] text-plum-400">Notes</label>
                    <input
                      type="text"
                      value={tier.description}
                      onChange={(e) => updateTier(idx, 'description', e.target.value)}
                      className="input-field py-2 text-xs"
                    />
                  </div>
                  <div className="flex items-end md:col-span-1">
                    <button
                      type="button"
                      onClick={() => removeTier(idx)}
                      aria-label="Remove ticket tier"
                      className="rounded-xl p-2 text-plum-400 hover:bg-rose-50 hover:text-rose-600"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <button type="submit" disabled={savingEvent} className="btn-dark px-8 py-3">
            {savingEvent ? 'Saving...' : editingId ? 'Save Changes' : 'Publish Event'}
          </button>
        </form>
      )}

      {/* TAB 3: ATTENDEES & QR CHECK-IN */}
      {activeTab === 'bookings' && (
        <div className="space-y-6">
          {/* Compact QR / Code Verifier */}
          <div className="surface-card p-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-lavender text-plum">
                  <QrCode className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="font-display text-base font-bold text-plum">Quick Ticket Check-In</h2>
                  <p className="text-xs text-plum-500">Enter booking code (e.g. EVT-2026-...) or QR token.</p>
                </div>
              </div>

              <form onSubmit={handleVerifySubmit} className="flex w-full max-w-md gap-2">
                <div className="relative flex-1">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-plum-400" />
                  <input
                    type="text"
                    required
                    value={verifyInput}
                    onChange={(e) => setVerifyInput(e.target.value)}
                    placeholder="Booking code or QR token..."
                    className="input-field pl-9 font-mono text-xs"
                  />
                </div>
                <button type="submit" disabled={verifying} className="btn-dark px-4 py-2 text-xs">
                  {verifying ? 'Checking...' : 'Verify'}
                </button>
              </form>
            </div>

            {verifyResult && (
              <div
                className={`mt-4 rounded-2xl border p-4 text-sm ${
                  verifyResult.valid
                    ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                    : 'border-amber-200 bg-amber-50 text-amber-900'
                }`}
              >
                <p className="font-bold">{verifyResult.message}</p>
                {verifyResult.booking && (
                  <div className="mt-2 flex flex-wrap items-center justify-between gap-3 text-xs">
                    <span>
                      {verifyResult.booking.attendeeName} · {verifyResult.booking.event?.title} (
                      {verifyResult.booking.ticketTier} × {verifyResult.booking.quantity})
                    </span>
                    {verifyResult.booking.status === 'confirmed' && verifyResult.signatureValid && (
                      <button
                        type="button"
                        onClick={() => handleCheckIn(verifyResult.booking._id)}
                        className="btn-dark px-3.5 py-1.5 text-xs"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Check In Now
                      </button>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Attendee Table */}
          <div className="surface-card p-6">
            <div className="mb-5 flex flex-wrap items-center justify-between gap-4">
              <h2 className="font-display text-lg font-bold text-plum">Attendee List</h2>
              <select
                value={bookingEventFilter}
                onChange={(e) => setBookingEventFilter(e.target.value)}
                aria-label="Filter bookings by event"
                className="input-field max-w-xs"
              >
                <option value="all">All Events</option>
                {events.map((e) => (
                  <option key={e._id} value={e._id}>
                    {e.title}
                  </option>
                ))}
              </select>
            </div>

            {filteredBookings.length === 0 ? (
              <EmptyState
                icon={Users}
                title="No bookings yet"
                description="Guest reservations will appear here once tickets are booked."
              />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-lavender-200 text-xs uppercase text-plum-400">
                    <tr>
                      <th className="py-3 pr-4">Code</th>
                      <th className="py-3 pr-4">Attendee</th>
                      <th className="py-3 pr-4">Event</th>
                      <th className="py-3 pr-4">Tickets</th>
                      <th className="py-3 pr-4">Total</th>
                      <th className="py-3 pr-4">Status</th>
                      <th className="py-3 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-lavender-100">
                    {filteredBookings.map((b) => (
                      <tr key={b._id} className="text-plum-700">
                        <td className="py-3.5 pr-4 font-mono text-xs font-semibold text-plum">
                          {b.bookingCode}
                        </td>
                        <td className="py-3.5 pr-4">
                          <p className="font-semibold text-plum">{b.attendeeName}</p>
                          <p className="text-xs text-plum-400">{b.attendeeEmail}</p>
                        </td>
                        <td className="py-3.5 pr-4 text-xs">{b.event?.title}</td>
                        <td className="py-3.5 pr-4 text-xs">
                          {b.ticketTier} × {b.quantity}
                        </td>
                        <td className="py-3.5 pr-4 font-semibold text-plum">
                          {formatCurrency(b.totalAmount)}
                        </td>
                        <td className="py-3.5 pr-4">
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold capitalize ${
                              b.status === 'checked_in'
                                ? 'bg-emerald-100 text-emerald-800'
                                : b.status === 'cancelled'
                                ? 'bg-rose-100 text-rose-800'
                                : 'bg-lavender text-plum'
                            }`}
                          >
                            {b.status.replace('_', ' ')}
                          </span>
                        </td>
                        <td className="py-3.5 text-right">
                          {b.status === 'confirmed' && (
                            <button
                              type="button"
                              onClick={() => handleCheckIn(b._id)}
                              className="btn-primary px-3 py-1.5 text-xs"
                            >
                              Check In
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
