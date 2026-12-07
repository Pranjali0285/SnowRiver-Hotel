import mongoose from 'mongoose'
import { dateString, paise, refId, whole } from './helpers.js'

export const BOOKING_STATUSES = [
  'pending_payment',
  'confirmed',
  'completed',
  'cancelled',
  'expired',
]
export const REFUND_STATUSES = [
  'none',
  'pending',
  'processed',
  'failed',
  'manual_due',
  'manual_done',
]

// Rooms and prices are copied in as a snapshot, so later price changes never alter a booking (BR-4).
const roomLine = new mongoose.Schema(
  {
    room: refId('Room', { required: true }),
    roomNumber: { type: String, required: true },
    roomType: refId('RoomType', { required: true }),
    roomTypeName: { type: String, required: true },
    guests: whole({ required: true, min: 1 }),
    nightlyPrices: [
      { _id: false, date: dateString({ required: true }), pricePaise: paise({ required: true }) },
    ],
    subtotalPaise: paise({ required: true }),
  },
  { _id: false },
)

const schema = new mongoose.Schema(
  {
    reference: { type: String, required: true, unique: true, trim: true }, // for example SR-AB12CD
    user: refId('User', { required: true }),
    source: { type: String, enum: ['web', 'admin'], default: 'web', required: true },
    status: { type: String, enum: BOOKING_STATUSES, default: 'pending_payment', required: true },
    checkIn: dateString({ required: true }),
    checkOut: dateString({ required: true }),
    nights: whole({ required: true, min: 1 }),
    guest: {
      name: { type: String, required: true, trim: true },
      phone: { type: String, required: true, trim: true },
      email: { type: String, required: true, trim: true, lowercase: true },
      specialRequests: { type: String, trim: true },
    },
    rooms: { type: [roomLine], validate: [(v) => v.length > 0, 'at least one room is required'] },
    subtotalPaise: paise({ required: true }),
    taxRateBp: whole({ required: true, min: 0 }), // basis points: 1200 = 12%
    taxPaise: paise({ required: true }),
    totalPaise: paise({ required: true }),
    holdExpiresAt: Date,
    payment: {
      mode: { type: String, enum: ['razorpay', 'cash', 'upi_offline'] },
      status: { type: String, enum: ['unpaid', 'paid'], default: 'unpaid' },
      razorpayOrderId: String,
      razorpayPaymentId: String,
      amountPaise: paise(),
      paidAt: Date,
    },
    cancellation: {
      cancelledAt: Date,
      cancelledBy: { type: String, enum: ['guest', 'admin'] },
      hoursBeforeCheckIn: Number,
      refundPercent: { type: Number, min: 0, max: 100 },
      refundPaise: paise(),
      refundStatus: { type: String, enum: REFUND_STATUSES, default: 'none' },
      razorpayRefundId: String,
    },
    createdBy: refId('User'), // the admin who made a manual booking
  },
  { timestamps: true },
)
schema.index({ user: 1, createdAt: -1 })
schema.index({ status: 1, holdExpiresAt: 1 })
schema.index({ checkIn: 1 })
schema.index({ 'payment.razorpayOrderId': 1 }, { unique: true, sparse: true })
schema.index({ 'payment.razorpayPaymentId': 1 }, { unique: true, sparse: true })

schema.pre('validate', function () {
  if (this.checkIn && this.checkOut && this.checkOut <= this.checkIn) {
    this.invalidate('checkOut', 'must be after checkIn')
  }
})

export const Booking = mongoose.model('Booking', schema)
