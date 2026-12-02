import mongoose from 'mongoose'
import { getNextSequence } from './counter.model.js'

// One answer to a question of the application form (name matches a form field)
const answer = new mongoose.Schema({
  name: { type: String, required: true },
  value: { type: mongoose.Schema.Types.Mixed }
}, { _id: false })

const schema = new mongoose.Schema({
  id: { type: Number, unique: true },
  associationId: { type: Number, required: true, index: true },
  associationName: { type: String, required: true },
  formId: { type: Number, index: true },
  answers: { type: [answer], default: undefined },
  firstName: { type: String, required: true, trim: true },
  lastName: { type: String, required: true, trim: true },
  email: { type: String, required: true, trim: true, lowercase: true },
  year: { type: Number, required: true, min: 1, max: 5 },
  major: { type: String, required: true },
  motivation: { type: String, required: true, minlength: 20 },
  position: { type: String, default: null },
  availability: { type: String, default: null },
  status: { type: String, enum: ['pending', 'interview', 'accepted', 'rejected'], default: 'pending' },
  decidedBy: { type: String, default: undefined },
  decidedAt: { type: Date, default: undefined }
}, { timestamps: true, versionKey: false, toJSON: { transform: (_doc, ret) => { delete ret._id; return ret } } })
schema.index({ associationId: 1, email: 1 }, { unique: true })
schema.query.forAssociation = function (id) { return this.where({ associationId: id }) }
schema.pre('save', async function () {
  if (this.isNew && this.id == null) this.id = await getNextSequence('applications')
})
export default mongoose.models.Application || mongoose.model('Application', schema, 'applications')
