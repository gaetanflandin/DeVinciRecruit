import { randomBytes } from 'node:crypto'
import mongoose from 'mongoose'
import { connectToDb, disconnectFromDb } from '../src/db/mongo.js'

export function testDbName (suite) {
  return `devincirecruit_test_${suite}_${randomBytes(8).toString('hex')}`
}

export async function openTestDb (suite) {
  await connectToDb(testDbName(suite))
}

export async function closeTestDb () {
  const connection = mongoose.connection
  if (connection.readyState === 1 && connection.host === '127.0.0.1' &&
      connection.port === 27027 && /^devincirecruit_test_[a-z0-9_]+$/.test(connection.name)) {
    await connection.dropDatabase()
  }
  await disconnectFromDb()
}
