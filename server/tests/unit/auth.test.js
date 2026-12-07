import { describe, it, expect, vi, beforeEach } from 'vitest'
import request from 'supertest'
import { createApp } from '../../src/app.js'
import { loadEnv } from '../../src/config/env.js'
import { registerRoutes } from '../../src/routes/index.js'

const env = loadEnv({
  NODE_ENV: 'test',
  CLIENT_ORIGIN: 'http://localhost:5173',
  MONGODB_URI: 'mongodb://localhost:27017/snow-river-test',
  CLERK_SECRET_KEY: 'sk_test_dummy',
  LOG_LEVEL: 'silent',
})

// Stand-ins for Clerk and the database, so these tests need neither.
const claimsByToken = {
  'guest-token': { sub: 'user_guest', email: 'guest@example.com', name: 'Guest One' },
  'admin-token': {
    sub: 'user_admin',
    metadata: { role: 'admin' },
    email: 'admin@example.com',
    name: 'Admin',
  },
  'viewer-token': { sub: 'user_viewer', metadata: { role: 'viewer' } },
  'no-sub-token': { email: 'x@example.com' },
}
const verifyToken = vi.fn(async (token) => {
  const claims = claimsByToken[token]
  if (!claims) throw new Error('bad token')
  return claims
})
const ensureUser = vi.fn(async (auth) => ({
  id: `id_${auth.clerkUserId}`,
  email: auth.email,
  name: auth.name,
}))
const updateProfile = vi.fn(async (user, fields) => ({ ...user, ...fields }))

const app = createApp(env, {
  routes: (a, e) =>
    registerRoutes(a, e, { auth: { verifyToken }, users: { ensureUser, updateProfile } }),
})
const bearer = (token) => ({ Authorization: `Bearer ${token}` })

beforeEach(() => vi.clearAllMocks())

describe('T07 requireAuth', () => {
  it('rejects a request with no token (401)', async () => {
    const res = await request(app).get('/api/v1/me')
    expect(res.status).toBe(401)
    expect(res.body.error.code).toBe('UNAUTHENTICATED')
    expect(verifyToken).not.toHaveBeenCalled()
  })

  it('rejects a header that is not a Bearer token', async () => {
    for (const header of ['Token guest-token', 'Bearer', 'guest-token', 'Bearer a b']) {
      const res = await request(app).get('/api/v1/me').set('Authorization', header)
      expect(res.status, header).toBe(401)
    }
  })

  it('rejects a token that does not verify, without saying why', async () => {
    const res = await request(app).get('/api/v1/me').set(bearer('forged-token'))
    expect(res.status).toBe(401)
    expect(res.body.error.code).toBe('UNAUTHENTICATED')
    expect(res.text).not.toContain('bad token')
    expect(ensureUser).not.toHaveBeenCalled()
  })

  it('rejects a verified token that has no user ID', async () => {
    const res = await request(app).get('/api/v1/me').set(bearer('no-sub-token'))
    expect(res.status).toBe(401)
  })

  it('passes only the token itself to the check, and the user details to ensureUser', async () => {
    await request(app).get('/api/v1/me').set(bearer('guest-token'))
    expect(verifyToken).toHaveBeenCalledWith('guest-token')
    expect(ensureUser).toHaveBeenCalledTimes(1)
    expect(ensureUser).toHaveBeenCalledWith({
      clerkUserId: 'user_guest',
      role: 'guest',
      email: 'guest@example.com',
      name: 'Guest One',
    })
  })
})

describe('T07 GET and PATCH /me', () => {
  it('returns the signed-in guest, with the role from the token', async () => {
    const res = await request(app).get('/api/v1/me').set(bearer('guest-token'))
    expect(res.status).toBe(200)
    expect(res.body).toMatchObject({
      id: 'id_user_guest',
      email: 'guest@example.com',
      role: 'guest',
    })
    const admin = await request(app).get('/api/v1/me').set(bearer('admin-token'))
    expect(admin.body.role).toBe('admin')
  })

  it('treats any role other than admin as a guest', async () => {
    const res = await request(app).get('/api/v1/me').set(bearer('viewer-token'))
    expect(res.body.role).toBe('guest')
  })

  it('updates name and phone', async () => {
    const res = await request(app)
      .patch('/api/v1/me')
      .set(bearer('guest-token'))
      .send({ name: '  Asha Rao ', phone: '+91 98765 43210' })
    expect(res.status).toBe(200)
    expect(updateProfile).toHaveBeenCalledTimes(1)
    expect(updateProfile.mock.calls[0][1]).toEqual({ name: 'Asha Rao', phone: '+91 98765 43210' })
    expect(res.body.name).toBe('Asha Rao')
  })

  it('rejects an empty body, unknown fields (such as email) and a bad phone number', async () => {
    const send = (body) => request(app).patch('/api/v1/me').set(bearer('guest-token')).send(body)
    for (const body of [{}, { email: 'new@example.com' }, { phone: 'call me' }, { name: '' }]) {
      const res = await send(body)
      expect(res.status, JSON.stringify(body)).toBe(422)
      expect(res.body.error.code).toBe('VALIDATION_ERROR')
    }
    expect(updateProfile).not.toHaveBeenCalled()
  })

  it('checks sign-in before looking at the body', async () => {
    const res = await request(app).patch('/api/v1/me').send({})
    expect(res.status).toBe(401)
  })
})

describe('T08 admin access', () => {
  it('gives an admin 200', async () => {
    const res = await request(app).get('/api/v1/admin/ping').set(bearer('admin-token'))
    expect(res.status).toBe(200)
    expect(res.body).toEqual({ ok: true, role: 'admin' })
  })

  it('gives a normal user 403', async () => {
    for (const token of ['guest-token', 'viewer-token']) {
      const res = await request(app).get('/api/v1/admin/ping').set(bearer(token))
      expect(res.status, token).toBe(403)
      expect(res.body.error.code).toBe('FORBIDDEN')
    }
  })

  it('gives no token 401, not 403', async () => {
    const res = await request(app).get('/api/v1/admin/ping')
    expect(res.status).toBe(401)
  })

  it('protects routes added later under /admin', async () => {
    const res = await request(app).get('/api/v1/admin/anything').set(bearer('guest-token'))
    expect(res.status).toBe(403)
  })
})
