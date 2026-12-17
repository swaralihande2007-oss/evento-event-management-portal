import { useCallback, useEffect, useState } from 'react';
import { ShieldCheck, Star } from 'lucide-react';
import { api } from '../services/api';
import { useToast } from '../context/ToastContext';
import { PageLoader } from '../components/common/LoadingSkeleton';
import { formatCurrency, formatEventDate } from '../utils/formatters';

export default function AdminDashboard() {
  const toast = useToast();
  const [activeTab, setActiveTab] = useState('users');
  const [stats, setStats] = useState(null);
  const [users, setUsers] = useState([]);
  const [events, setEvents] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadAdminData = useCallback(async () => {
    setLoading(true);
    try {
      const [statsRes, usersRes, eventsRes, bookingsRes, messagesRes] = await Promise.all([
        api.getAdminStats(),
        api.getAdminUsers(),
        api.getAdminEvents(),
        api.getAdminBookings(),
        api.getAdminMessages(),
      ]);
      setStats(statsRes.stats);
      setUsers(usersRes.users || []);
      setEvents(eventsRes.events || []);
      setBookings(bookingsRes.bookings || []);
      setMessages(messagesRes.messages || []);
    } catch (err) {
      toast.error(err.message || 'Failed to load admin portal.');
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    loadAdminData();
  }, [loadAdminData]);

  const handleRoleChange = async (userId, role) => {
    try {
      const res = await api.updateUserRole(userId, role);
      toast.success(res.message);
      await loadAdminData();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleToggleUserStatus = async (user) => {
    try {
      const res = await api.updateUserStatus(user._id, !user.isActive);
      toast.success(res.message);
      await loadAdminData();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleToggleFeature = async (evt) => {
    try {
      const res = await api.toggleFeatureEvent(evt._id, !evt.isFeatured);
      toast.success(res.message);
      await loadAdminData();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleEventStatusChange = async (eventId, status) => {
    try {
      const res = await api.adminUpdateEventStatus(eventId, status);
      toast.success(res.message);
      await loadAdminData();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleMessageStatus = async (msgId, status) => {
    try {
      const res = await api.updateMessageStatus(msgId, status);
      toast.success(res.message);
      await loadAdminData();
    } catch (err) {
      toast.error(err.message);
    }
  };

  if (loading) return <PageLoader label="Loading Admin Portal..." />;

  return (
    <div className="page-enter mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-8">
        <span className="badge-pill mb-2">
          <ShieldCheck className="h-3.5 w-3.5 text-lilac-700" />
          Admin Portal
        </span>
        <h1 className="font-display text-3xl font-extrabold text-plum">Platform Management</h1>
        <p className="mt-1 text-sm text-plum-500">
          Manage users, organizers, featured events, bookings, and inquiries.
        </p>
      </div>

      {/* Compact Stats */}
      <div className="mb-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: 'Users / Organizers', value: `${stats?.totalUsers || 0} / ${stats?.totalOrganizers || 0}` },
          { label: 'Published Events', value: `${stats?.publishedEvents || 0} / ${stats?.totalEvents || 0}` },
          { label: 'Total Bookings', value: stats?.totalBookings || 0 },
          { label: 'Demo Revenue', value: formatCurrency(stats?.demoRevenue || 0) },
        ].map((card) => (
          <div key={card.label} className="surface-card p-5">
            <p className="text-xs font-medium text-plum-400">{card.label}</p>
            <p className="mt-1 font-display text-2xl font-extrabold text-plum">{card.value}</p>
          </div>
        ))}
      </div>

      {/* Tabs */}
      <div className="mb-6 flex gap-2 overflow-x-auto pb-1">
        {[
          { id: 'users', label: `Users (${users.length})` },
          { id: 'events', label: `Events (${events.length})` },
          { id: 'bookings', label: `Bookings (${bookings.length})` },
          { id: 'messages', label: `Messages (${messages.length})` },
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

      {/* USERS */}
      {activeTab === 'users' && (
        <div className="surface-card overflow-x-auto p-6">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-lavender-200 text-xs uppercase text-plum-400">
              <tr>
                <th className="py-3 pr-4">Name</th>
                <th className="py-3 pr-4">Email</th>
                <th className="py-3 pr-4">Role</th>
                <th className="py-3 pr-4">Status</th>
                <th className="py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-lavender-100">
              {users.map((u) => (
                <tr key={u._id} className="text-plum-700">
                  <td className="py-3.5 pr-4">
                    <p className="font-semibold text-plum">{u.name}</p>
                    {u.organizationName && (
                      <p className="text-xs text-plum-400">{u.organizationName}</p>
                    )}
                  </td>
                  <td className="py-3.5 pr-4 text-xs">{u.email}</td>
                  <td className="py-3.5 pr-4">
                    <select
                      value={u.role}
                      aria-label={`Change role for ${u.name}`}
                      onChange={(e) => handleRoleChange(u._id, e.target.value)}
                      className="rounded-xl border border-lavender-300 bg-offwhite px-2.5 py-1 text-xs text-plum"
                    >
                      <option value="user">user</option>
                      <option value="organizer">organizer</option>
                      <option value="admin">admin</option>
                    </select>
                  </td>
                  <td className="py-3.5 pr-4">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                        u.isActive ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'
                      }`}
                    >
                      {u.isActive ? 'Active' : 'Suspended'}
                    </span>
                  </td>
                  <td className="py-3.5 text-right">
                    <button
                      type="button"
                      onClick={() => handleToggleUserStatus(u)}
                      className="btn-secondary px-3 py-1.5 text-xs"
                    >
                      {u.isActive ? 'Suspend' : 'Reactivate'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* EVENTS */}
      {activeTab === 'events' && (
        <div className="surface-card overflow-x-auto p-6">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-lavender-200 text-xs uppercase text-plum-400">
              <tr>
                <th className="py-3 pr-4">Event</th>
                <th className="py-3 pr-4">Organizer</th>
                <th className="py-3 pr-4">Date</th>
                <th className="py-3 pr-4">Sold</th>
                <th className="py-3 pr-4">Featured</th>
                <th className="py-3 text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-lavender-100">
              {events.map((evt) => (
                <tr key={evt._id} className="text-plum-700">
                  <td className="py-3.5 pr-4">
                    <p className="font-semibold text-plum">{evt.title}</p>
                    <p className="text-xs text-plum-400">
                      {evt.category} · {evt.city}
                    </p>
                  </td>
                  <td className="py-3.5 pr-4 text-xs">
                    {evt.organizer?.organizationName || evt.organizer?.name}
                  </td>
                  <td className="py-3.5 pr-4 text-xs">{formatEventDate(evt.date)}</td>
                  <td className="py-3.5 pr-4 text-xs">
                    {evt.ticketsSold} / {evt.totalCapacity}
                  </td>
                  <td className="py-3.5 pr-4">
                    <button
                      type="button"
                      onClick={() => handleToggleFeature(evt)}
                      className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold ${
                        evt.isFeatured
                          ? 'bg-blush-200 text-plum'
                          : 'bg-lavender-100 text-plum-500 hover:text-plum'
                      }`}
                    >
                      <Star className={`h-3.5 w-3.5 ${evt.isFeatured ? 'fill-amber-400 text-amber-400' : ''}`} />
                      {evt.isFeatured ? 'Featured' : 'Standard'}
                    </button>
                  </td>
                  <td className="py-3.5 text-right">
                    <select
                      value={evt.status}
                      aria-label={`Change status for ${evt.title}`}
                      onChange={(e) => handleEventStatusChange(evt._id, e.target.value)}
                      className="rounded-xl border border-lavender-300 bg-offwhite px-2.5 py-1 text-xs text-plum"
                    >
                      <option value="published">published</option>
                      <option value="draft">draft</option>
                      <option value="cancelled">cancelled</option>
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* BOOKINGS */}
      {activeTab === 'bookings' && (
        <div className="surface-card overflow-x-auto p-6">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-lavender-200 text-xs uppercase text-plum-400">
              <tr>
                <th className="py-3 pr-4">Code</th>
                <th className="py-3 pr-4">Guest</th>
                <th className="py-3 pr-4">Event</th>
                <th className="py-3 pr-4">Tickets</th>
                <th className="py-3 pr-4">Amount</th>
                <th className="py-3 text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-lavender-100">
              {bookings.map((b) => (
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
                  <td className="py-3.5 text-right text-xs capitalize">
                    {b.status.replace('_', ' ')}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* MESSAGES */}
      {activeTab === 'messages' && (
        <div className="space-y-4">
          {messages.length === 0 ? (
            <div className="surface-card p-8 text-center text-sm text-plum-500">
              No contact inquiries yet.
            </div>
          ) : (
            messages.map((m) => (
              <div
                key={m._id}
                className="surface-card flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="font-display text-base font-bold text-plum">{m.subject}</h3>
                    <span className="badge-pill capitalize">{m.status.replace('_', ' ')}</span>
                  </div>
                  <p className="mt-1 text-xs text-plum-400">
                    {m.name} ({m.email}) · {formatEventDate(m.createdAt)}
                  </p>
                  <p className="mt-2 text-sm text-plum-700">{m.message}</p>
                </div>

                <select
                  value={m.status}
                  aria-label="Update inquiry status"
                  onChange={(e) => handleMessageStatus(m._id, e.target.value)}
                  className="input-field max-w-[160px] text-xs"
                >
                  <option value="new">New</option>
                  <option value="in_review">In Review</option>
                  <option value="resolved">Resolved</option>
                </select>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
