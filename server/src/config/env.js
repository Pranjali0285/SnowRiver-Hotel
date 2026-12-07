import { z } from 'zod'

const schema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().min(1).max(65535).default(5000),
  CLIENT_ORIGIN: z.string().url('must be a full URL such as http://localhost:5173'),
  MONGODB_URI: z
    .string()
    .refine((v) => /^mongodb(\+srv)?:\/\//.test(v), 'must start with mongodb:// or mongodb+srv://'),
  CLERK_SECRET_KEY: z.string().startsWith('sk_', 'must be the Clerk secret key, starting with sk_'),
  CLERK_JWT_KEY: z.string().optional(), // optional: lets tokens be checked without a network call
  LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent']).default('info'),
})

export class EnvError extends Error {}

// Reads and checks the environment once, at startup. Later tasks add their own variables here
// (database address, Clerk, Razorpay and so on) so a missing one stops the app with a clear message.
export function loadEnv(source = process.env) {
  const result = schema.safeParse(source)
  if (!result.success) {
    const lines = result.error.issues.map((i) => `  - ${i.path.join('.')}: ${i.message}`)
    throw new EnvError(
      `Invalid or missing environment variables:\n${lines.join('\n')}\n` +
        'Copy .env.example to .env and fill it in.',
    )
  }
  return Object.freeze(result.data)
}
