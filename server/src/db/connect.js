import mongoose from 'mongoose'

// Connects to MongoDB (Atlas in development and production). The connection must be to a
// replica set, which Atlas always is, because bookings rely on database transactions.
export async function connectDb(uri, logger) {
  mongoose.set('strictQuery', true)
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 10_000 })
  logger?.info('Connected to MongoDB')
  return mongoose.connection
}

export async function disconnectDb() {
  await mongoose.disconnect()
}
