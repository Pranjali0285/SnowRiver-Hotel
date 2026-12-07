import { randomUUID } from 'node:crypto'

const VALID_ID = /^[A-Za-z0-9_-]{8,64}$/

// Gives every request an ID, returned in the X-Request-Id header and in every error body,
// and used in the logs so one request can be followed from end to end.
export function requestId(req, res, next) {
  const incoming = req.get('x-request-id')
  req.id = incoming && VALID_ID.test(incoming) ? incoming : randomUUID()
  res.setHeader('X-Request-Id', req.id)
  next()
}
