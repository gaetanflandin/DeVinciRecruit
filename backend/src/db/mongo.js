import mongoose from 'mongoose'
import dotenv from 'dotenv'

dotenv.config()

/**
 * Connects Mongoose to MongoDB.
 * `dbName` lets tests use a separate database on the same cluster.
 */
export async function connectToDb (dbName) {
  if (!process.env.MONGODB_URI) {
    throw new Error('MONGODB_URI is not defined in environment variables')
  }
  await mongoose.connect(process.env.MONGODB_URI, dbName ? { dbName } : {})
  console.log('Connected to MongoDB:', mongoose.connection.name)
}

export async function disconnectFromDb () {
  await mongoose.disconnect()
}

export function getDb () {
  return mongoose.connection.db
}
