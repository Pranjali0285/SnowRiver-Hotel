import { beforeAll, afterAll, afterEach } from 'vitest'
import mongoose from 'mongoose'
import { MongoMemoryReplSet } from 'mongodb-memory-server'
import { allModels, initModels } from '../../src/models/index.js'

// Starts an in-memory MongoDB replica set (needed for transactions), connects to it, builds the
// indexes, and empties every collection after each test. Call once at the top of a test file.
export function useTestDb() {
  let replSet

  beforeAll(async () => {
    replSet = await MongoMemoryReplSet.create({ replSet: { count: 1 } })
    await mongoose.connect(replSet.getUri(), { dbName: 'snow_river_test' })
    await initModels()
  })

  afterEach(async () => {
    await Promise.all(allModels.map((m) => m.deleteMany({})))
  })

  afterAll(async () => {
    await mongoose.disconnect()
    await replSet?.stop()
  })
}
