import { describe, it, expect } from 'vitest'
import { generateKeyPairSync, createSign } from 'node:crypto'
import { createTokenVerifier, toAuthContext } from '../../src/auth/verifyToken.js'

// Tokens are signed here with a throw-away key, in the same shape Clerk uses, and checked with the
// matching public key. This tests our wrapper (signature, expiry, authorized party) without a network call.
const { publicKey, privateKey } = generateKeyPairSync('rsa', { modulusLength: 2048 })
const SITE = 'http://localhost:5173'
const verify = createTokenVerifier({
  CLERK_SECRET_KEY: 'sk_test_dummy',
  CLERK_JWT_KEY: publicKey.export({ type: 'spki', format: 'pem' }),
  CLIENT_ORIGIN: SITE,
})

const b64 = (value) => Buffer.from(JSON.stringify(value)).toString('base64url')
function makeToken(claims, key = privateKey) {
  const head = b64({ alg: 'RS256', typ: 'JWT', kid: 'ins_test', cat: 'cl_B7d4PD111AAA' })
  const body = b64(claims)
  const signature = createSign('RSA-SHA256')
    .update(`${head}.${body}`)
    .sign(key)
    .toString('base64url')
  return `${head}.${body}.${signature}`
}
const now = Math.floor(Date.now() / 1000)
const goodClaims = {
  sub: 'user_1',
  sid: 'sess_1',
  iss: 'https://example.clerk.accounts.dev',
  iat: now - 5,
  nbf: now - 5,
  exp: now + 60,
  azp: SITE,
  metadata: { role: 'admin' },
  email: 'a@example.com',
  name: 'A B',
}

describe('T07 Clerk token check', () => {
  it('accepts a good token and returns its claims', async () => {
    const claims = await verify(makeToken(goodClaims))
    expect(claims.sub).toBe('user_1')
    expect(toAuthContext(claims)).toEqual({
      clerkUserId: 'user_1',
      role: 'admin',
      email: 'a@example.com',
      name: 'A B',
    })
  })

  it('rejects a token issued to another website', async () => {
    await expect(
      verify(makeToken({ ...goodClaims, azp: 'https://evil.example' })),
    ).rejects.toThrow()
  })

  it('rejects an expired token', async () => {
    const old = { ...goodClaims, iat: now - 700, nbf: now - 700, exp: now - 600 }
    await expect(verify(makeToken(old))).rejects.toThrow()
  })

  it('rejects a token signed with a different key', async () => {
    const other = generateKeyPairSync('rsa', { modulusLength: 2048 })
    await expect(verify(makeToken(goodClaims, other.privateKey))).rejects.toThrow()
  })

  it('rejects a token whose contents were changed after signing', async () => {
    const [head, , signature] = makeToken(goodClaims).split('.')
    const forged = `${head}.${b64({ ...goodClaims, sub: 'user_someone_else' })}.${signature}`
    await expect(verify(forged)).rejects.toThrow()
  })

  it('rejects garbage', async () => {
    await expect(verify('not.a.jwt')).rejects.toThrow()
  })

  it('treats a missing or other role as a guest', () => {
    expect(toAuthContext({ sub: 'u' }).role).toBe('guest')
    expect(toAuthContext({ sub: 'u', metadata: { role: 'staff' } }).role).toBe('guest')
    expect(toAuthContext({ sub: 'u', email: 5 }).email).toBeUndefined()
  })
})
