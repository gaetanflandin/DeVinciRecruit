import mongoose from 'mongoose'
import dotenv from 'dotenv'

const isTest = process.env.NODE_ENV === 'test' || Boolean(process.env.VITEST)
if (!isTest) dotenv.config()

// Tests may connect only to the loopback-only test service; no URI options,
// credentials, DNS, replica discovery, or development URI are accepted.
export async function connectToDb (dbName) {
  if (isTest) {
    const uri = process.env.MONGODB_TEST_URI
    if (!uri || !/^mongodb:\/\/127\.0\.0\.1:27027\/?$/.test(uri)) {
      throw new Error('MONGODB_TEST_URI must be mongodb://127.0.0.1:27027')
    }
    if (!/^devincirecruit_test_[a-z0-9_]+$/.test(dbName || '')) {
      throw new Error('A dedicated test database name is required')
    }
    await mongoose.connect(uri, { dbName, directConnection: true, serverSelectionTimeoutMS: 3000 })
    return
  }
  if (!process.env.MONGODB_URI) throw new Error('MONGODB_URI is not defined in environment variables')
  await mongoose.connect(process.env.MONGODB_URI, dbName ? { dbName } : {})
  console.log('Connected to MongoDB:', mongoose.connection.name)
}

export async function disconnectFromDb () {
  await mongoose.disconnect()
}

export function getDb () {
  return mongoose.connection.db
}
