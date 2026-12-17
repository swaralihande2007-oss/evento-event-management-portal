import express from 'express';
import Event from '../models/Event.js';
import Booking from '../models/Booking.js';
import Review from '../models/Review.js';
import { authorizeRoles, optionalAuth, requireAuth } from '../middleware/auth.js';
import { uploadEventImage } from '../middleware/upload.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import {
  EVENT_CATEGORIES,
  parseNonNegativeNumber,
  parsePositiveInt,
  sanitizeText,
  validateEventPayload,
} from '../utils/validators.js';

const router = express.Router();

function parseTicketTiers(rawTiers, existingTiers = []) {
  let tiers = rawTiers;
  if (typeof rawTiers === 'string') {
    tiers = JSON.parse(rawTiers);
  }
  if (!Array.isArray(tiers) || tiers.length === 0) {
    throw Object.assign(new Error('At least one ticket tier is required.'), { statusCode: 400 });
  }

  return tiers.map((tier, index) => {
    const name = sanitizeText(tier.name) || `Tier ${index + 1}`;
    const price = parseNonNegativeNumber(tier.price);
    const capacity = parsePositiveInt(tier.capacity);
    if (price === null || capacity === null) {
      throw Object.assign(
        new Error(`Ticket tier "${name}" must have a valid price (>= 0) and capacity (>= 1).`),
        { statusCode: 400 }
      );
    }

    const prevTier = existingTiers.find((t) => t.name.toLowerCase() === name.toLowerCase());
    const sold = prevTier ? prevTier.sold : Math.max(0, Number(tier.sold) || 0);

    if (capacity < sold) {
      throw Object.assign(
        new Error(`Capacity for "${name}" cannot be less than already sold tickets (${sold}).`),
        { statusCode: 400 }
      );
    }

    return {
      name,
      price,
      capacity,
      sold,
      description: sanitizeText(tier.description),
    };
  });
}

function parseListField(value) {
  if (Array.isArray(value)) {
    return value.map((item) => sanitizeText(String(item))).filter(Boolean);
  }
  if (typeof value === 'string') {
    const trimmed = value.trim();
    if (!trimmed) return [];
    if (trimmed.startsWith('[')) {
      try {
        const parsed = JSON.parse(trimmed);
        if (Array.isArray(parsed)) {
          return parsed.map((item) => sanitizeText(String(item))).filter(Boolean);
        }
      } catch {
        // Fallback to comma-separated parsing
      }
    }
    return trimmed
      .split(',')
      .map((item) => sanitizeText(item))
      .filter(Boolean);
  }
  return [];
}

// GET /api/events/stats - Public home statistics
router.get(
  '/stats',
  asyncHandler(async (_req, res) => {
    const [publishedEvents, confirmedBookings, cities] = await Promise.all([
      Event.countDocuments({ status: 'published' }),
      Booking.aggregate([
        { $match: { status: { $ne: 'cancelled' } } },
        { $group: { _id: null, totalTickets: { $sum: '$quantity' }, totalBookings: { $sum: 1 } } },
      ]),
      Event.distinct('city', { status: 'published' }),
    ]);

    const bookingTotals = confirmedBookings[0] || { totalTickets: 0, totalBookings: 0 };

    res.json({
      publishedEvents,
      totalBookings: bookingTotals.totalBookings,
      ticketsReserved: bookingTotals.totalTickets,
      citiesCovered: cities.length,
    });
  })
);

// GET /api/events/categories - Category breakdown
router.get(
  '/categories',
  asyncHandler(async (_req, res) => {
    const counts = await Event.aggregate([
      { $match: { status: 'published' } },
      { $group: { _id: '$category', count: { $sum: 1 } } },
    ]);

    const countMap = new Map(counts.map((c) => [c._id, c.count]));
    const categories = EVENT_CATEGORIES.map((name) => ({
      name,
      count: countMap.get(name) || 0,
    }));

    res.json({ categories });
  })
);

// GET /api/events/featured
router.get(
  '/featured',
  asyncHandler(async (_req, res) => {
    const events = await Event.find({ status: 'published', isFeatured: true })
      .populate('organizer', 'name organizationName city')
      .sort({ date: 1 })
      .limit(6);

    res.json({ events });
  })
);

// GET /api/events/organizer/mine
router.get(
  '/organizer/mine',
  requireAuth,
  authorizeRoles('organizer', 'admin'),
  asyncHandler(async (req, res) => {
    const filter = req.user.role === 'admin' && req.query.all === 'true' ? {} : { organizer: req.user._id };
    const events = await Event.find(filter).sort({ createdAt: -1 });

    const eventIds = events.map((e) => e._id);
    const bookingStats = await Booking.aggregate([
      { $match: { event: { $in: eventIds }, status: { $ne: 'cancelled' } } },
      {
        $group: {
          _id: '$event',
          bookingsCount: { $sum: 1 },
          ticketsSold: { $sum: '$quantity' },
          revenue: { $sum: '$totalAmount' },
        },
      },
    ]);

    const statsMap = new Map(bookingStats.map((s) => [String(s._id), s]));
    const enrichedEvents = events.map((evt) => {
      const stats = statsMap.get(String(evt._id)) || {
        bookingsCount: 0,
        ticketsSold: 0,
        revenue: 0,
      };
      return {
        ...evt.toObject(),
        analytics: stats,
      };
    });

    res.json({ events: enrichedEvents });
  })
);

// GET /api/events - Search, filter, sort, paginate published events
router.get(
  '/',
  asyncHandler(async (req, res) => {
    const {
      q,
      category,
      city,
      dateFilter,
      minPrice,
      maxPrice,
      sort = 'date-asc',
      featured,
      page = 1,
      limit = 12,
    } = req.query;

    const query = { status: 'published' };

    if (category && category !== 'All') {
      query.category = category;
    }

    if (city && city !== 'All') {
      query.city = new RegExp(sanitizeText(city), 'i');
    }

    if (featured === 'true') {
      query.isFeatured = true;
    }

    if (q && sanitizeText(q)) {
      const term = sanitizeText(q);
      const regex = new RegExp(term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      query.$or = [
        { title: regex },
        { subtitle: regex },
        { description: regex },
        { venue: regex },
        { city: regex },
        { category: regex },
        { tags: regex },
      ];
    }

    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    if (dateFilter === 'upcoming') {
      query.date = { $gte: startOfToday };
    } else if (dateFilter === 'today') {
      const endOfToday = new Date(startOfToday);
      endOfToday.setDate(endOfToday.getDate() + 1);
      query.date = { $gte: startOfToday, $lt: endOfToday };
    } else if (dateFilter === 'this-week') {
      const nextWeek = new Date(startOfToday);
      nextWeek.setDate(nextWeek.getDate() + 7);
      query.date = { $gte: startOfToday, $lte: nextWeek };
    } else if (dateFilter === 'this-month') {
      const nextMonth = new Date(startOfToday);
      nextMonth.setMonth(nextMonth.getMonth() + 1);
      query.date = { $gte: startOfToday, $lte: nextMonth };
    } else if (dateFilter && dateFilter !== 'all' && /^\d{4}-\d{2}-\d{2}$/.test(dateFilter)) {
      const chosen = new Date(`${dateFilter}T00:00:00`);
      const nextDay = new Date(chosen);
      nextDay.setDate(nextDay.getDate() + 1);
      query.date = { $gte: chosen, $lt: nextDay };
    }

    const minP = parseNonNegativeNumber(minPrice);
    const maxP = parseNonNegativeNumber(maxPrice);
    if (minP !== null || maxP !== null) {
      query.price = {};
      if (minP !== null) query.price.$gte = minP;
      if (maxP !== null) query.price.$lte = maxP;
    }

    const sortOptions = {
      'date-asc': { date: 1 },
      'date-desc': { date: -1 },
      'price-asc': { price: 1, date: 1 },
      'price-desc': { price: -1, date: 1 },
      popular: { ticketsSold: -1, ratingAverage: -1 },
      rating: { ratingAverage: -1, ratingCount: -1 },
    };

    const pageNum = Math.max(1, Number(page) || 1);
    const limitNum = Math.min(50, Math.max(1, Number(limit) || 12));
    const skip = (pageNum - 1) * limitNum;

    const [events, total, cities] = await Promise.all([
      Event.find(query)
        .populate('organizer', 'name organizationName city')
        .sort(sortOptions[sort] || { date: 1 })
        .skip(skip)
        .limit(limitNum),
      Event.countDocuments(query),
      Event.distinct('city', { status: 'published' }),
    ]);

    res.json({
      events,
      cities: cities.sort(),
      pagination: {
        total,
        page: pageNum,
        limit: limitNum,
        totalPages: Math.max(1, Math.ceil(total / limitNum)),
      },
    });
  })
);

// GET /api/events/:id
router.get(
  '/:id',
  optionalAuth,
  asyncHandler(async (req, res) => {
    const event = await Event.findById(req.params.id).populate(
      'organizer',
      'name organizationName email city bio'
    );

    if (!event) {
      return res.status(404).json({ message: 'Event not found.' });
    }

    const isOwnerOrAdmin =
      req.user &&
      (req.user.role === 'admin' || String(event.organizer?._id) === String(req.user._id));

    if (event.status !== 'published' && !isOwnerOrAdmin) {
      return res.status(404).json({ message: 'Event is not currently published.' });
    }

    const reviews = await Review.find({ event: event._id })
      .populate('user', 'name city')
      .sort({ createdAt: -1 });

    const isWishlisted = Boolean(
      req.user?.wishlist?.some((id) => String(id) === String(event._id))
    );

    res.json({ event, reviews, isWishlisted });
  })
);

// POST /api/events - Create event
router.post(
  '/',
  requireAuth,
  authorizeRoles('organizer', 'admin'),
  uploadEventImage.single('image'),
  asyncHandler(async (req, res) => {
    const errors = validateEventPayload(req.body);
    if (errors.length > 0) {
      return res.status(400).json({ message: errors[0], errors });
    }

    const ticketTiers = parseTicketTiers(req.body.ticketTiers);
    const coordinates = {
      lat: Number(req.body.lat) || 40.758,
      lng: Number(req.body.lng) || -73.9855,
    };

    const imageUrl = req.file
      ? `/uploads/${req.file.filename}`
      : sanitizeText(req.body.imageUrl) || '/images/concert.png';

    const status = ['draft', 'published'].includes(req.body.status) ? req.body.status : 'published';

    const event = await Event.create({
      title: sanitizeText(req.body.title),
      subtitle: sanitizeText(req.body.subtitle),
      description: sanitizeText(req.body.description),
      category: req.body.category,
      tags: parseListField(req.body.tags),
      date: new Date(req.body.date),
      endDate: req.body.endDate ? new Date(req.body.endDate) : undefined,
      time: sanitizeText(req.body.time),
      duration: sanitizeText(req.body.duration) || '4 hours',
      venue: sanitizeText(req.body.venue),
      address: sanitizeText(req.body.address),
      city: sanitizeText(req.body.city),
      coordinates,
      imageUrl,
      gallery: parseListField(req.body.gallery),
      highlights: parseListField(req.body.highlights),
      organizer: req.user._id,
      ticketTiers,
      status,
      isFeatured: req.user.role === 'admin' ? req.body.isFeatured === 'true' || req.body.isFeatured === true : false,
    });

    res.status(201).json({
      message: `Event "${event.title}" created successfully.`,
      event,
    });
  })
);

// PUT /api/events/:id - Update event
router.put(
  '/:id',
  requireAuth,
  authorizeRoles('organizer', 'admin'),
  uploadEventImage.single('image'),
  asyncHandler(async (req, res) => {
    const event = await Event.findById(req.params.id);
    if (!event) {
      return res.status(404).json({ message: 'Event not found.' });
    }

    if (req.user.role !== 'admin' && String(event.organizer) !== String(req.user._id)) {
      return res.status(403).json({ message: 'You can only edit events that you created.' });
    }

    const errors = validateEventPayload(req.body, { partial: true });
    if (errors.length > 0) {
      return res.status(400).json({ message: errors[0], errors });
    }

    if (req.body.title !== undefined) event.title = sanitizeText(req.body.title);
    if (req.body.subtitle !== undefined) event.subtitle = sanitizeText(req.body.subtitle);
    if (req.body.description !== undefined) event.description = sanitizeText(req.body.description);
    if (req.body.category !== undefined) event.category = req.body.category;
    if (req.body.tags !== undefined) event.tags = parseListField(req.body.tags);
    if (req.body.date !== undefined) event.date = new Date(req.body.date);
    if (req.body.endDate !== undefined) event.endDate = req.body.endDate ? new Date(req.body.endDate) : undefined;
    if (req.body.time !== undefined) event.time = sanitizeText(req.body.time);
    if (req.body.duration !== undefined) event.duration = sanitizeText(req.body.duration);
    if (req.body.venue !== undefined) event.venue = sanitizeText(req.body.venue);
    if (req.body.address !== undefined) event.address = sanitizeText(req.body.address);
    if (req.body.city !== undefined) event.city = sanitizeText(req.body.city);
    if (req.body.highlights !== undefined) event.highlights = parseListField(req.body.highlights);
    if (req.body.lat !== undefined || req.body.lng !== undefined) {
      event.coordinates = {
        lat: Number(req.body.lat) || event.coordinates?.lat || 40.758,
        lng: Number(req.body.lng) || event.coordinates?.lng || -73.9855,
      };
    }

    if (req.file) {
      event.imageUrl = `/uploads/${req.file.filename}`;
    } else if (req.body.imageUrl) {
      event.imageUrl = sanitizeText(req.body.imageUrl);
    }

    if (req.body.ticketTiers !== undefined) {
      event.ticketTiers = parseTicketTiers(req.body.ticketTiers, event.ticketTiers);
    }

    if (req.body.status && ['draft', 'published', 'cancelled'].includes(req.body.status)) {
      event.status = req.body.status;
    }

    await event.save();
    res.json({
      message: 'Event updated successfully.',
      event,
    });
  })
);

// PATCH /api/events/:id/publish - Change publish status
router.patch(
  '/:id/publish',
  requireAuth,
  authorizeRoles('organizer', 'admin'),
  asyncHandler(async (req, res) => {
    const event = await Event.findById(req.params.id);
    if (!event) {
      return res.status(404).json({ message: 'Event not found.' });
    }

    if (req.user.role !== 'admin' && String(event.organizer) !== String(req.user._id)) {
      return res.status(403).json({ message: 'You can only change status for your own events.' });
    }

    const nextStatus = req.body.status || (event.status === 'published' ? 'draft' : 'published');
    if (!['draft', 'published', 'cancelled'].includes(nextStatus)) {
      return res.status(400).json({ message: 'Invalid event status.' });
    }

    event.status = nextStatus;
    await event.save();

    res.json({
      message: `Event is now ${nextStatus}.`,
      event,
    });
  })
);

// DELETE /api/events/:id
router.delete(
  '/:id',
  requireAuth,
  authorizeRoles('organizer', 'admin'),
  asyncHandler(async (req, res) => {
    const event = await Event.findById(req.params.id);
    if (!event) {
      return res.status(404).json({ message: 'Event not found.' });
    }

    if (req.user.role !== 'admin' && String(event.organizer) !== String(req.user._id)) {
      return res.status(403).json({ message: 'You can only delete events that you created.' });
    }

    const activeBookings = await Booking.countDocuments({
      event: event._id,
      status: { $in: ['confirmed', 'checked_in'] },
    });

    if (activeBookings > 0) {
      return res.status(400).json({
        message: `Cannot delete this event because it has ${activeBookings} active booking(s). Set its status to cancelled instead.`,
      });
    }

    await Review.deleteMany({ event: event._id });
    await Booking.deleteMany({ event: event._id });
    await event.deleteOne();

    res.json({ message: 'Event deleted successfully.' });
  })
);

export default router;
