// src/models/account.model.js
// Login account (SDD §3.2 AuthService). A student account points to a Student profile;
// a board member account (member or president) points to an association.
import mongoose from 'mongoose'
import { getNextSequence } from './counter.model.js'

export const ACCOUNT_ROLES = ['student', 'member', 'president', 'admin']
export const BOARD_ROLES = ['member', 'president']

const accountSchema = new mongoose.Schema(
  {
    id: { type: Number, unique: true },
    email: { type: String, required: true, trim: true, lowercase: true, unique: true },
    passwordHash: { type: String, required: true },
    role: { type: String, required: true, enum: ACCOUNT_ROLES },
    name: { type: String, required: true, trim: true },
    studentId: { type: Number, default: null, index: true },
    associationId: { type: Number, default: null, index: true }
  },
  {
    timestamps: true,
    versionKey: false,
    // Never expose the password hash
    toJSON: {
      transform: (_doc, ret) => {
        delete ret._id
        delete ret.passwordHash
        return ret
      }
    }
  }
)

accountSchema.pre('save', async function () {
  if (this.isNew && this.id == null) {
    this.id = await getNextSequence('accounts')
  }
})

export default mongoose.models.Account || mongoose.model('Account', accountSchema, 'accounts')
