import express from 'express';
import User from '../models/User.js';
import Event from '../models/Event.js';
import Booking from '../models/Booking.js';
import ContactMessage from '../models/ContactMessage.js';
import { authorizeRoles, requireAuth } from '../middleware/auth.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import { sanitizeText } from '../utils/validators.js';

const router = express.Router();

router.use(requireAuth, authorizeRoles('admin'));

// GET /api/admin/stats
router.get(
  '/stats',
  asyncHandler(async (_req, res) => {
    const [
      totalUsers,
      totalOrganizers,
      totalEvents,
      publishedEvents,
      totalBookings,
      openMessages,
      revenueStats,
      categoryBreakdown,
    ] = await Promise.all([
      User.countDocuments({ role: 'user' }),
      User.countDocuments({ role: 'organizer' }),
      Event.countDocuments(),
      Event.countDocuments({ status: 'published' }),
      Booking.countDocuments(),
      ContactMessage.countDocuments({ status: { $ne: 'resolved' } }),
      Booking.aggregate([
        { $match: { status: { $ne: 'cancelled' } } },
        {
          $group: {
            _id: null,
            revenue: { $sum: '$totalAmount' },
            tickets: { $sum: '$quantity' },
          },
        },
      ]),
      Event.aggregate([
        { $group: { _id: '$category', count: { $sum: 1 }, ticketsSold: { $sum: '$ticketsSold' } } },
        { $sort: { count: -1 } },
      ]),
    ]);

    const rev = revenueStats[0] || { revenue: 0, tickets: 0 };

    res.json({
      stats: {
        totalUsers,
        totalOrganizers,
        totalAccounts: totalUsers + totalOrganizers,
        totalEvents,
        publishedEvents,
        totalBookings,
        openMessages,
        demoRevenue: Number(rev.revenue.toFixed(2)),
        ticketsSold: rev.tickets,
      },
      categoryBreakdown,
    });
  })
);

// GET /api/admin/users
router.get(
  '/users',
  asyncHandler(async (req, res) => {
    const query = {};
    if (req.query.role && req.query.role !== 'all') {
      query.role = req.query.role;
    }
    if (req.query.q) {
      const regex = new RegExp(sanitizeText(req.query.q), 'i');
      query.$or = [{ name: regex }, { email: regex }, { organizationName: regex }];
    }

    const users = await User.find(query).select('-passwordHash').sort({ createdAt: -1 });
    res.json({ users });
  })
);

// PATCH /api/admin/users/:id/role
router.patch(
  '/users/:id/role',
  asyncHandler(async (req, res) => {
    const { role } = req.body;
    if (!['user', 'organizer', 'admin'].includes(role)) {
      return res.status(400).json({ message: 'Invalid role.' });
    }

    if (String(req.params.id) === String(req.user._id) && role !== 'admin') {
      return res.status(400).json({ message: 'You cannot remove your own admin role.' });
    }

    const user = await User.findByIdAndUpdate(
      req.params.id,
      { role },
      { new: true }
    ).select('-passwordHash');

    if (!user) {
      return res.status(404).json({ message: 'User not found.' });
    }

    res.json({ message: `Updated ${user.name}'s role to ${role}.`, user });
  })
);

// PATCH /api/admin/users/:id/status
router.patch(
  '/users/:id/status',
  asyncHandler(async (req, res) => {
    if (String(req.params.id) === String(req.user._id)) {
      return res.status(400).json({ message: 'You cannot suspend your own account.' });
    }

    const user = await User.findById(req.params.id).select('-passwordHash');
    if (!user) {
      return res.status(404).json({ message: 'User not found.' });
    }

    user.isActive = typeof req.body.isActive === 'boolean' ? req.body.isActive : !user.isActive;
    await user.save();

    res.json({
      message: `${user.name} is now ${user.isActive ? 'active' : 'suspended'}.`,
      user,
    });
  })
);

// GET /api/admin/events
router.get(
  '/events',
  asyncHandler(async (_req, res) => {
    const events = await Event.find()
      .populate('organizer', 'name email organizationName')
      .sort({ createdAt: -1 });
    res.json({ events });
  })
);

// PATCH /api/admin/events/:id/feature
router.patch(
  '/events/:id/feature',
  asyncHandler(async (req, res) => {
    const event = await Event.findById(req.params.id);
    if (!event) {
      return res.status(404).json({ message: 'Event not found.' });
    }
    event.isFeatured = typeof req.body.isFeatured === 'boolean' ? req.body.isFeatured : !event.isFeatured;
    await event.save();
    res.json({
      message: event.isFeatured ? 'Event marked as featured.' : 'Event removed from featured.',
      event,
    });
  })
);

// PATCH /api/admin/events/:id/status
router.patch(
  '/events/:id/status',
  asyncHandler(async (req, res) => {
    const { status } = req.body;
    if (!['draft', 'published', 'cancelled'].includes(status)) {
      return res.status(400).json({ message: 'Invalid status.' });
    }
    const event = await Event.findByIdAndUpdate(
      req.params.id,
      { status },
      { new: true }
    ).populate('organizer', 'name email organizationName');

    if (!event) {
      return res.status(404).json({ message: 'Event not found.' });
    }

    res.json({ message: `Event status changed to ${status}.`, event });
  })
);

// GET /api/admin/bookings
router.get(
  '/bookings',
  asyncHandler(async (_req, res) => {
    const bookings = await Booking.find()
      .populate('event', 'title date city category')
      .populate('user', 'name email')
      .sort({ createdAt: -1 })
      .limit(200);

    res.json({ bookings });
  })
);

// GET /api/admin/messages
router.get(
  '/messages',
  asyncHandler(async (_req, res) => {
    const messages = await ContactMessage.find().sort({ createdAt: -1 });
    res.json({ messages });
  })
);

// PATCH /api/admin/messages/:id
router.patch(
  '/messages/:id',
  asyncHandler(async (req, res) => {
    const { status } = req.body;
    if (!['new', 'in_review', 'resolved'].includes(status)) {
      return res.status(400).json({ message: 'Invalid message status.' });
    }
    const msg = await ContactMessage.findByIdAndUpdate(
      req.params.id,
      { status },
      { new: true }
    );
    if (!msg) {
      return res.status(404).json({ message: 'Message not found.' });
    }
    res.json({ message: 'Message status updated.', contactMessage: msg });
  })
);

export default router;
