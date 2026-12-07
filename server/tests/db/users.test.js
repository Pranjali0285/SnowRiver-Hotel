import { describe, it, expect } from 'vitest'
import request from 'supertest'
import { useTestDb } from '../helpers/testDb.js'
import { createApp } from '../../src/app.js'
import { loadEnv } from '../../src/config/env.js'
import { registerRoutes } from '../../src/routes/index.js'
import { User } from '../../src/models/index.js'
import { ensureUser } from '../../src/services/users.js'

useTestDb()

const env = loadEnv({
  NODE_ENV: 'test',
  CLIENT_ORIGIN: 'http://localhost:5173',
  MONGODB_URI: 'mongodb://localhost:27017/snow-river-test',
  CLERK_SECRET_KEY: 'sk_test_dummy',
  LOG_LEVEL: 'silent',
})

const claimsByToken = {
  'guest-token': { sub: 'user_guest', email: 'Guest@Example.com', name: 'Guest One' },
  'admin-token': { sub: 'user_admin', metadata: { role: 'admin' }, email: 'admin@example.com' },
}
const verifyToken = async (token) => {
  if (!claimsByToken[token]) throw new Error('bad token')
  return claimsByToken[token]
}
// Real database services, fake Clerk.
const app = createApp(env, {
  routes: (a, e) => registerRoutes(a, e, { auth: { verifyToken } }),
})
const bearer = (token) => ({ Authorization: `Bearer ${token}` })

describe('T07 user records', () => {
  it('creates the user on the first request, and only once', async () => {
    await request(app).get('/api/v1/me').set(bearer('guest-token')).expect(200)
    await request(app).get('/api/v1/me').set(bearer('guest-token')).expect(200)
    expect(await User.countDocuments()).toBe(1)
    const user = await User.findOne({ clerkUserId: 'user_guest' })
    expect(user.email).toBe('guest@example.com')
    expect(user.name).toBe('Guest One')
  })

  it('still creates one record when many first requests arrive at once', async () => {
    const auth = { clerkUserId: 'user_race', email: 'race@example.com', name: 'Racer' }
    const users = await Promise.all(Array.from({ length: 10 }, () => ensureUser(auth)))
    expect(await User.countDocuments()).toBe(1)
    expect(new Set(users.map((u) => u.id)).size).toBe(1)
  })

  it('keeps the email in step with Clerk but leaves a name the guest set', async () => {
    await ensureUser({ clerkUserId: 'user_x', email: 'old@example.com', name: 'From Clerk' })
    await User.updateOne({ clerkUserId: 'user_x' }, { name: 'Chosen Name' })
    const user = await ensureUser({
      clerkUserId: 'user_x',
      email: 'new@example.com',
      name: 'Other',
    })
    expect(user.email).toBe('new@example.com')
    expect(user.name).toBe('Chosen Name')
  })

  it('saves name and phone from PATCH /me, and ignores the role for storage', async () => {
    const res = await request(app)
      .patch('/api/v1/me')
      .set(bearer('admin-token'))
      .send({ name: 'Owner', phone: '+91 98765 43210' })
    expect(res.status).toBe(200)
    expect(res.body.role).toBe('admin')
    const saved = await User.findOne({ clerkUserId: 'user_admin' }).lean()
    expect(saved.name).toBe('Owner')
    expect(saved.phone).toBe('+91 98765 43210')
    expect(saved).not.toHaveProperty('role')
  })

  it('lets an admin reach the admin route and keeps a guest out', async () => {
    await request(app).get('/api/v1/admin/ping').set(bearer('admin-token')).expect(200)
    await request(app).get('/api/v1/admin/ping').set(bearer('guest-token')).expect(403)
  })
})
