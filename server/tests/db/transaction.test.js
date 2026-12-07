import { describe, it, expect, beforeAll, afterEach } from 'vitest'
import mongoose from 'mongoose'
import { useTestDb } from '../helpers/testDb.js'

// T02: the test database is a real MongoDB replica set, so transactions work as they do on Atlas.
const Scratch = mongoose.model('Scratch', new mongoose.Schema({ name: String }))

useTestDb()

beforeAll(async () => {
  await Scratch.createCollection()
})

afterEach(async () => {
  await Scratch.deleteMany({})
})

describe('T02 database connection and transactions', () => {
  it('is connected', () => {
    expect(mongoose.connection.readyState).toBe(1)
  })

  it('commits a transaction', async () => {
    await mongoose.connection.transaction(async (session) => {
      await Scratch.create([{ name: 'a' }, { name: 'b' }], { session, ordered: true })
    })
    expect(await Scratch.countDocuments()).toBe(2)
  })

  it('rolls everything back when a transaction fails', async () => {
    await expect(
      mongoose.connection.transaction(async (session) => {
        await Scratch.create([{ name: 'a' }], { session })
        throw new Error('something failed halfway')
      }),
    ).rejects.toThrow('something failed halfway')
    expect(await Scratch.countDocuments()).toBe(0)
  })
})
