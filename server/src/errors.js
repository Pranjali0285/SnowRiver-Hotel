// The error codes and HTTP statuses from section 15 of the specification.
export const ERROR_STATUS = {
  VALIDATION_ERROR: 422,
  UNAUTHENTICATED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  ROOMS_UNAVAILABLE: 409,
  HOLD_EXPIRED: 409,
  INVALID_STATE: 409,
  PAYMENT_VERIFICATION_FAILED: 400,
  RATE_LIMITED: 429,
  INTERNAL: 500,
}

export class AppError extends Error {
  constructor(code, message, details) {
    super(message)
    if (!(code in ERROR_STATUS)) throw new Error(`Unknown error code: ${code}`)
    this.name = 'AppError'
    this.code = code
    this.status = ERROR_STATUS[code]
    this.details = details
  }
}
