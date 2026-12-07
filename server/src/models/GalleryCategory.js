import mongoose from 'mongoose'

const schema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, trim: true, lowercase: true },
    order: { type: Number, default: 0 },
  },
  { timestamps: true },
)

export const GalleryCategory = mongoose.model('GalleryCategory', schema)
