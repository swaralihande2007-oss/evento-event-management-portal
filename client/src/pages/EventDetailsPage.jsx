import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Calendar,
  Check,
  Clock,
  Heart,
  MapPin,
  Star,
  Trash2,
} from 'lucide-react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import EventImage from '../components/common/EventImage';
import InteractiveMap from '../components/common/InteractiveMap';
import { PageLoader } from '../components/common/LoadingSkeleton';
import { formatCurrency, formatEventDate, getEventAvailability } from '../utils/formatters';

export default function EventDetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, isAuthenticated, isWishlisted, toggleWishlist } = useAuth();
  const toast = useToast();

  const [event, setEvent] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [selectedTierName, setSelectedTierName] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [rating, setRating] = useState(5);
  const [reviewTitle, setReviewTitle] = useState('');
  const [reviewComment, setReviewComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);

  const loadDetails = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await api.getEventById(id);
      setEvent(data.event);
      setReviews(data.reviews || []);
      if (data.event?.ticketTiers?.length > 0) {
        const firstAvailable =
          data.event.ticketTiers.find((t) => t.capacity - t.sold > 0) || data.event.ticketTiers[0];
        setSelectedTierName(firstAvailable.name);
      }
    } catch (err) {
      setError(err.message || 'Unable to load event details.');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadDetails();
  }, [loadDetails]);

  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    if (!isAuthenticated) {
      toast.info('Please sign in to post a review.');
      navigate('/auth');
      return;
    }

    setSubmittingReview(true);
    try {
      const res = await api.submitReview(event._id, {
        rating,
        title: reviewTitle,
        comment: reviewComment,
      });
      toast.success(res.message);
      setReviewTitle('');
      setReviewComment('');
      await loadDetails();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSubmittingReview(false);
    }
  };

  const handleDeleteReview = async (reviewId) => {
    try {
      await api.deleteReview(reviewId);
      toast.success('Review deleted.');
      await loadDetails();
    } catch (err) {
      toast.error(err.message);
    }
  };

  if (loading) return <PageLoader label="Loading event details..." />;

  if (error || !event) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-20 text-center">
        <h1 className="font-display text-2xl font-bold text-plum">Event Unavailable</h1>
        <p className="mt-2 text-sm text-plum-500">{error || 'This event could not be found.'}</p>
        <Link to="/explore" className="btn-primary mt-6">
          Back to Explore Events
        </Link>
      </div>
    );
  }

  const availability = getEventAvailability(event);
  const wishlisted = isWishlisted(event._id);
  const activeTier =
    event.ticketTiers?.find((t) => t.name === selectedTierName) || event.ticketTiers?.[0];

  return (
    <div className="page-enter mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-6 flex items-center justify-between gap-4">
        <Link to="/explore" className="btn-ghost px-2 text-xs">
          <ArrowLeft className="h-4 w-4" />
          Back to Explore
        </Link>

        <button
          type="button"
          onClick={() => toggleWishlist(event._id)}
          className={`btn-secondary px-4 py-2 text-xs ${
            wishlisted ? 'border-blush-400 bg-blush-100 text-plum' : ''
          }`}
        >
          <Heart className={`h-4 w-4 ${wishlisted ? 'fill-rose-500 text-rose-500' : ''}`} />
          {wishlisted ? 'Saved' : 'Save Event'}
        </button>
      </div>

      {/* Event Cover Image */}
      <div className="surface-card overflow-hidden p-2.5">
        <div className="relative aspect-[16/8] max-h-[420px] w-full overflow-hidden rounded-[1.35rem] bg-lavender-100">
          <EventImage
            src={event.imageUrl}
            category={event.category}
            alt={event.title}
            loading="eager"
            className="h-full w-full object-cover"
          />
        </div>
      </div>

      <div className="mt-8 grid gap-8 lg:grid-cols-12">
        {/* Main Info Column */}
        <div className="space-y-8 lg:col-span-8">
          <div>
            <span className="badge-pill">{event.category}</span>
            <h1 className="mt-3 font-display text-3xl font-extrabold text-plum sm:text-4xl">
              {event.title}
            </h1>
            {event.subtitle && (
              <p className="mt-2 text-base text-plum-500">{event.subtitle}</p>
            )}

            <div className="mt-5 flex flex-wrap gap-5 text-sm text-plum-700">
              <span className="inline-flex items-center gap-2">
                <Calendar className="h-4 w-4 text-lilac-700" />
                {formatEventDate(event.date)}
              </span>
              <span className="inline-flex items-center gap-2">
                <Clock className="h-4 w-4 text-lilac-700" />
                {event.time} ({event.duration || '4 hours'})
              </span>
              <span className="inline-flex items-center gap-2">
                <MapPin className="h-4 w-4 text-lilac-700" />
                {event.venue}, {event.city}
              </span>
            </div>
          </div>

          <section className="surface-card p-6 sm:p-8">
            <h2 className="font-display text-xl font-bold text-plum">About This Event</h2>
            <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-plum-700 sm:text-base">
              {event.description}
            </p>

            {event.highlights?.length > 0 && (
              <div className="mt-6 border-t border-lavender-200 pt-5">
                <h3 className="font-display text-sm font-bold uppercase tracking-wider text-plum-500">
                  Highlights
                </h3>
                <ul className="mt-3 grid gap-2.5 sm:grid-cols-2">
                  {event.highlights.map((item, idx) => (
                    <li key={idx} className="flex items-start gap-2 text-sm text-plum-700">
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-lilac-700" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </section>

          <InteractiveMap
            venue={event.venue}
            address={event.address}
            city={event.city}
            coordinates={event.coordinates}
          />

          {/* Reviews */}
          <section className="surface-card p-6 sm:p-8">
            <div className="flex items-center justify-between gap-4">
              <div>
                <h2 className="font-display text-xl font-bold text-plum">Guest Reviews</h2>
                <p className="mt-0.5 text-xs text-plum-500">
                  {event.ratingCount > 0
                    ? `${event.ratingAverage.toFixed(1)} average from ${event.ratingCount} review(s)`
                    : 'Be the first to share a review.'}
                </p>
              </div>
              {event.ratingCount > 0 && (
                <div className="inline-flex items-center gap-1.5 rounded-full bg-lavender px-3.5 py-1.5 text-sm font-bold text-plum">
                  <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
                  {event.ratingAverage.toFixed(1)}
                </div>
              )}
            </div>

            <form
              onSubmit={handleReviewSubmit}
              className="mt-5 rounded-2xl border border-lavender-200 bg-offwhite p-4"
            >
              <div className="mb-3 flex items-center gap-2">
                <span className="text-xs font-semibold text-plum-700">Your rating:</span>
                <div className="flex items-center gap-1">
                  {[1, 2, 3, 4, 5].map((starVal) => (
                    <button
                      key={starVal}
                      type="button"
                      onClick={() => setRating(starVal)}
                      aria-label={`Rate ${starVal} stars`}
                      className="p-0.5"
                    >
                      <Star
                        className={`h-4 w-4 ${
                          starVal <= rating ? 'fill-amber-400 text-amber-400' : 'text-plum-400/40'
                        }`}
                      />
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid gap-3">
                <input
                  type="text"
                  value={reviewTitle}
                  onChange={(e) => setReviewTitle(e.target.value)}
                  placeholder="Headline (optional)"
                  className="input-field"
                />
                <textarea
                  rows={2}
                  required
                  value={reviewComment}
                  onChange={(e) => setReviewComment(e.target.value)}
                  placeholder="Share your experience..."
                  className="input-field"
                />
              </div>

              <div className="mt-3 flex justify-end">
                <button
                  type="submit"
                  disabled={submittingReview}
                  className="btn-primary px-4 py-2 text-xs"
                >
                  {submittingReview ? 'Submitting...' : 'Post Review'}
                </button>
              </div>
            </form>

            <div className="mt-5 space-y-3">
              {reviews.map((rev) => (
                <div
                  key={rev._id}
                  className="rounded-2xl border border-lavender-200 bg-offwhite/70 p-4"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="text-sm font-semibold text-plum">
                        {rev.user?.name || 'Guest'}
                      </span>
                      <div className="mt-0.5 flex items-center gap-0.5 text-amber-400">
                        {Array.from({ length: rev.rating }).map((_, idx) => (
                          <Star key={idx} className="h-3 w-3 fill-current" />
                        ))}
                      </div>
                    </div>
                    {user &&
                      (user.role === 'admin' || String(rev.user?._id) === String(user._id)) && (
                        <button
                          type="button"
                          onClick={() => handleDeleteReview(rev._id)}
                          aria-label="Delete review"
                          className="rounded-lg p-1 text-plum-400 hover:bg-rose-50 hover:text-rose-600"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      )}
                  </div>
                  {rev.title && (
                    <h4 className="mt-2 text-sm font-bold text-plum">{rev.title}</h4>
                  )}
                  <p className="mt-1 text-sm text-plum-700">{rev.comment}</p>
                </div>
              ))}
            </div>
          </section>
        </div>

        {/* Sticky Reservation Sidebar */}
        <aside className="lg:col-span-4">
          <div className="surface-card sticky top-24 p-6">
            <div className="flex items-baseline justify-between border-b border-lavender-200 pb-4">
              <div>
                <p className="text-xs font-medium text-plum-400">Tickets from</p>
                <p className="font-display text-3xl font-extrabold text-plum">
                  {formatCurrency(event.price)}
                </p>
              </div>
              <span className="badge-pill">{availability.remaining} spots left</span>
            </div>

            <div className="mt-5 space-y-2.5">
              {event.ticketTiers?.map((tier) => {
                const remaining = Math.max(0, tier.capacity - tier.sold);
                const soldOut = remaining === 0;
                const isSelected = activeTier?.name === tier.name;

                return (
                  <button
                    key={tier.name}
                    type="button"
                    disabled={soldOut}
                    onClick={() => setSelectedTierName(tier.name)}
                    className={`w-full rounded-2xl border p-3.5 text-left transition-all ${
                      isSelected
                        ? 'border-lilac-600 bg-lavender/60'
                        : 'border-lavender-200 bg-offwhite hover:border-lilac'
                    } ${soldOut ? 'cursor-not-allowed opacity-50' : ''}`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-bold text-plum">{tier.name}</span>
                      <span className="font-display text-sm font-extrabold text-plum">
                        {formatCurrency(tier.price)}
                      </span>
                    </div>
                    {tier.description && (
                      <p className="mt-1 text-xs text-plum-500">{tier.description}</p>
                    )}
                    <p className="mt-1.5 text-[11px] font-medium text-plum-400">
                      {soldOut ? 'Sold out' : `${remaining} remaining`}
                    </p>
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              disabled={availability.isSoldOut || event.status !== 'published'}
              onClick={() =>
                navigate(`/book/${event._id}?tier=${encodeURIComponent(activeTier?.name || '')}`)
              }
              className="btn-dark mt-6 w-full py-3.5 text-sm"
            >
              {availability.isSoldOut ? 'Sold Out' : 'Book Tickets'}
            </button>
          </div>
        </aside>
      </div>
    </div>
  );
}
