import mongoose from 'mongoose'

// The email outbox: written first, sent and retried by a job, so an email failure never blocks a booking.
const schema = new mongoose.Schema(
  {
    type: { type: String, required: true },
    to: { type: String, required: true },
    subject: String,
    templateData: mongoose.Schema.Types.Mixed,
    status: { type: String, enum: ['pending', 'sent', 'failed'], default: 'pending' },
    attempts: { type: Number, default: 0 },
    lastError: String,
    sendAfter: { type: Date, default: Date.now },
  },
  { timestamps: true },
)
schema.index({ status: 1, sendAfter: 1 })

export const Notification = mongoose.model('Notification', schema)
