import { Link } from 'react-router-dom';
import { Calendar, Heart, MapPin } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import EventImage from './EventImage';
import { CATEGORY_COLORS, formatCurrency, formatEventDate } from '../../utils/formatters';

export default function EventCard({ event }) {
  const { isWishlisted, toggleWishlist } = useAuth();
  const wishlisted = isWishlisted(event._id);
  const categoryBadge =
    CATEGORY_COLORS[event.category] || 'bg-lavender text-plum border-lilac/50';

  const handleHeartClick = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    await toggleWishlist(event._id);
  };

  return (
    <article className="group surface-card-hover flex h-full flex-col overflow-hidden">
      {/* Image Header */}
      <Link to={`/events/${event._id}`} className="relative block aspect-[16/10] overflow-hidden bg-lavender-100">
        <EventImage
          src={event.imageUrl}
          category={event.category}
          alt={event.title}
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
        />

        <div className="absolute inset-x-3.5 top-3.5 flex items-start justify-between gap-2">
          <span
            className={`inline-flex items-center rounded-full border px-3 py-1 text-xs font-semibold shadow-sm backdrop-blur-sm ${categoryBadge}`}
          >
            {event.category}
          </span>

          <button
            type="button"
            onClick={handleHeartClick}
            aria-label={wishlisted ? `Remove ${event.title} from saved` : `Save ${event.title}`}
            className={`flex h-9 w-9 items-center justify-center rounded-full border bg-white/90 shadow-sm backdrop-blur-sm transition-all ${
              wishlisted
                ? 'border-blush-400 text-rose-500'
                : 'border-lavender-200 text-plum-500 hover:text-rose-500'
            }`}
          >
            <Heart className={`h-4 w-4 ${wishlisted ? 'fill-current' : ''}`} />
          </button>
        </div>
      </Link>

      {/* Clean Card Content: Name, Date, Location, Price */}
      <div className="flex flex-1 flex-col p-5">
        <Link to={`/events/${event._id}`} className="block">
          <h3 className="line-clamp-2 font-display text-lg font-bold leading-snug text-plum transition-colors group-hover:text-lilac-700">
            {event.title}
          </h3>
        </Link>

        <div className="mt-3 space-y-1.5 text-xs text-plum-500">
          <p className="flex items-center gap-1.5">
            <Calendar className="h-3.5 w-3.5 shrink-0 text-lilac-700" />
            <span>
              {formatEventDate(event.date)} · {event.time}
            </span>
          </p>
          <p className="flex items-center gap-1.5">
            <MapPin className="h-3.5 w-3.5 shrink-0 text-lilac-700" />
            <span className="truncate">
              {event.venue}, {event.city}
            </span>
          </p>
        </div>

        <div className="mt-auto flex items-center justify-between border-t border-lavender-200/80 pt-4">
          <div>
            <span className="text-[11px] font-medium text-plum-400">From</span>
            <p className="font-display text-lg font-extrabold text-plum">
              {formatCurrency(event.price)}
            </p>
          </div>
          <Link to={`/events/${event._id}`} className="btn-primary px-4 py-2 text-xs">
            View Event
          </Link>
        </div>
      </div>
    </article>
  );
}
