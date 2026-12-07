import mongoose from 'mongoose'

// Stored before a webhook is processed, so a repeated event is recognised and ignored.
const schema = new mongoose.Schema({
  provider: { type: String, required: true },
  eventId: { type: String, required: true },
  type: String,
  receivedAt: { type: Date, default: Date.now },
  processedAt: Date,
  outcome: String,
})
schema.index({ provider: 1, eventId: 1 }, { unique: true })

export const WebhookEvent = mongoose.model('WebhookEvent', schema)
