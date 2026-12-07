import { Router } from 'express'
import { createSettingsRouter } from './settings.js'

// Mounts every API route under /api/v1. Later tasks add their routers here.
export function registerRoutes(app, deps = {}) {
  const api = Router()
  api.use(createSettingsRouter(deps.settings))
  app.use('/api/v1', api)
}
