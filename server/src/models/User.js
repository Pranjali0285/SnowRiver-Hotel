import mongoose from 'mongoose'

// Created on the first authenticated request. The role is not stored: it comes from the Clerk token.
const schema = new mongoose.Schema(
  {
    clerkUserId: { type: String, required: true, unique: true, trim: true },
    email: { type: String, trim: true, lowercase: true },
    name: { type: String, trim: true },
    phone: { type: String, trim: true },
  },
  { timestamps: true },
)

export const User = mongoose.model('User', schema)
