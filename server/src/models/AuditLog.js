import mongoose from 'mongoose'

const schema = new mongoose.Schema({
  actorClerkId: { type: String, required: true },
  action: { type: String, required: true },
  entityType: String,
  entityId: String,
  summary: String,
  at: { type: Date, default: Date.now },
})
schema.index({ entityType: 1, entityId: 1 })
schema.index({ at: -1 })

export const AuditLog = mongoose.model('AuditLog', schema)
