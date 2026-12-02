// src/models/counter.model.js
// Stores the last number used for each auto-incremented id.
import mongoose from 'mongoose'

const counterSchema = new mongoose.Schema({
  _id: { type: String, required: true },
  seq: { type: Number, default: 0 }
})

const Counter = mongoose.models.Counter || mongoose.model('Counter', counterSchema, 'counters')

export async function getNextSequence (name) {
  const counter = await Counter.findOneAndUpdate(
    { _id: name },
    { $inc: { seq: 1 } },
    { upsert: true, returnDocument: 'after' }
  )
  return counter.seq
}

export default Counter
