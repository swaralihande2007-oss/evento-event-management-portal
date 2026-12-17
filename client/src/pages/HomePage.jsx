import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Search } from 'lucide-react';
import { api } from '../services/api';
import EventCard from '../components/common/EventCard';
import EventImage from '../components/common/EventImage';
import ScrollReveal from '../components/common/ScrollReveal';
import { EventCardSkeleton } from '../components/common/LoadingSkeleton';
import { CATEGORY_IMAGE_MAP } from '../utils/eventImages';

export default function HomePage() {
  const [featuredEvents, setFeaturedEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    let active = true;
    async function loadFeatured() {
      try {
        const res = await api.getFeaturedEvents();
        let list = res.events || [];
        if (list.length === 0) {
          const fallbackRes = await api.getEvents({ limit: 6 });
          list = fallbackRes.events || [];
        }
        if (active) setFeaturedEvents(list.slice(0, 6));
      } catch (err) {
        console.error('Failed to load featured events:', err);
      } finally {
        if (active) setLoading(false);
      }
    }
    loadFeatured();
    return () => {
      active = false;
    };
  }, []);

  const handleSearch = (e) => {
    e.preventDefault();
    const q = searchQuery.trim();
    navigate(q ? `/explore?q=${encodeURIComponent(q)}` : '/explore');
  };

  return (
    <div className="page-enter">
      {/* Minimal Light Hero Section */}
      <section className="mx-auto max-w-6xl px-4 pb-16 pt-10 sm:px-6 sm:pt-16 lg:px-8">
        <div className="grid items-center gap-10 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-6">
            <span className="badge-pill">Discover · Plan · Celebrate</span>

            <h1 className="font-display text-4xl font-extrabold leading-[1.1] text-plum sm:text-5xl">
              Moments worth celebrating, beautifully curated.
            </h1>

            <p className="max-w-lg text-base text-plum-500">
              Discover weddings, concerts, birthdays, corporate gatherings, and festivals near you.
            </p>

            {/* Clean Event Search Bar */}
            <form
              onSubmit={handleSearch}
              className="flex items-center gap-2 rounded-2xl border border-lavender-300 bg-white p-2 shadow-soft"
            >
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-plum-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search events, venues, or cities..."
                  aria-label="Search events"
                  className="w-full rounded-xl bg-transparent py-2.5 pl-10 pr-3 text-sm text-plum placeholder-plum-400 focus:outline-none"
                />
              </div>
              <button type="submit" className="btn-dark whitespace-nowrap px-5 py-2.5 text-sm">
                Search
              </button>
            </form>
          </div>

          {/* Attractive Event Photograph */}
          <div className="lg:col-span-6">
            <div className="overflow-hidden rounded-[2rem] border border-lavender-300/60 bg-white p-2.5 shadow-soft">
              <div className="aspect-[4/3] overflow-hidden rounded-[1.5rem] bg-lavender-100">
                <EventImage
                  src={CATEGORY_IMAGE_MAP.Hero.photo}
                  category="Hero"
                  alt="Guests celebrating at an illuminated Evénto gathering"
                  loading="eager"
                  className="h-full w-full object-cover"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Featured Events */}
      <section className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
        <ScrollReveal>
          <div className="mb-8 flex items-end justify-between gap-4">
            <div>
              <h2 className="font-display text-2xl font-extrabold text-plum sm:text-3xl">
                Featured Events
              </h2>
              <p className="mt-1 text-sm text-plum-500">
                Handpicked celebrations ready to reserve.
              </p>
            </div>
            <Link
              to="/explore"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-plum transition-colors hover:text-lilac-700"
            >
              View all events
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </ScrollReveal>

        {loading ? (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((i) => (
              <EventCardSkeleton key={i} />
            ))}
          </div>
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {featuredEvents.map((event, idx) => (
              <ScrollReveal key={event._id} delay={idx * 60}>
                <EventCard event={event} />
              </ScrollReveal>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
