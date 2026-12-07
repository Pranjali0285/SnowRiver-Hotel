import { AppError } from '../errors.js'

// validate({ params, query, body }) checks each part with a zod schema.
// Use z.strictObject(...) so unknown fields are rejected, as the specification requires.
// Checked values are placed on req.valid (Express 5 does not allow replacing req.query).
export function validate(schemas) {
  return (req, _res, next) => {
    const details = []
    req.valid = {}
    for (const part of ['params', 'query', 'body']) {
      const schema = schemas[part]
      if (!schema) continue
      const result = schema.safeParse(req[part] ?? {})
      if (result.success) {
        req.valid[part] = result.data
      } else {
        for (const issue of result.error.issues) {
          details.push({ field: [part, ...issue.path].join('.'), message: issue.message })
        }
      }
    }
    if (details.length) {
      return next(new AppError('VALIDATION_ERROR', 'Some fields are missing or invalid.', details))
    }
    next()
  }
}
