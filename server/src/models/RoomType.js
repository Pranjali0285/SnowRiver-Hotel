import mongoose from 'mongoose'
import { paise, whole } from './helpers.js'

const schema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, trim: true, lowercase: true },
    description: { type: String, trim: true },
    maxOccupancy: whole({ required: true, min: 1 }),
    amenities: [{ type: String, trim: true }],
    photos: [
      {
        _id: false,
        url: { type: String, required: true },
        alt: { type: String, trim: true },
        order: { type: Number, default: 0 },
      },
    ],
    basePricePaise: paise({ required: true }),
    isActive: { type: Boolean, default: true }, // deactivate instead of deleting
  },
  { timestamps: true },
)

export const RoomType = mongoose.model('RoomType', schema)
