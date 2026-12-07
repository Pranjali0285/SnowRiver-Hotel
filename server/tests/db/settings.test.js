import { describe, it, expect } from 'vitest'
import request from 'supertest'
import { useTestDb } from '../helpers/testDb.js'
import { createApp } from '../../src/app.js'
import { loadEnv } from '../../src/config/env.js'
import { registerRoutes } from '../../src/routes/index.js'
import { Settings } from '../../src/models/index.js'
import { getSettings } from '../../src/services/settings.js'

useTestDb()

const env = loadEnv({
  NODE_ENV: 'test',
  CLIENT_ORIGIN: 'http://localhost:5173',
  MONGODB_URI: 'mongodb://localhost:27017/snow-river-test',
  CLERK_SECRET_KEY: 'sk_test_dummy',
  LOG_LEVEL: 'silent',
})

describe('T06 settings module with a database', () => {
  it('creates the settings once, with the defaults', async () => {
    const first = await getSettings()
    const second = await getSettings()
    expect(second.id).toBe(first.id)
    expect(await Settings.countDocuments()).toBe(1)
    expect(first.holdMinutes).toBe(10)
    expect(first.maxNights).toBe(30)
  })

  it('still creates only one document when many requests arrive at the same time', async () => {
    const results = await Promise.all(Array.from({ length: 10 }, () => getSettings()))
    expect(await Settings.countDocuments()).toBe(1)
    expect(new Set(results.map((r) => r.id)).size).toBe(1)
  })

  it('serves the saved values on GET /api/v1/settings/public without private fields', async () => {
    const settings = await getSettings()
    settings.mealsNote = 'Meals are available at an extra charge.'
    settings.taxRateBp = 1200
    await settings.save()

    const app = createApp(env, { routes: registerRoutes })
    const res = await request(app).get('/api/v1/settings/public')
    expect(res.status).toBe(200)
    expect(res.body.mealsNote).toBe('Meals are available at an extra charge.')
    expect(res.body.taxRateBp).toBe(1200)
    expect(res.body).not.toHaveProperty('holdMinutes')
    expect(res.body).not.toHaveProperty('key')
  })
})
