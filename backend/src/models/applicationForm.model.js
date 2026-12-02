// src/models/applicationForm.model.js
// ApplicationForm(id, associationId, title, fields[], openDate, closeDate) — see SDD §4.
// The form an association publishes; students answer it when they apply.
import mongoose from 'mongoose'
import { getNextSequence } from './counter.model.js'

export const FIELD_TYPES = ['text', 'textarea', 'number', 'email', 'select']

// One question of the form (e.g. "Why do you want to join us?").
const fieldSchema = new mongoose.Schema(
  {
    label: { type: String, required: true, trim: true },
    type: { type: String, enum: FIELD_TYPES, default: 'text' },
    required: { type: Boolean, default: false },
    // Choices, only for the "select" type
    options: { type: [String], default: undefined }
  },
  { _id: false }
)

const applicationFormSchema = new mongoose.Schema(
  {
    id: { type: Number, unique: true },
    // Numeric id of the association that owns the form
    associationId: { type: Number, required: true, index: true },
    title: { type: String, required: true, trim: true },
    fields: { type: [fieldSchema], required: true },
    openDate: { type: Date, required: true },
    closeDate: { type: Date, required: true }
  },
  {
    timestamps: true,
    // Hide MongoDB internals in API responses: clients only see `id`.
    toJSON: {
      transform: (_doc, ret) => {
        delete ret._id
        delete ret.__v
        return ret
      }
    }
  }
)

// Mongoose middleware: gives each new form the next id (1, 2, 3...).
applicationFormSchema.pre('save', async function () {
  if (this.isNew && this.id == null) {
    this.id = await getNextSequence('applicationForms')
  }
})

export default mongoose.model('ApplicationForm', applicationFormSchema, 'applicationForms')
