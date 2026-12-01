// src/models/association.model.js
import mongoose from 'mongoose'

const associationSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    description: { type: String, required: true, trim: true },
    category: { type: String, required: true, trim: true },
    logoUrl: { type: String, required: true, trim: true },
    active: { type: Boolean, default: true }
  },
  { timestamps: true }
)

export default mongoose.model('Association', associationSchema, 'associations')
