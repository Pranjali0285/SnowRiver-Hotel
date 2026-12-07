import { describe, it, expect } from 'vitest'
import mongoose from 'mongoose'
import { useTestDb } from '../helpers/testDb.js'
import { EXPECTED_INDEXES } from '../helpers/expectedIndexes.js'
import { allModels, RoomNight, Settings, Booking } from '../../src/models/index.js'

useTestDb()

const id = () => new mongoose.Types.ObjectId()
const night = (room, date, extra = {}) => ({
  room,
  date,
  kind: 'block',
  block: id(),
  ...extra,
})
const duplicateKey = (err) => err?.code === 11000

const bookingDoc = (overrides = {}) => ({
  reference: `SR-${Math.random().toString(36).slice(2, 8).toUpperCase()}`,
  user: id(),
  checkIn: '2026-12-20',
  checkOut: '2026-12-23',
  nights: 3,
  guest: { name: 'Asha', phone: '9999999999', email: 'asha@example.com' },
  rooms: [
    {
      room: id(),
      roomNumber: '101',
      roomType: id(),
      roomTypeName: 'Standard',
      guests: 2,
      subtotalPaise: 250000,
    },
  ],
  subtotalPaise: 250000,
  taxRateBp: 1200,
  taxPaise: 30000,
  totalPaise: 280000,
  ...overrides,
})

describe('T05 indexes exist in the database', () => {
  it('has every index from the specification', async () => {
    const missing = []
    for (const spec of EXPECTED_INDEXES) {
      const model = allModels.find((m) => m.modelName === spec.model)
      const actual = await model.collection.indexes()
      const found = actual.find((i) => JSON.stringify(i.key) === JSON.stringify(spec.keys))
      const ok =
        found && (!spec.unique || found.unique === true) && (!spec.sparse || found.sparse === true)
      if (!ok) missing.push(`${spec.model} ${JSON.stringify(spec.keys)}`)
    }
    expect(missing).toEqual([])
  })
})

describe('T05 the room and night index prevents double-booking', () => {
  it('rejects the same room and date twice', async () => {
    const room = id()
    await RoomNight.create(night(room, '2026-12-20'))
    await expect(RoomNight.create(night(room, '2026-12-20'))).rejects.toSatisfy(duplicateKey)
  })

  it('allows another date, or another room on the same date', async () => {
    const room = id()
    await RoomNight.create(night(room, '2026-12-20'))
    await RoomNight.create(night(room, '2026-12-21'))
    await RoomNight.create(night(id(), '2026-12-20'))
    expect(await RoomNight.countDocuments()).toBe(3)
  })

  it('undoes a whole multi-night claim when one night is already taken', async () => {
    const room = id()
    await RoomNight.create(night(room, '2026-12-21'))
    await expect(
      mongoose.connection.transaction(async (session) => {
        await RoomNight.create(
          [night(room, '2026-12-20'), night(room, '2026-12-21'), night(room, '2026-12-22')],
          { session, ordered: true },
        )
      }),
    ).rejects.toSatisfy(duplicateKey)
    expect(await RoomNight.countDocuments()).toBe(1) // only the earlier row remains
  })
})

describe('T05 other uniqueness rules', () => {
  it('allows only one settings document', async () => {
    await Settings.create({})
    await expect(Settings.create({})).rejects.toSatisfy(duplicateKey)
  })

  it('keeps booking references unique', async () => {
    const first = bookingDoc({ reference: 'SR-SAME01' })
    await Booking.create(first)
    await expect(Booking.create(bookingDoc({ reference: 'SR-SAME01' }))).rejects.toSatisfy(
      duplicateKey,
    )
  })

  it('treats the Razorpay order ID as unique only when present', async () => {
    await Booking.create(bookingDoc())
    await Booking.create(bookingDoc()) // two with no order ID are fine
    await Booking.create(bookingDoc({ payment: { razorpayOrderId: 'order_1' } }))
    await expect(
      Booking.create(bookingDoc({ payment: { razorpayOrderId: 'order_1' } })),
    ).rejects.toSatisfy(duplicateKey)
  })
})
