import mongoose from 'mongoose'
import { dateString, refId } from './helpers.js'

const schema = new mongoose.Schema(
  {
    room: refId('Room', { required: true, index: true }),
    platform: { type: String, enum: ['airbnb', 'makemytrip', 'other'], required: true },
    importUrl: { type: String, trim: true },
    exportToken: { type: String, required: true, unique: true }, // long random token for the .ics address
    lastSyncAt: Date,
    lastStatus: { type: String, enum: ['never', 'ok', 'error'], default: 'never' },
    lastError: String,
    lastConflicts: [{ _id: false, date: dateString(), booking: refId('Booking') }],
  },
  { timestamps: true },
)

export const CalendarFeed = mongoose.model('CalendarFeed', schema)
