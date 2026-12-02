// src/models/student.model.js
import mongoose from 'mongoose'
import { getNextSequence } from './counter.model.js'

const studentSchema = new mongoose.Schema(
  {
    id: { type: Number, unique: true },
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, trim: true, lowercase: true },
    school: { type: String, required: true, trim: true },
    year: { type: String, required: true, trim: true }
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

// Mongoose middleware: gives each new student the next id (1, 2, 3...).
studentSchema.pre('save', async function () {
  if (this.isNew && this.id == null) {
    this.id = await getNextSequence('students')
  }
})

export default mongoose.models.Student || mongoose.model('Student', studentSchema, 'students')
