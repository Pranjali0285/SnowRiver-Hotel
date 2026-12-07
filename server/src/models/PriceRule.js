import mongoose from 'mongoose'
import { dateString, paise, refId, requireOrderedRange } from './helpers.js'

// Both dates are inclusive. The narrowest range wins; equal width goes to the newest rule (BR-4).
const schema = new mongoose.Schema(
  {
    roomType: refId('RoomType', { required: true }),
    label: { type: String, trim: true },
    startDate: dateString({ required: true }),
    endDate: dateString({ required: true }),
    pricePaise: paise({ required: true }),
  },
  { timestamps: true },
)
schema.index({ roomType: 1, startDate: 1, endDate: 1 })
requireOrderedRange(schema)

export const PriceRule = mongoose.model('PriceRule', schema)
