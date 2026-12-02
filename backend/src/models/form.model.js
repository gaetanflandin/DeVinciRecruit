import mongoose from 'mongoose'
import { getNextSequence } from './counter.model.js'

const field = new mongoose.Schema({
  name: { type: String, required: true },
  type: { type: String, required: true, enum: ['text', 'textarea', 'email', 'number', 'date', 'select', 'checkbox'] },
  label: String,
  required: Boolean,
  options: { type: [String], default: undefined }
}, { _id: false })
const schema = new mongoose.Schema({
  id: { type: Number, unique: true },
  associationId: { type: Number, required: true, index: true },
  templateId: Number,
  title: { type: String, required: true, trim: true },
  fields: { type: [field], required: true },
  openDate: { type: String, required: true },
  closeDate: { type: String, required: true }
}, { timestamps: true, versionKey: false, toJSON: { transform: (_doc, ret) => { delete ret._id; delete ret.createdAt; delete ret.updatedAt; return ret } } })
schema.query.forAssociation = function (id) { return this.where({ associationId: id }) }
schema.pre('save', async function () {
  if (this.isNew && this.id == null) this.id = await getNextSequence('forms')
})
export default mongoose.models.Form || mongoose.model('Form', schema, 'forms')
