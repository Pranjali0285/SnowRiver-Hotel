import { Router } from 'express'
import { getSettings as realGetSettings, toPublicSettings } from '../services/settings.js'

// `getSettings` can be replaced, which lets the tests run without a database.
export function createSettingsRouter({ getSettings = realGetSettings } = {}) {
  const router = Router()

  // GET /api/v1/settings/public (FR-1, FR-14, FR-29 to FR-31)
  router.get('/settings/public', async (_req, res) => {
    res.json(toPublicSettings(await getSettings()))
  })

  return router
}
