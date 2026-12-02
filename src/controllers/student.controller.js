import Student from '../models/student.model.js'
import { hasInterviewsForStudent } from '../routes/auto/interviews.route.js'
import { STUDENT_FIELDS, isValidStudent, isValidStudentUpdate } from '../utils/studentValidation.js'

const NOT_FOUND = { error: 'Student not found' }

// Fields hidden from API responses (clients only see the numeric `id`).
const HIDDEN_FIELDS = '-_id -__v'

// Keeps only the fields a client is allowed to set.
function pickStudentFields (body) {
  const picked = {}
  for (const field of STUDENT_FIELDS) {
    if (field in body) picked[field] = body[field]
  }
  return picked
}

// Returns the numeric id from the URL, or null if it is not a positive integer.
function parseId (value) {
  const id = Number(value)
  return Number.isInteger(id) && id > 0 ? id : null
}

export async function listStudents (req, res, next) {
  try {
    const students = await Student.find().sort({ id: 1 }).select(HIDDEN_FIELDS).lean()
    res.status(200).json(students)
  } catch (err) {
    next(err)
  }
}

export async function getStudent (req, res, next) {
  try {
    const id = parseId(req.params.id)
    if (id === null) return res.status(404).json(NOT_FOUND)
    const student = await Student.findOne({ id }).select(HIDDEN_FIELDS).lean()
    if (!student) return res.status(404).json(NOT_FOUND)
    res.status(200).json(student)
  } catch (err) {
    next(err)
  }
}

export async function createStudent (req, res, next) {
  try {
    if (!isValidStudent(req.body)) {
      return res.status(400).json({ error: 'Missing required fields' })
    }
    const created = await Student.create(pickStudentFields(req.body))
    res.status(201).json(created)
  } catch (err) {
    next(err)
  }
}

export async function updateStudent (req, res, next) {
  try {
    const id = parseId(req.params.id)
    if (id === null) return res.status(404).json(NOT_FOUND)
    if (!isValidStudentUpdate(req.body)) {
      return res.status(400).json({ error: 'Invalid fields' })
    }
    const updated = await Student.findOneAndUpdate({ id }, pickStudentFields(req.body), {
      returnDocument: 'after',
      runValidators: true
    }).select(HIDDEN_FIELDS).lean()
    if (!updated) return res.status(404).json(NOT_FOUND)
    res.status(200).json(updated)
  } catch (err) {
    next(err)
  }
}

export async function deleteStudent (req, res, next) {
  try {
    const id = parseId(req.params.id)
    if (id === null) return res.status(404).json(NOT_FOUND)
    if (await Student.exists({ id }) && hasInterviewsForStudent(id)) return res.status(409).json({ error: 'Student is referenced' })
    const deleted = await Student.findOneAndDelete({ id })
    if (!deleted) return res.status(404).json(NOT_FOUND)
    res.status(204).end()
  } catch (err) {
    next(err)
  }
}
