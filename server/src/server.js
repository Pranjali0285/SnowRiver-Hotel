import 'dotenv/config'
import { loadEnv, EnvError } from './config/env.js'
import { createApp } from './app.js'
import { registerRoutes } from './routes/index.js'
import { connectDb, disconnectDb } from './db/connect.js'

let env
try {
  env = loadEnv()
} catch (err) {
  if (err instanceof EnvError) {
    console.error(err.message)
    process.exit(1)
  }
  throw err
}

const app = createApp(env, { routes: registerRoutes })

try {
  await connectDb(env.MONGODB_URI, app.locals.logger)
} catch (err) {
  console.error(
    `Could not connect to MongoDB: ${err.message}\n` +
      'Check MONGODB_URI in .env, and that your IP address is allowed in Atlas (Network Access).',
  )
  process.exit(1)
}

const server = app.listen(env.PORT, () => {
  app.locals.logger.info(`API listening on port ${env.PORT}`)
})

for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, () => {
    server.close(async () => {
      await disconnectDb()
      process.exit(0)
    })
  })
}
