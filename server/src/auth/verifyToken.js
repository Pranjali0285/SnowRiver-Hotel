import { verifyToken } from '@clerk/backend'

// Checks a Clerk session token: signature, expiry, and that it was issued to our own site
// (authorizedParties). It throws when the token is not valid.
export function createTokenVerifier(env) {
  return (token) =>
    verifyToken(token, {
      secretKey: env.CLERK_SECRET_KEY,
      jwtKey: env.CLERK_JWT_KEY,
      authorizedParties: [env.CLIENT_ORIGIN],
    })
}

// The admin role is read from the token, never stored in our database (specification, section 11).
// It needs the session token to carry the claims described in docs/clerk-setup.md.
export function toAuthContext(claims) {
  return {
    clerkUserId: claims.sub,
    role: claims.metadata?.role === 'admin' ? 'admin' : 'guest',
    email: typeof claims.email === 'string' ? claims.email : undefined,
    name: typeof claims.name === 'string' ? claims.name : undefined,
  }
}
