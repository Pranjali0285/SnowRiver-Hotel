import { AppError } from '../errors.js'
import { toAuthContext } from '../auth/verifyToken.js'

// createAuth({ verifyToken, ensureUser }) returns the two middleware the routes use:
// requireAuth (signed in, and the user record exists) and requireAdmin (signed in as an admin).
export function createAuth({ verifyToken, ensureUser }) {
  async function requireAuth(req, _res, next) {
    const match = /^Bearer (\S+)$/i.exec(req.get('authorization') ?? '')
    if (!match) throw new AppError('UNAUTHENTICATED', 'Please sign in to continue.')

    let claims
    try {
      claims = await verifyToken(match[1])
    } catch {
      throw new AppError('UNAUTHENTICATED', 'Your session is not valid. Please sign in again.')
    }
    if (!claims?.sub) {
      throw new AppError('UNAUTHENTICATED', 'Your session is not valid. Please sign in again.')
    }

    req.auth = toAuthContext(claims)
    req.user = await ensureUser(req.auth)
    next()
  }

  function requireAdmin(req, _res, next) {
    if (!req.auth) throw new AppError('UNAUTHENTICATED', 'Please sign in to continue.')
    if (req.auth.role !== 'admin') {
      throw new AppError('FORBIDDEN', 'You do not have access to this area.')
    }
    next()
  }

  return { requireAuth, requireAdmin }
}
