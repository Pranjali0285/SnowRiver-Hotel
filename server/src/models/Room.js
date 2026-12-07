import mongoose from 'mongoose'
import { refId } from './helpers.js'

const schema = new mongoose.Schema(
  {
    roomNumber: { type: String, required: true, unique: true, trim: true },
    roomType: refId('RoomType', { required: true, index: true }),
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true },
)

export const Room = mongoose.model('Room', schema)
