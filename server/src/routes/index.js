import { Router } from 'express'
import { createTokenVerifier } from '../auth/verifyToken.js'
import { createAuth } from '../middleware/auth.js'
import { ensureUser, updateProfile } from '../services/users.js'
import { createSettingsRouter } from './settings.js'
import { createMeRouter } from './me.js'
import { createAdminRouter } from './admin.js'

// Mounts every API route under /api/v1. Later tasks add their routers here.
// `deps` lets tests replace the Clerk check, the user services or the settings service.
export function registerRoutes(app, env, deps = {}) {
  const verifyToken = deps.auth?.verifyToken ?? createTokenVerifier(env)
  const users = { ensureUser, updateProfile, ...deps.users }
  const auth = createAuth({ verifyToken, ensureUser: users.ensureUser })

  const api = Router()
  api.use(createSettingsRouter(deps.settings))
  api.use(createMeRouter({ auth, users }))
  api.use('/admin', createAdminRouter({ auth }))
  app.use('/api/v1', api)
}
