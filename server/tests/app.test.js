import { describe, it, expect } from 'vitest'
import request from 'supertest'
import { z } from 'zod'
import { spawnSync } from 'node:child_process'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { createApp } from '../src/app.js'
import { loadEnv, EnvError } from '../src/config/env.js'
import { AppError } from '../src/errors.js'
import { validate } from '../src/middleware/validate.js'
import { createLimiter } from '../src/middleware/rateLimit.js'

const env = loadEnv({
  NODE_ENV: 'test',
  CLIENT_ORIGIN: 'http://localhost:5173',
  MONGODB_URI: 'mongodb://localhost:27017/snow-river-test',
  CLERK_SECRET_KEY: 'sk_test_dummy',
  LOG_LEVEL: 'silent',
})

const echoSchema = {
  body: z.strictObject({ name: z.string().min(1), guests: z.number().int().min(1) }),
}

const app = createApp(env, {
  routes: (a) => {
    a.post('/echo', validate(echoSchema), (req, res) => res.json(req.valid.body))
    a.get('/boom', () => {
      throw new Error('secret internal detail')
    })
    a.get('/app-error', () => {
      throw new AppError('ROOMS_UNAVAILABLE', 'No rooms free', { roomTypes: ['standard'] })
    })
  },
})

describe('T01 scaffold', () => {
  it('answers GET /health', async () => {
    const res = await request(app).get('/health')
    expect(res.status).toBe(200)
    expect(res.body.status).toBe('ok')
  })

  it('stops startup with a clear message when a variable is missing', () => {
    const cwd = mkdtempSync(join(tmpdir(), 'snow-river-'))
    const result = spawnSync(process.execPath, [resolve('src/server.js')], {
      cwd,
      env: { PATH: process.env.PATH },
      encoding: 'utf8',
      timeout: 15000,
    })
    expect(result.status).toBe(1)
    expect(result.stderr).toContain('CLIENT_ORIGIN')
    expect(result.stderr).toContain('.env.example')
  })

  it('env check: names the missing variable and applies defaults', () => {
    expect(() => loadEnv({})).toThrow(EnvError)
    expect(() => loadEnv({})).toThrow(/CLIENT_ORIGIN/)
    expect(() => loadEnv({ CLIENT_ORIGIN: 'not a url' })).toThrow(/full URL/)
    expect(() => loadEnv({ CLIENT_ORIGIN: 'http://localhost:5173' })).toThrow(/MONGODB_URI/)
    expect(() =>
      loadEnv({ CLIENT_ORIGIN: 'http://localhost:5173', MONGODB_URI: 'http://wrong' }),
    ).toThrow(/mongodb/)
    const withDb = {
      CLIENT_ORIGIN: 'http://localhost:5173',
      MONGODB_URI: 'mongodb://localhost:27017/x',
    }
    expect(() => loadEnv(withDb)).toThrow(/CLERK_SECRET_KEY/)
    expect(() => loadEnv({ ...withDb, CLERK_SECRET_KEY: 'pk_wrong' })).toThrow(/sk_/)
    const ok = loadEnv({ ...withDb, CLERK_SECRET_KEY: 'sk_test_x' })
    expect(ok.PORT).toBe(5000)
    expect(ok.NODE_ENV).toBe('development')
  })
})

describe('T04 API plumbing', () => {
  it('returns the documented error shape with a request ID for unknown routes', async () => {
    const res = await request(app).get('/nope')
    expect(res.status).toBe(404)
    expect(res.body.error.code).toBe('NOT_FOUND')
    expect(res.body.error.requestId).toBeTruthy()
    expect(res.headers['x-request-id']).toBe(res.body.error.requestId)
  })

  it('reuses a valid incoming request ID and replaces an invalid one', async () => {
    const good = await request(app).get('/nope').set('X-Request-Id', 'test-request-1234')
    expect(good.body.error.requestId).toBe('test-request-1234')
    const bad = await request(app).get('/nope').set('X-Request-Id', 'bad id!')
    expect(bad.body.error.requestId).not.toBe('bad id!')
  })

  it('maps an AppError to its status, code and details', async () => {
    const res = await request(app).get('/app-error')
    expect(res.status).toBe(409)
    expect(res.body.error).toMatchObject({
      code: 'ROOMS_UNAVAILABLE',
      message: 'No rooms free',
      details: { roomTypes: ['standard'] },
    })
  })

  it('hides details of unexpected errors', async () => {
    const res = await request(app).get('/boom')
    expect(res.status).toBe(500)
    expect(res.body.error.code).toBe('INTERNAL')
    expect(res.text).not.toContain('secret internal detail')
    expect(res.body.error.requestId).toBeTruthy()
  })

  it('accepts a valid body', async () => {
    const res = await request(app).post('/echo').send({ name: 'Asha', guests: 2 })
    expect(res.status).toBe(200)
    expect(res.body).toEqual({ name: 'Asha', guests: 2 })
  })

  it('returns 422 with field details for an invalid body', async () => {
    const res = await request(app).post('/echo').send({ guests: 0 })
    expect(res.status).toBe(422)
    expect(res.body.error.code).toBe('VALIDATION_ERROR')
    const fields = res.body.error.details.map((d) => d.field)
    expect(fields).toContain('body.name')
    expect(fields).toContain('body.guests')
  })

  it('rejects unknown fields', async () => {
    const res = await request(app).post('/echo').send({ name: 'Asha', guests: 2, extra: true })
    expect(res.status).toBe(422)
    expect(JSON.stringify(res.body.error.details)).toContain('extra')
  })

  it('returns 422 for malformed JSON', async () => {
    const res = await request(app)
      .post('/echo')
      .set('Content-Type', 'application/json')
      .send('{bad json')
    expect(res.status).toBe(422)
    expect(res.body.error.code).toBe('VALIDATION_ERROR')
  })

  it('allows only the configured browser origin (CORS)', async () => {
    const allowed = await request(app).get('/health').set('Origin', 'http://localhost:5173')
    expect(allowed.headers['access-control-allow-origin']).toBe('http://localhost:5173')
    const other = await request(app).get('/health').set('Origin', 'https://evil.example')
    expect(other.headers['access-control-allow-origin']).toBeUndefined()
  })

  it('sets secure headers (helmet)', async () => {
    const res = await request(app).get('/health')
    expect(res.headers['x-content-type-options']).toBe('nosniff')
    expect(res.headers['x-powered-by']).toBeUndefined()
  })

  it('rate limits with RATE_LIMITED', async () => {
    const limited = createApp(env, { limiter: createLimiter({ windowMs: 60_000, limit: 2 }) })
    await request(limited).get('/health')
    await request(limited).get('/health')
    const res = await request(limited).get('/health')
    expect(res.status).toBe(429)
    expect(res.body.error.code).toBe('RATE_LIMITED')
  })
})
