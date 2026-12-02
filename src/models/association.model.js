// src/models/association.model.js
import mongoose from 'mongoose'
import { getNextSequence } from './counter.model.js'

const associationSchema = new mongoose.Schema(
  {
    id: { type: Number, unique: true },
    name: { type: String, required: true, trim: true },
    description: { type: String, required: true, trim: true },
    category: { type: String, required: true, trim: true },
    logoUrl: { type: String, required: true, trim: true },
    active: { type: Boolean, default: true }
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

// Mongoose middleware: gives each new association the next id (1, 2, 3...).
associationSchema.pre('save', async function () {
  if (this.isNew && this.id == null) {
    this.id = await getNextSequence('associations')
  }
})

export default mongoose.models.Association || mongoose.model('Association', associationSchema, 'associations')
