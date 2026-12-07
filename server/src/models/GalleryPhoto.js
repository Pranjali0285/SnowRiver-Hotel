import mongoose from 'mongoose'
import { refId } from './helpers.js'

const schema = new mongoose.Schema(
  {
    category: refId('GalleryCategory', { required: true }),
    url: { type: String, required: true },
    alt: { type: String, trim: true },
    caption: { type: String, trim: true },
    order: { type: Number, default: 0 },
    isCover: { type: Boolean, default: false },
  },
  { timestamps: true },
)
schema.index({ category: 1, order: 1 })

export const GalleryPhoto = mongoose.model('GalleryPhoto', schema)
