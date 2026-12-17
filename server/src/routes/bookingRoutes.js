import express from 'express';
import Event from '../models/Event.js';
import Booking from '../models/Booking.js';
import { authorizeRoles, requireAuth } from '../middleware/auth.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import { sendBookingConfirmationEmail } from '../config/mailer.js';
import {
  generateBookingCode,
  generateQrDataUrl,
  signTicketToken,
  verifyTicketToken,
} from '../utils/qrHelper.js';
import { isNonEmptyString, isValidEmail, parsePositiveInt, sanitizeText } from '../utils/validators.js';

const router = express.Router();

// POST /api/bookings - Create a demo booking with atomic capacity check
router.post(
  '/',
  requireAuth,
  asyncHandler(async (req, res) => {
    const { eventId, ticketTier, specialRequests } = req.body;
    const quantity = parsePositiveInt(req.body.quantity);
    const attendeeName = sanitizeText(req.body.attendeeName);
    const attendeeEmail = sanitizeText(req.body.attendeeEmail).toLowerCase();
    const attendeePhone = sanitizeText(req.body.attendeePhone);

    if (!eventId || !ticketTier || !quantity || quantity > 20) {
      return res.status(400).json({
        message: 'Valid event, ticket tier, and quantity (1-20) are required.',
      });
    }
    if (!isNonEmptyString(attendeeName, 2)) {
      return res.status(400).json({ message: 'Attendee full name is required.' });
    }
    if (!isValidEmail(attendeeEmail)) {
      return res.status(400).json({ message: 'Valid attendee email is required.' });
    }
    if (!isNonEmptyString(attendeePhone, 6)) {
      return res.status(400).json({ message: 'Attendee phone number is required.' });
    }

    const event = await Event.findById(eventId);
    if (!event || event.status !== 'published') {
      return res.status(404).json({ message: 'Event is unavailable for booking.' });
    }

    const selectedTier = event.ticketTiers.find(
      (tier) => tier.name.toLowerCase() === String(ticketTier).trim().toLowerCase()
    );

    if (!selectedTier) {
      return res.status(400).json({ message: 'Selected ticket tier was not found.' });
    }

    // Atomic conditional increment to prevent overselling under concurrent requests
    const updatedEvent = await Event.findOneAndUpdate(
      {
        _id: event._id,
        status: 'published',
        ticketTiers: {
          $elemMatch: {
            name: selectedTier.name,
            $expr: {
              $gte: [{ $subtract: ['$capacity', '$sold'] }, quantity],
            },
          },
        },
      },
      {
        $inc: {
          'ticketTiers.$.sold': quantity,
          ticketsSold: quantity,
        },
      },
      { new: true }
    );

    // Fallback check using JS in case MongoDB driver/atlas rejects $expr inside $elemMatch
    let bookedEvent = updatedEvent;
    if (!bookedEvent) {
      const freshEvent = await Event.findById(event._id);
      const freshTier = freshEvent?.ticketTiers.find((t) => t.name === selectedTier.name);
      const available = freshTier ? freshTier.capacity - freshTier.sold : 0;

      if (available < quantity) {
        return res.status(409).json({
          message:
            available <= 0
              ? `Sorry, "${selectedTier.name}" tickets are sold out.`
              : `Only ${available} "${selectedTier.name}" ticket(s) remaining.`,
        });
      }

      const atomicSimple = await Event.findOneAndUpdate(
        {
          _id: event._id,
          status: 'published',
          'ticketTiers.name': selectedTier.name,
          'ticketTiers.sold': freshTier.sold,
        },
        {
          $inc: {
            'ticketTiers.$.sold': quantity,
            ticketsSold: quantity,
          },
        },
        { new: true }
      );

      if (!atomicSimple) {
        return res.status(409).json({
          message: 'Ticket availability changed while booking. Please try again.',
        });
      }
      bookedEvent = atomicSimple;
    }

    const bookingCode = generateBookingCode();
    const qrToken = signTicketToken({
      bookingCode,
      eventId: String(bookedEvent._id),
      userId: String(req.user._id),
    });

    const unitPrice = Number(selectedTier.price);
    const subtotal = unitPrice * quantity;
    const serviceFee = subtotal > 0 ? Number((subtotal * 0.05).toFixed(2)) : 0;
    const totalAmount = Number((subtotal + serviceFee).toFixed(2));

    let booking;
    try {
      booking = await Booking.create({
        bookingCode,
        qrToken,
        event: bookedEvent._id,
        user: req.user._id,
        attendeeName,
        attendeeEmail,
        attendeePhone,
        specialRequests: sanitizeText(specialRequests),
        ticketTier: selectedTier.name,
        quantity,
        unitPrice,
        serviceFee,
        totalAmount,
        paymentMode: 'demo',
        paymentStatus: 'confirmed_demo',
        status: 'confirmed',
      });
    } catch (err) {
      // Roll back ticket counts if booking creation fails
      await Event.findOneAndUpdate(
        { _id: bookedEvent._id, 'ticketTiers.name': selectedTier.name },
        { $inc: { 'ticketTiers.$.sold': -quantity, ticketsSold: -quantity } }
      );
      throw err;
    }

    const populatedBooking = await Booking.findById(booking._id).populate(
      'event',
      'title date time venue address city imageUrl category'
    );

    const qrDataUrl = await generateQrDataUrl(qrToken);
    const emailResult = await sendBookingConfirmationEmail(populatedBooking, bookedEvent);

    res.status(201).json({
      message: 'Demo booking confirmed! Your QR ticket is ready.',
      booking: populatedBooking,
      qrDataUrl,
      emailNotification: emailResult,
    });
  })
);

// GET /api/bookings/my - Current user's bookings
router.get(
  '/my',
  requireAuth,
  asyncHandler(async (req, res) => {
    const bookings = await Booking.find({ user: req.user._id })
      .populate('event', 'title date time venue address city imageUrl category status coordinates')
      .sort({ createdAt: -1 });

    res.json({ bookings });
  })
);

// GET /api/bookings/organizer - Bookings for organizer's events
router.get(
  '/organizer',
  requireAuth,
  authorizeRoles('organizer', 'admin'),
  asyncHandler(async (req, res) => {
    const eventFilter = req.user.role === 'admin' && req.query.all === 'true' ? {} : { organizer: req.user._id };
    const organizerEvents = await Event.find(eventFilter).select('_id');
    const eventIds = organizerEvents.map((e) => e._id);

    const query = { event: { $in: eventIds } };
    if (req.query.eventId) {
      query.event = req.query.eventId;
    }
    if (req.query.status && req.query.status !== 'all') {
      query.status = req.query.status;
    }

    const bookings = await Booking.find(query)
      .populate('event', 'title date time venue city category')
      .populate('user', 'name email')
      .sort({ createdAt: -1 });

    res.json({ bookings });
  })
);

// GET /api/bookings/verify/:code - Verify booking code or QR token
router.get(
  '/verify/:code',
  requireAuth,
  authorizeRoles('organizer', 'admin'),
  asyncHandler(async (req, res) => {
    const rawInput = sanitizeText(req.params.code);
    const bookingCode = rawInput.includes('.') ? rawInput.split('.')[0] : rawInput;
    const providedToken = rawInput.includes('.') ? rawInput : sanitizeText(req.query.token);

    const booking = await Booking.findOne({ bookingCode: bookingCode.toUpperCase() })
      .populate('event', 'title date time venue city organizer')
      .populate('user', 'name email');

    if (!booking) {
      return res.status(404).json({
        valid: false,
        message: `No ticket found with booking code "${bookingCode}".`,
      });
    }

    if (
      req.user.role !== 'admin' &&
      String(booking.event?.organizer) !== String(req.user._id)
    ) {
      return res.status(403).json({
        valid: false,
        message: 'This ticket belongs to an event managed by a different organizer.',
      });
    }

    const signatureValid = providedToken ? verifyTicketToken(providedToken, booking) : true;

    res.json({
      valid: signatureValid && booking.status === 'confirmed',
      signatureValid,
      booking,
      message:
        !signatureValid
          ? 'QR token signature mismatch!'
          : booking.status === 'cancelled'
          ? 'This booking was cancelled.'
          : booking.status === 'checked_in'
          ? `Already checked in at ${new Date(booking.checkedInAt).toLocaleString()}.`
          : 'Ticket is valid and ready for check-in.',
    });
  })
);

// PATCH /api/bookings/:id/checkin - Check in an attendee
router.patch(
  '/:id/checkin',
  requireAuth,
  authorizeRoles('organizer', 'admin'),
  asyncHandler(async (req, res) => {
    const booking = await Booking.findById(req.params.id).populate('event', 'organizer title');
    if (!booking) {
      return res.status(404).json({ message: 'Booking not found.' });
    }

    if (
      req.user.role !== 'admin' &&
      String(booking.event?.organizer) !== String(req.user._id)
    ) {
      return res.status(403).json({ message: 'You can only check in attendees for your own events.' });
    }

    if (booking.status === 'cancelled') {
      return res.status(400).json({ message: 'Cancelled tickets cannot be checked in.' });
    }

    if (booking.status === 'checked_in') {
      return res.status(400).json({ message: 'Attendee is already checked in.' });
    }

    booking.status = 'checked_in';
    booking.checkedInAt = new Date();
    await booking.save();

    res.json({
      message: `${booking.attendeeName} checked in successfully!`,
      booking,
    });
  })
);

// PATCH /api/bookings/:id/cancel - Cancel booking & restore capacity
router.patch(
  '/:id/cancel',
  requireAuth,
  asyncHandler(async (req, res) => {
    const booking = await Booking.findById(req.params.id).populate('event');
    if (!booking) {
      return res.status(404).json({ message: 'Booking not found.' });
    }

    const isOwner = String(booking.user) === String(req.user._id);
    const isOrganizer =
      booking.event && String(booking.event.organizer) === String(req.user._id);
    const isAdmin = req.user.role === 'admin';

    if (!isOwner && !isOrganizer && !isAdmin) {
      return res.status(403).json({ message: 'You do not have permission to cancel this booking.' });
    }

    if (booking.status === 'cancelled') {
      return res.status(400).json({ message: 'This booking is already cancelled.' });
    }

    if (booking.status === 'checked_in') {
      return res.status(400).json({ message: 'Checked-in bookings cannot be cancelled.' });
    }

    booking.status = 'cancelled';
    booking.paymentStatus = 'refunded_demo';
    booking.cancelledAt = new Date();
    await booking.save();

    if (booking.event) {
      await Event.findOneAndUpdate(
        {
          _id: booking.event._id,
          'ticketTiers.name': booking.ticketTier,
        },
        {
          $inc: {
            'ticketTiers.$.sold': -booking.quantity,
            ticketsSold: -booking.quantity,
          },
        }
      );
    }

    res.json({
      message: 'Booking cancelled and ticket capacity restored (Demo refund processed).',
      booking,
    });
  })
);

// GET /api/bookings/:id - Single booking with QR data URL
router.get(
  '/:id',
  requireAuth,
  asyncHandler(async (req, res) => {
    const booking = await Booking.findById(req.params.id)
      .populate('event', 'title date time venue address city imageUrl category organizer coordinates')
      .populate('user', 'name email');

    if (!booking) {
      return res.status(404).json({ message: 'Booking not found.' });
    }

    const isOwner = String(booking.user?._id) === String(req.user._id);
    const isOrganizer = String(booking.event?.organizer) === String(req.user._id);
    const isAdmin = req.user.role === 'admin';

    if (!isOwner && !isOrganizer && !isAdmin) {
      return res.status(403).json({ message: 'Access denied.' });
    }

    const qrDataUrl = await generateQrDataUrl(booking.qrToken);
    res.json({ booking, qrDataUrl });
  })
);

export default router;
