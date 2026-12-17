import express from 'express';
import User from '../models/User.js';
import Event from '../models/Event.js';
import { requireAuth } from '../middleware/auth.js';
import { asyncHandler } from '../middleware/errorHandler.js';

const router = express.Router();

// GET /api/wishlist - Get current user's wishlisted events
router.get(
  '/',
  requireAuth,
  asyncHandler(async (req, res) => {
    const user = await User.findById(req.user._id).populate({
      path: 'wishlist',
      match: { status: 'published' },
      populate: { path: 'organizer', select: 'name organizationName city' },
    });

    res.json({ events: user?.wishlist || [] });
  })
);

// POST /api/wishlist/:eventId/toggle
router.post(
  '/:eventId/toggle',
  requireAuth,
  asyncHandler(async (req, res) => {
    const event = await Event.findById(req.params.eventId);
    if (!event) {
      return res.status(404).json({ message: 'Event not found.' });
    }

    const user = await User.findById(req.user._id);
    const existsIndex = user.wishlist.findIndex((id) => String(id) === String(event._id));

    let wishlisted;
    if (existsIndex >= 0) {
      user.wishlist.splice(existsIndex, 1);
      wishlisted = false;
    } else {
      user.wishlist.push(event._id);
      wishlisted = true;
    }

    await user.save();

    res.json({
      wishlisted,
      wishlist: user.wishlist,
      message: wishlisted ? 'Added to your wishlist.' : 'Removed from your wishlist.',
    });
  })
);

export default router;
