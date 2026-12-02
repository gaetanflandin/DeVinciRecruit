import mongoose from 'mongoose'
import { getNextSequence } from './counter.model.js'

const schema = new mongoose.Schema({
  id: { type: Number, unique: true },
  associationId: { type: Number, required: true, index: true },
  roomId: { type: Number, required: true },
  date: { type: String, required: true },
  startTime: { type: String, required: true },
  endTime: { type: String, required: true },
  studentId: { type: Number, default: null, index: true },
  status: { type: String, default: 'available' }
}, { timestamps: true, versionKey: false, toJSON: { transform: (_doc, ret) => { delete ret._id; delete ret.createdAt; delete ret.updatedAt; return ret } } })
schema.index({ roomId: 1, date: 1, startTime: 1, endTime: 1 })
schema.query.available = function () { return this.where({ status: 'available' }) }
schema.query.overlapping = function (roomId, date, startTime, endTime) {
  return this.where({ roomId: Number(roomId), date, status: { $ne: 'cancelled' }, startTime: { $lt: endTime }, endTime: { $gt: startTime } })
}
schema.pre('save', async function () {
  if (this.isNew && this.id == null) this.id = await getNextSequence('interviews')
})
export default mongoose.models.Interview || mongoose.model('Interview', schema, 'interviews')
