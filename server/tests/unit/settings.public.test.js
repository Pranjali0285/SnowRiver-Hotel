import { describe, it, expect } from 'vitest'
import request from 'supertest'
import { createApp } from '../../src/app.js'
import { loadEnv } from '../../src/config/env.js'
import { registerRoutes } from '../../src/routes/index.js'
import { Settings } from '../../src/models/index.js'
import { toPublicSettings, PUBLIC_FIELDS } from '../../src/services/settings.js'

const env = loadEnv({
  NODE_ENV: 'test',
  CLIENT_ORIGIN: 'http://localhost:5173',
  MONGODB_URI: 'mongodb://localhost:27017/snow-river-test',
  CLERK_SECRET_KEY: 'sk_test_dummy',
  LOG_LEVEL: 'silent',
})

const PRIVATE_FIELDS = [
  'key',
  '_id',
  '__v',
  'createdAt',
  'updatedAt',
  'holdMinutes',
  'maxAdvanceDays',
  'maxNights',
]

describe('T06 public settings', () => {
  it('keeps only the public fields from a plain object', () => {
    const input = Object.fromEntries([...PUBLIC_FIELDS, ...PRIVATE_FIELDS].map((f) => [f, 'x']))
    const output = toPublicSettings(input)
    expect(Object.keys(output).sort()).toEqual([...PUBLIC_FIELDS].sort())
  })

  it('leaves out fields that are not set', () => {
    expect(toPublicSettings({ mealsNote: 'Meals are available at an extra charge.' })).toEqual({
      mealsNote: 'Meals are available at an extra charge.',
    })
    expect(toPublicSettings(undefined)).toEqual({})
  })

  it('exposes no private field from a real settings document, and keeps the defaults', () => {
    const doc = new Settings({ taxRateBp: 1200, contact: { phone: '123' } })
    const output = toPublicSettings(doc)
    for (const field of PRIVATE_FIELDS) expect(output).not.toHaveProperty(field)
    expect(output.taxRateBp).toBe(1200)
    expect(output.checkInTime).toBe('14:00')
    expect(output.checkOutTime).toBe('11:00')
    expect(output.refundTiers.map((t) => [t.minHoursBefore, t.percent])).toEqual([
      [24, 100],
      [0, 0],
    ])
  })

  it('serves GET /api/v1/settings/public', async () => {
    const fake = new Settings({ mealsNote: 'Meals are available at an extra charge.' })
    const app = createApp(env, {
      routes: (a, e) => registerRoutes(a, e, { settings: { getSettings: async () => fake } }),
    })
    const res = await request(app).get('/api/v1/settings/public')
    expect(res.status).toBe(200)
    expect(res.body.mealsNote).toBe('Meals are available at an extra charge.')
    expect(res.body).not.toHaveProperty('holdMinutes')
    expect(res.body).not.toHaveProperty('_id')
    const missing = await request(app).get('/api/v1/nothing')
    expect(missing.status).toBe(404)
    expect(missing.body.error.code).toBe('NOT_FOUND')
  })
})
