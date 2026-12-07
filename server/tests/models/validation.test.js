import { describe, it, expect } from 'vitest'
import mongoose from 'mongoose'
import {
  allModels,
  RoomType,
  PriceRule,
  RoomNight,
  Block,
  Booking,
  Settings,
} from '../../src/models/index.js'
import { EXPECTED_INDEXES } from '../helpers/expectedIndexes.js'

const id = () => new mongoose.Types.ObjectId()
// Uses the asynchronous validate(), which also runs the cross-field checks (validateSync does not).
const invalidFields = async (doc) => {
  try {
    await doc.validate()
    return []
  } catch (err) {
    return Object.keys(err.errors ?? {})
  }
}

const validBooking = (overrides = {}) => ({
  reference: 'SR-AB12CD',
  user: id(),
  checkIn: '2026-12-20',
  checkOut: '2026-12-23',
  nights: 3,
  guest: { name: 'Asha', phone: '9999999999', email: 'Asha@Example.com' },
  rooms: [
    {
      room: id(),
      roomNumber: '101',
      roomType: id(),
      roomTypeName: 'Standard',
      guests: 2,
      nightlyPrices: [{ date: '2026-12-20', pricePaise: 250000 }],
      subtotalPaise: 250000,
    },
  ],
  subtotalPaise: 250000,
  taxRateBp: 1200,
  taxPaise: 30000,
  totalPaise: 280000,
  ...overrides,
})

describe('T05 schemas: indexes declared', () => {
  for (const spec of EXPECTED_INDEXES) {
    it(`${spec.model} has index ${JSON.stringify(spec.keys)}`, () => {
      const model = allModels.find((m) => m.modelName === spec.model)
      const found = model.schema
        .indexes()
        .find(([keys]) => JSON.stringify(keys) === JSON.stringify(spec.keys))
      expect(found, 'index is declared').toBeTruthy()
      if (spec.unique) expect(found[1].unique).toBe(true)
      if (spec.sparse) expect(found[1].sparse).toBe(true)
    })
  }
})

describe('T05 schemas: validation rules', () => {
  it('RoomNight needs the reference that matches its kind', async () => {
    const base = { room: id(), date: '2026-12-20' }
    expect(
      await invalidFields(new RoomNight({ ...base, kind: 'booking', state: 'confirmed' })),
    ).toContain('booking')
    expect(
      await invalidFields(new RoomNight({ ...base, kind: 'booking', booking: id() })),
    ).toContain('state')
    expect(await invalidFields(new RoomNight({ ...base, kind: 'block' }))).toContain('block')
    expect(await invalidFields(new RoomNight({ ...base, kind: 'ical' }))).toContain('feed')
    expect(await invalidFields(new RoomNight({ ...base, kind: 'block', block: id() }))).toEqual([])
  })

  it('a held night must have an expiry time', async () => {
    const base = { room: id(), date: '2026-12-20', kind: 'booking', booking: id() }
    expect(await invalidFields(new RoomNight({ ...base, state: 'held' }))).toContain('expiresAt')
    expect(
      await invalidFields(new RoomNight({ ...base, state: 'held', expiresAt: new Date() })),
    ).toEqual([])
  })

  it('dates must be YYYY-MM-DD', async () => {
    const night = (date) => new RoomNight({ room: id(), date, kind: 'block', block: id() })
    expect(await invalidFields(night('2026-1-5'))).toContain('date')
    expect(await invalidFields(night('20/12/2026'))).toContain('date')
    expect(await invalidFields(night('2026-12-05'))).toEqual([])
  })

  it('money must be a whole number of paise, not negative', async () => {
    const room = (basePricePaise) =>
      new RoomType({ name: 'Standard', slug: 'standard', maxOccupancy: 2, basePricePaise })
    expect(await invalidFields(room(100.5))).toContain('basePricePaise')
    expect(await invalidFields(room(-1))).toContain('basePricePaise')
    expect(await invalidFields(room(250000))).toEqual([])
  })

  it('a room type holds at least one guest', async () => {
    const room = new RoomType({ name: 'S', slug: 's', maxOccupancy: 0, basePricePaise: 1 })
    expect(await invalidFields(room)).toContain('maxOccupancy')
  })

  it('date ranges cannot end before they start', async () => {
    const rule = (startDate, endDate) =>
      new PriceRule({ roomType: id(), startDate, endDate, pricePaise: 300000 })
    expect(await invalidFields(rule('2026-12-20', '2026-12-10'))).toContain('endDate')
    expect(await invalidFields(rule('2026-12-20', '2026-12-20'))).toEqual([])
    const block = new Block({ room: id(), startDate: '2026-12-20', endDate: '2026-12-19' })
    expect(await invalidFields(block)).toContain('endDate')
  })

  it('a valid booking passes, with the right defaults', async () => {
    const booking = new Booking(validBooking())
    expect(await invalidFields(booking)).toEqual([])
    expect(booking.status).toBe('pending_payment')
    expect(booking.source).toBe('web')
    expect(booking.payment.status).toBe('unpaid')
    expect(booking.cancellation.refundStatus).toBe('none')
    expect(booking.guest.email).toBe('asha@example.com')
  })

  it('a booking must end after it starts and have rooms', async () => {
    expect(await invalidFields(new Booking(validBooking({ checkOut: '2026-12-20' })))).toContain(
      'checkOut',
    )
    expect(await invalidFields(new Booking(validBooking({ rooms: [] })))).toContain('rooms')
  })

  it('a booking rejects unknown statuses and impossible refund values', async () => {
    expect(await invalidFields(new Booking(validBooking({ status: 'paid' })))).toContain('status')
    const over = validBooking({ cancellation: { refundPercent: 101 } })
    expect(await invalidFields(new Booking(over))).toContain('cancellation.refundPercent')
    const odd = validBooking({ cancellation: { refundStatus: 'maybe' } })
    expect(await invalidFields(new Booking(odd))).toContain('cancellation.refundStatus')
  })

  it('settings start with the specified defaults and no tax rate', async () => {
    const s = new Settings()
    expect(s.key).toBe('main')
    expect(s.holdMinutes).toBe(10)
    expect(s.checkInTime).toBe('14:00')
    expect(s.checkOutTime).toBe('11:00')
    expect(s.maxAdvanceDays).toBe(365)
    expect(s.maxNights).toBe(30)
    expect(s.refundTiers.map((t) => [t.minHoursBefore, t.percent])).toEqual([
      [24, 100],
      [0, 0],
    ])
    expect(s.taxRateBp).toBeUndefined()
    expect(await invalidFields(new Settings({ checkInTime: '25:99' }))).toContain('checkInTime')
  })
})
