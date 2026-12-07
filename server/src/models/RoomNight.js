import mongoose from 'mongoose'
import { dateString, refId } from './helpers.js'

// One document per room per occupied night (the check-out date is not included).
// The unique index on room and date is what makes double-booking impossible: the database
// rejects a second claim on the same room and night, even for simultaneous requests.
const schema = new mongoose.Schema(
  {
    room: refId('Room', { required: true }),
    date: dateString({ required: true }),
    kind: { type: String, enum: ['booking', 'block', 'ical'], required: true },
    state: { type: String, enum: ['held', 'confirmed'] }, // bookings only
    booking: refId('Booking'),
    block: refId('Block'),
    feed: refId('CalendarFeed'),
    expiresAt: Date, // held rows only
  },
  { timestamps: true },
)
schema.index({ room: 1, date: 1 }, { unique: true })
schema.index({ booking: 1 })
schema.index({ state: 1, expiresAt: 1 })

schema.pre('validate', function () {
  if (this.kind === 'booking') {
    if (!this.booking) this.invalidate('booking', 'is required for booking nights')
    if (!this.state) this.invalidate('state', 'is required for booking nights')
  }
  if (this.kind === 'block' && !this.block) this.invalidate('block', 'is required for block nights')
  if (this.kind === 'ical' && !this.feed) this.invalidate('feed', 'is required for imported nights')
  if (this.state === 'held' && !this.expiresAt) {
    this.invalidate('expiresAt', 'is required for held nights')
  }
})

export const RoomNight = mongoose.model('RoomNight', schema)
