import { AppError } from '../errors.js'

export function notFound(req, _res, next) {
  next(new AppError('NOT_FOUND', `No route for ${req.method} ${req.path}`))
}

// Turns every failure into the documented shape: { error: { code, message, details, requestId } }.
// Unexpected errors are logged in full but only a generic message goes to the client.
export function errorHandler() {
  return (err, req, res, next) => {
    if (res.headersSent) return next(err)

    let appError
    if (err instanceof AppError) {
      appError = err
    } else if (err?.type === 'entity.parse.failed') {
      appError = new AppError('VALIDATION_ERROR', 'Request body is not valid JSON.')
    } else if (err?.type === 'entity.too.large') {
      appError = new AppError('VALIDATION_ERROR', 'Request body is too large.')
    } else {
      req.log?.error({ err }, 'Unhandled error')
      appError = new AppError('INTERNAL', 'Something went wrong on our side.')
    }

    res.status(appError.status).json({
      error: {
        code: appError.code,
        message: appError.message,
        details: appError.details ?? null,
        requestId: req.id,
      },
    })
  }
}
