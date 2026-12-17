import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search } from 'lucide-react';
import { api } from '../services/api';
import EventCard from '../components/common/EventCard';
import EmptyState from '../components/common/EmptyState';
import { EventCardSkeleton } from '../components/common/LoadingSkeleton';

const CATEGORIES = ['All', 'Weddings', 'Concerts', 'Birthdays', 'Corporate', 'Festivals', 'Galas', 'Workshops'];

export default function ExploreEventsPage() {
  const [searchParams, setSearchParams] = useSearchParams();

  const [q, setQ] = useState(searchParams.get('q') || '');
  const [category, setCategory] = useState(searchParams.get('category') || 'All');
  const [city, setCity] = useState(searchParams.get('city') || 'All');
  const [sort, setSort] = useState(searchParams.get('sort') || 'date-asc');
  const [page, setPage] = useState(Number(searchParams.get('page') || 1));

  const [events, setEvents] = useState([]);
  const [cities, setCities] = useState([]);
  const [pagination, setPagination] = useState({ total: 0, page: 1, totalPages: 1 });
  const [loading, setLoading] = useState(true);

  const fetchEvents = useCallback(async () => {
    setLoading(true);
    try {
      const data = await api.getEvents({
        q,
        category,
        city,
        sort,
        page,
        limit: 9,
      });
      setEvents(data.events || []);
      setCities(data.cities || []);
      setPagination(data.pagination || { total: 0, page: 1, totalPages: 1 });
    } catch (err) {
      console.error('Failed to fetch events:', err);
    } finally {
      setLoading(false);
    }
  }, [q, category, city, sort, page]);

  useEffect(() => {
    fetchEvents();
  }, [fetchEvents]);

  useEffect(() => {
    const next = new URLSearchParams();
    if (q) next.set('q', q);
    if (category !== 'All') next.set('category', category);
    if (city !== 'All') next.set('city', city);
    if (sort !== 'date-asc') next.set('sort', sort);
    if (page > 1) next.set('page', String(page));
    setSearchParams(next, { replace: true });
  }, [q, category, city, sort, page, setSearchParams]);

  const resetFilters = () => {
    setQ('');
    setCategory('All');
    setCity('All');
    setSort('date-asc');
    setPage(1);
  };

  return (
    <div className="page-enter mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-8">
        <h1 className="font-display text-3xl font-extrabold text-plum sm:text-4xl">
          Explore Events
        </h1>
        <p className="mt-1.5 text-sm text-plum-500">
          Browse curated gatherings across weddings, concerts, birthdays, corporate events, and festivals.
        </p>
      </div>

      {/* Simple Search & Filter Bar */}
      <div className="surface-card mb-6 p-4">
        <div className="grid gap-3 md:grid-cols-12">
          <div className="relative md:col-span-6">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-plum-400" />
            <input
              type="text"
              value={q}
              onChange={(e) => {
                setQ(e.target.value);
                setPage(1);
              }}
              placeholder="Search by event name, venue, or city..."
              aria-label="Search events"
              className="input-field pl-10"
            />
          </div>

          <div className="md:col-span-3">
            <select
              value={city}
              onChange={(e) => {
                setCity(e.target.value);
                setPage(1);
              }}
              aria-label="Filter by city"
              className="input-field"
            >
              <option value="All">All Cities</option>
              {cities.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-3">
            <select
              value={sort}
              onChange={(e) => {
                setSort(e.target.value);
                setPage(1);
              }}
              aria-label="Sort events"
              className="input-field"
            >
              <option value="date-asc">Soonest First</option>
              <option value="price-asc">Price: Low to High</option>
              <option value="price-desc">Price: High to Low</option>
              <option value="popular">Most Popular</option>
            </select>
          </div>
        </div>
      </div>

      {/* Category Filter Pills */}
      <div className="mb-8 flex gap-2 overflow-x-auto pb-1">
        {CATEGORIES.map((cat) => {
          const active = category === cat;
          return (
            <button
              key={cat}
              type="button"
              onClick={() => {
                setCategory(cat);
                setPage(1);
              }}
              className={`whitespace-nowrap rounded-full px-4 py-2 text-xs font-semibold transition-all ${
                active
                  ? 'bg-plum text-offwhite shadow-sm'
                  : 'border border-lavender-300 bg-white text-plum-700 hover:bg-lavender-100'
              }`}
            >
              {cat}
            </button>
          );
        })}
      </div>

      {/* Events Grid */}
      {loading ? (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <EventCardSkeleton key={i} />
          ))}
        </div>
      ) : events.length === 0 ? (
        <EmptyState
          title="No matching events found"
          description="Try clearing your search or selecting another category."
          actionLabel="Reset Filters"
          onAction={resetFilters}
        />
      ) : (
        <>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {events.map((event) => (
              <EventCard key={event._id} event={event} />
            ))}
          </div>

          {pagination.totalPages > 1 && (
            <div className="mt-10 flex items-center justify-center gap-3">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="btn-secondary px-4 py-2 text-xs"
              >
                Previous
              </button>
              <span className="text-sm text-plum-500">
                Page {pagination.page} of {pagination.totalPages}
              </span>
              <button
                type="button"
                disabled={page >= pagination.totalPages}
                onClick={() => setPage((p) => Math.min(pagination.totalPages, p + 1))}
                className="btn-secondary px-4 py-2 text-xs"
              >
                Next
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
