import Student from '../models/student.model.js'
import Account from '../models/account.model.js'
import { canActAsStudent, forbidden, isAdmin } from '../middleware/auth.js'
import { hasInterviewsForStudent } from './interview.controller.js'
import {
  STUDENT_FIELDS,
  hasAllStudentFields,
  isValidStudent,
  isValidStudentUpdate
} from '../utils/studentValidation.js'

const NOT_FOUND = { error: 'Student not found' }
const DUPLICATE = { error: 'A student with this email or studentId already exists' }

// Fields hidden from API responses (clients only see the numeric `id`).
const HIDDEN_FIELDS = '-_id -__v -deletedAt'

// Soft-deleted students have a `deletedAt` date: this filter skips them.
const NOT_DELETED = { deletedAt: null }

// Keeps only the fields a client is allowed to set; year is stored as a number.
function pickStudentFields (body) {
  const picked = {}
  for (const field of STUDENT_FIELDS) {
    if (field in body) picked[field] = field === 'year' ? Number(body[field]) : body[field]
  }
  return picked
}

// Returns the numeric id from the URL, or null if it is not a positive integer.
function parseId (value) {
  const id = Number(value)
  return /^[1-9]\d*$/.test(value) && Number.isSafeInteger(id) ? id : null
}

// MongoDB duplicate key error (unique email or studentId).
function isDuplicateError (err) {
  return err?.code === 11000
}

export async function listStudents (req, res, next) {
  try {
    const students = await Student.find(NOT_DELETED).sort({ id: 1 }).select(HIDDEN_FIELDS).lean()
    res.status(200).json(students)
  } catch (err) {
    next(err)
  }
}

export async function getStudent (req, res, next) {
  try {
    const id = parseId(req.params.id)
    if (id === null) return res.status(404).json(NOT_FOUND)
    const student = await Student.findOne({ id, ...NOT_DELETED }).select(HIDDEN_FIELDS).lean()
    if (!student) return res.status(404).json(NOT_FOUND)
    res.status(200).json(student)
  } catch (err) {
    next(err)
  }
}

export async function createStudent (req, res, next) {
  try {
    if (!hasAllStudentFields(req.body)) {
      return res.status(400).json({ error: 'Missing required fields' })
    }
    if (!isValidStudent(req.body)) {
      return res.status(400).json({ error: 'Invalid fields' })
    }
    const created = await Student.create(pickStudentFields(req.body))
    res.status(201).json(created)
  } catch (err) {
    if (isDuplicateError(err)) return res.status(409).json(DUPLICATE)
    next(err)
  }
}

export async function updateStudent (req, res, next) {
  try {
    const id = parseId(req.params.id)
    if (id === null) return res.status(404).json(NOT_FOUND)
    if (!canActAsStudent(req.user, id)) return next(forbidden())
    if (!isValidStudentUpdate(req.body)) {
      return res.status(400).json({ error: 'Invalid fields' })
    }
    // The email is the login and links the applications: only an administrator can change it
    const newEmail = req.body.email === undefined ? null : String(req.body.email).trim().toLowerCase()
    const current = await Student.findOne({ id, ...NOT_DELETED }).select('email').lean()
    if (!current) return res.status(404).json(NOT_FOUND)
    if (newEmail && newEmail !== current.email) {
      if (!isAdmin(req.user)) return next(forbidden('Only an administrator can change the email'))
      if (await Account.exists({ email: newEmail })) return res.status(409).json(DUPLICATE)
    }
    const updated = await Student.findOneAndUpdate({ id, ...NOT_DELETED }, pickStudentFields(req.body), {
      returnDocument: 'after',
      runValidators: true
    }).select(HIDDEN_FIELDS).lean()
    if (!updated) return res.status(404).json(NOT_FOUND)
    if (newEmail && newEmail !== current.email) await Account.updateOne({ studentId: id }, { email: newEmail })
    res.status(200).json(updated)
  } catch (err) {
    if (isDuplicateError(err)) return res.status(409).json(DUPLICATE)
    next(err)
  }
}

// Soft-delete: the student is hidden from the API but kept in the database.
export async function deleteStudent (req, res, next) {
  try {
    const id = parseId(req.params.id)
    if (id === null) return res.status(404).json(NOT_FOUND)
    if (!canActAsStudent(req.user, id)) return next(forbidden())
    // A student booked on an interview cannot be deleted (reference integrity).
    if (await Student.exists({ id, ...NOT_DELETED }) && await hasInterviewsForStudent(id)) {
      return res.status(409).json({ error: 'Student is referenced' })
    }
    const deleted = await Student.findOneAndUpdate({ id, ...NOT_DELETED }, { deletedAt: new Date() })
    if (!deleted) return res.status(404).json(NOT_FOUND)
    res.status(204).end()
  } catch (err) {
    next(err)
  }
}
