import express from 'express';
import Event from '../models/Event.js';
import Review from '../models/Review.js';
import { requireAuth } from '../middleware/auth.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import { isNonEmptyString, sanitizeText } from '../utils/validators.js';

const router = express.Router();

async function recalculateEventRating(eventId) {
  const stats = await Review.aggregate([
    { $match: { event: eventId } },
    {
      $group: {
        _id: '$event',
        average: { $avg: '$rating' },
        count: { $sum: 1 },
      },
    },
  ]);

  const result = stats[0] || { average: 0, count: 0 };
  await Event.findByIdAndUpdate(eventId, {
    ratingAverage: Number(result.average.toFixed(1)),
    ratingCount: result.count,
  });
}

// GET /api/reviews/event/:eventId
router.get(
  '/event/:eventId',
  asyncHandler(async (req, res) => {
    const reviews = await Review.find({ event: req.params.eventId })
      .populate('user', 'name city')
      .sort({ createdAt: -1 });
    res.json({ reviews });
  })
);

// POST /api/reviews/event/:eventId - Create or update user's review
router.post(
  '/event/:eventId',
  requireAuth,
  asyncHandler(async (req, res) => {
    const event = await Event.findById(req.params.eventId);
    if (!event) {
      return res.status(404).json({ message: 'Event not found.' });
    }

    const rating = Number(req.body.rating);
    const title = sanitizeText(req.body.title);
    const comment = sanitizeText(req.body.comment);

    if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
      return res.status(400).json({ message: 'Rating must be between 1 and 5 stars.' });
    }
    if (!isNonEmptyString(comment, 5)) {
      return res.status(400).json({ message: 'Review comment must be at least 5 characters.' });
    }

    const review = await Review.findOneAndUpdate(
      { event: event._id, user: req.user._id },
      { rating, title, comment },
      { upsert: true, new: true, runValidators: true, setDefaultsOnInsert: true }
    ).populate('user', 'name city');

    await recalculateEventRating(event._id);
    const updatedEvent = await Event.findById(event._id).select('ratingAverage ratingCount');

    res.status(201).json({
      message: 'Thank you! Your review has been published.',
      review,
      ratingAverage: updatedEvent.ratingAverage,
      ratingCount: updatedEvent.ratingCount,
    });
  })
);

// DELETE /api/reviews/:id
router.delete(
  '/:id',
  requireAuth,
  asyncHandler(async (req, res) => {
    const review = await Review.findById(req.params.id);
    if (!review) {
      return res.status(404).json({ message: 'Review not found.' });
    }

    if (req.user.role !== 'admin' && String(review.user) !== String(req.user._id)) {
      return res.status(403).json({ message: 'You can only delete your own review.' });
    }

    const eventId = review.event;
    await review.deleteOne();
    await recalculateEventRating(eventId);
    const updatedEvent = await Event.findById(eventId).select('ratingAverage ratingCount');

    res.json({
      message: 'Review removed.',
      ratingAverage: updatedEvent?.ratingAverage || 0,
      ratingCount: updatedEvent?.ratingCount || 0,
    });
  })
);

export default router;
