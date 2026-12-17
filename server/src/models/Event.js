import mongoose from 'mongoose';
import { EVENT_CATEGORIES } from '../utils/validators.js';

const ticketTierSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    price: {
      type: Number,
      required: true,
      min: 0,
    },
    capacity: {
      type: Number,
      required: true,
      min: 1,
    },
    sold: {
      type: Number,
      default: 0,
      min: 0,
    },
    description: {
      type: String,
      trim: true,
      default: '',
    },
  },
  { _id: false }
);

const eventSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Event title is required'],
      trim: true,
      maxlength: [140, 'Title cannot exceed 140 characters'],
    },
    subtitle: {
      type: String,
      trim: true,
      maxlength: [220, 'Subtitle cannot exceed 220 characters'],
      default: '',
    },
    description: {
      type: String,
      required: [true, 'Description is required'],
      trim: true,
    },
    category: {
      type: String,
      required: true,
      enum: EVENT_CATEGORIES,
    },
    tags: {
      type: [String],
      default: [],
    },
    date: {
      type: Date,
      required: [true, 'Event date is required'],
    },
    endDate: {
      type: Date,
    },
    time: {
      type: String,
      required: [true, 'Start time is required'],
      trim: true,
    },
    duration: {
      type: String,
      trim: true,
      default: '4 hours',
    },
    venue: {
      type: String,
      required: [true, 'Venue name is required'],
      trim: true,
    },
    address: {
      type: String,
      trim: true,
      default: '',
    },
    city: {
      type: String,
      required: [true, 'City is required'],
      trim: true,
    },
    coordinates: {
      lat: { type: Number, default: 40.7128 },
      lng: { type: Number, default: -74.006 },
    },
    imageUrl: {
      type: String,
      default: '/images/concert.png',
    },
    gallery: {
      type: [String],
      default: [],
    },
    highlights: {
      type: [String],
      default: [],
    },
    organizer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    ticketTiers: {
      type: [ticketTierSchema],
      validate: {
        validator: (tiers) => Array.isArray(tiers) && tiers.length > 0,
        message: 'At least one ticket tier is required.',
      },
    },
    price: {
      type: Number,
      default: 0,
      min: 0,
    },
    totalCapacity: {
      type: Number,
      default: 0,
      min: 0,
    },
    ticketsSold: {
      type: Number,
      default: 0,
      min: 0,
    },
    status: {
      type: String,
      enum: ['draft', 'published', 'cancelled'],
      default: 'published',
    },
    isFeatured: {
      type: Boolean,
      default: false,
    },
    ratingAverage: {
      type: Number,
      default: 0,
      min: 0,
      max: 5,
    },
    ratingCount: {
      type: Number,
      default: 0,
      min: 0,
    },
  },
  {
    timestamps: true,
  }
);

eventSchema.index({ title: 'text', subtitle: 'text', description: 'text', venue: 'text', city: 'text' });
eventSchema.index({ category: 1, date: 1, status: 1 });
eventSchema.index({ organizer: 1, createdAt: -1 });

// Keep summary price, totalCapacity, and ticketsSold synchronized with ticketTiers
eventSchema.pre('save', function syncTierTotals(next) {
  if (Array.isArray(this.ticketTiers) && this.ticketTiers.length > 0) {
    this.price = Math.min(...this.ticketTiers.map((tier) => Number(tier.price) || 0));
    this.totalCapacity = this.ticketTiers.reduce((sum, tier) => sum + (Number(tier.capacity) || 0), 0);
    this.ticketsSold = this.ticketTiers.reduce((sum, tier) => sum + (Number(tier.sold) || 0), 0);
  }
  next();
});

export default mongoose.model('Event', eventSchema);
