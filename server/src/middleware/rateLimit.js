import rateLimit from 'express-rate-limit'
import { AppError } from '../errors.js'

const handler = (_req, _res, next) =>
  next(new AppError('RATE_LIMITED', 'Too many requests. Please try again shortly.'))

export function createLimiter({ windowMs, limit }) {
  return rateLimit({ windowMs, limit, standardHeaders: 'draft-7', legacyHeaders: false, handler })
}

// Applied to every route.
export const globalLimiter = () => createLimiter({ windowMs: 60_000, limit: 300 })
// For sensitive routes such as booking creation (used from T17 onward).
export const strictLimiter = () => createLimiter({ windowMs: 60_000, limit: 20 })
