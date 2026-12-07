import mongoose from 'mongoose'
import { dateString, refId, requireOrderedRange } from './helpers.js'

// An admin block on one room. Each block writes one RoomNight row per night.
const schema = new mongoose.Schema(
  {
    room: refId('Room', { required: true, index: true }),
    startDate: dateString({ required: true }),
    endDate: dateString({ required: true }), // last blocked night, inclusive
    reason: { type: String, trim: true },
  },
  { timestamps: true },
)
requireOrderedRange(schema)

export const Block = mongoose.model('Block', schema)
