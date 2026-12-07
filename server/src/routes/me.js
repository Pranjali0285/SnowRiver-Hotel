import { Router } from 'express'
import { z } from 'zod'
import { validate } from '../middleware/validate.js'
import { toMe } from '../services/users.js'

const profileSchema = z
  .strictObject({
    name: z.string().trim().min(1).max(100).optional(),
    phone: z
      .string()
      .trim()
      .regex(/^\+?[\d\s-]{7,20}$/, 'must be a phone number')
      .optional(),
  })
  .refine((body) => Object.keys(body).length > 0, 'at least one field is required')

export function createMeRouter({ auth, users }) {
  const router = Router()

  // GET /api/v1/me (FR-4)
  router.get('/me', auth.requireAuth, (req, res) => {
    res.json(toMe(req.user, req.auth.role))
  })

  // PATCH /api/v1/me: the guest can change their own name and phone (FR-7). The email comes from Clerk.
  router.patch('/me', auth.requireAuth, validate({ body: profileSchema }), async (req, res) => {
    const user = await users.updateProfile(req.user, req.valid.body)
    res.json(toMe(user, req.auth.role))
  })

  return router
}
