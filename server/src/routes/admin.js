import { Router } from 'express'

// Everything under /api/v1/admin needs an admin. Later tasks add their admin routes here.
export function createAdminRouter({ auth }) {
  const router = Router()
  router.use(auth.requireAuth, auth.requireAdmin)

  // A simple route to confirm admin access works (T08).
  router.get('/ping', (_req, res) => {
    res.json({ ok: true, role: 'admin' })
  })

  return router
}
