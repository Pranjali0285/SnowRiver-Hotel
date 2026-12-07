import mongoose from 'mongoose'

export const DATE_RE = /^\d{4}-\d{2}-\d{2}$/

// Stay dates are calendar dates in India time, stored as YYYY-MM-DD text (specification, section 11).
export const dateString = (extra = {}) => ({
  type: String,
  match: [DATE_RE, 'must be a date as YYYY-MM-DD'],
  ...extra,
})

// Money is stored as a whole number of paise (100 paise = 1 rupee).
export const paise = (extra = {}) => ({
  type: Number,
  min: 0,
  validate: { validator: Number.isInteger, message: 'must be a whole number of paise' },
  ...extra,
})

export const refId = (ref, extra = {}) => ({
  type: mongoose.Schema.Types.ObjectId,
  ref,
  ...extra,
})

export const whole = (extra = {}) => ({
  type: Number,
  validate: { validator: Number.isInteger, message: 'must be a whole number' },
  ...extra,
})

// Adds a check that endDate is not before startDate (date text compares correctly as text).
export function requireOrderedRange(schema, startField = 'startDate', endField = 'endDate') {
  schema.pre('validate', function () {
    if (this[startField] && this[endField] && this[endField] < this[startField]) {
      this.invalidate(endField, `must not be before ${startField}`)
    }
  })
}
