// src/models/student.model.js
// Student(id, firstName, lastName, email, studentId, program, year, createdAt) — see SDD §4.
import mongoose from 'mongoose'
import { getNextSequence } from './counter.model.js'

const studentSchema = new mongoose.Schema(
  {
    id: { type: Number, unique: true },
    firstName: { type: String, required: true, trim: true },
    lastName: { type: String, required: true, trim: true },
    email: { type: String, required: true, trim: true, lowercase: true, unique: true },
    // School student number (e.g. "E2024001")
    studentId: { type: String, required: true, trim: true, unique: true },
    program: { type: String, required: true, trim: true },
    year: { type: Number, required: true, min: 1, max: 5 },
    // Soft-delete (SDD §4 integrity rules): a deleted student is hidden, not erased.
    deletedAt: { type: Date, default: null }
  },
  {
    timestamps: true,
    // Hide MongoDB internals in API responses: clients only see `id`.
    toJSON: {
      transform: (_doc, ret) => {
        delete ret._id
        delete ret.__v
        delete ret.deletedAt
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
