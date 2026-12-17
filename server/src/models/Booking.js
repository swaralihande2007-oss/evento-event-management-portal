import mongoose from 'mongoose';

const bookingSchema = new mongoose.Schema(
  {
    bookingCode: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    qrToken: {
      type: String,
      required: true,
    },
    event: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Event',
      required: true,
      index: true,
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    attendeeName: {
      type: String,
      required: [true, 'Attendee name is required'],
      trim: true,
    },
    attendeeEmail: {
      type: String,
      required: [true, 'Attendee email is required'],
      lowercase: true,
      trim: true,
    },
    attendeePhone: {
      type: String,
      required: [true, 'Attendee phone is required'],
      trim: true,
    },
    specialRequests: {
      type: String,
      trim: true,
      maxlength: [400, 'Special requests cannot exceed 400 characters'],
      default: '',
    },
    ticketTier: {
      type: String,
      required: true,
      trim: true,
    },
    quantity: {
      type: Number,
      required: true,
      min: 1,
      max: 20,
    },
    unitPrice: {
      type: Number,
      required: true,
      min: 0,
    },
    serviceFee: {
      type: Number,
      default: 0,
      min: 0,
    },
    totalAmount: {
      type: Number,
      required: true,
      min: 0,
    },
    paymentMode: {
      type: String,
      enum: ['demo'],
      default: 'demo',
    },
    paymentStatus: {
      type: String,
      enum: ['confirmed_demo', 'refunded_demo'],
      default: 'confirmed_demo',
    },
    status: {
      type: String,
      enum: ['confirmed', 'checked_in', 'cancelled'],
      default: 'confirmed',
    },
    checkedInAt: {
      type: Date,
    },
    cancelledAt: {
      type: Date,
    },
  },
  {
    timestamps: true,
  }
);

export default mongoose.model('Booking', bookingSchema);
