import express from 'express'
import helmet from 'helmet'
import cors from 'cors'
import pino from 'pino'
import pinoHttp from 'pino-http'
import { requestId } from './middleware/requestId.js'
import { globalLimiter } from './middleware/rateLimit.js'
import { notFound, errorHandler } from './middleware/errorHandler.js'
import { healthRouter } from './routes/health.js'

// createApp(env, { routes, limiter }): `routes` is a function that receives the app and the environment and mounts
// routes before the 404 and error handlers (later tasks add theirs here); `limiter` replaces
// the default rate limiter and exists mainly for tests.
export function createApp(env, { routes, limiter } = {}) {
  const app = express()
  app.disable('x-powered-by')
  if (env.NODE_ENV === 'production') app.set('trust proxy', 1) // behind the host's proxy

  const logger = pino({ level: env.LOG_LEVEL })
  app.locals.logger = logger

  app.use(requestId)
  app.use(pinoHttp({ logger, genReqId: (req) => req.id }))
  app.use(helmet())
  app.use(cors({ origin: [env.CLIENT_ORIGIN] }))
  app.use(limiter ?? globalLimiter())

  app.use(healthRouter)
  // NOTE: the Razorpay webhook (T22) must be mounted here, before express.json(), because it
  // needs the raw request body to check the signature.
  app.use(express.json({ limit: '100kb' }))

  routes?.(app, env)

  app.use(notFound)
  app.use(errorHandler())
  return app
}
