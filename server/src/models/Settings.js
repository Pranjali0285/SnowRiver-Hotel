import mongoose from 'mongoose'
import { whole } from './helpers.js'

const TIME = [/^([01]\d|2[0-3]):[0-5]\d$/, 'must be a time as HH:MM']

// A single document: the fixed key makes a second one impossible. The tax rate has no default;
// the admin sets it before bookings open.
const schema = new mongoose.Schema(
  {
    key: { type: String, default: 'main', immutable: true, unique: true },
    taxRateBp: whole({ min: 0 }), // basis points: 1200 = 12%
    holdMinutes: whole({ default: 10, min: 1 }),
    checkInTime: { type: String, default: '14:00', match: TIME },
    checkOutTime: { type: String, default: '11:00', match: TIME },
    maxAdvanceDays: whole({ default: 365, min: 1 }),
    maxNights: whole({ default: 30, min: 1 }),
    refundTiers: {
      type: [
        {
          _id: false,
          minHoursBefore: { type: Number, required: true, min: 0 },
          percent: { type: Number, required: true, min: 0, max: 100 },
        },
      ],
      default: () => [
        { minHoursBefore: 24, percent: 100 },
        { minHoursBefore: 0, percent: 0 },
      ],
    },
    contact: { phone: String, email: String, address: String },
    listings: [
      {
        _id: false,
        platform: { type: String, enum: ['airbnb', 'makemytrip', 'other'], required: true },
        url: String,
        ratingValue: { type: Number, min: 0, max: 10 },
        reviewCount: whole({ min: 0 }),
      },
    ],
    propertyInfo: {
      aboutText: String,
      highlights: [String],
      activities: [String],
      amenityCategories: [
        {
          _id: false,
          name: { type: String, required: true },
          order: { type: Number, default: 0 },
          items: [
            {
              _id: false,
              name: { type: String, required: true },
              note: String,
              icon: String,
              featured: { type: Boolean, default: false },
              order: { type: Number, default: 0 },
            },
          ],
        },
      ],
    },
    location: { address: String, latitude: Number, longitude: Number, mapUrl: String },
    mealsNote: String,
  },
  { timestamps: true },
)

export const Settings = mongoose.model('Settings', schema)
