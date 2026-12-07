import { Settings } from '../models/index.js'

// The fields visitors are allowed to see (specification, section 15: GET /settings/public).
// Everything else (hold time, booking window, limits, internal IDs) stays private.
export const PUBLIC_FIELDS = [
  'contact',
  'location',
  'propertyInfo',
  'mealsNote',
  'checkInTime',
  'checkOutTime',
  'taxRateBp',
  'refundTiers',
  'listings',
]

// Returns the single settings document, creating it with the default values the first time.
export async function getSettings() {
  const existing = await Settings.findOne({ key: 'main' })
  if (existing) return existing
  try {
    return await Settings.create({})
  } catch (err) {
    // Two requests created it at the same moment: the unique key let only one win. Use that one.
    if (err?.code === 11000) return Settings.findOne({ key: 'main' })
    throw err
  }
}

export function toPublicSettings(doc) {
  const source = typeof doc?.toObject === 'function' ? doc.toObject() : (doc ?? {})
  const result = {}
  for (const field of PUBLIC_FIELDS) {
    if (source[field] !== undefined) result[field] = source[field]
  }
  return result
}
