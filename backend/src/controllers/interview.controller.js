import Interview from '../models/interview.model.js'
import Student from '../models/student.model.js'
import { findAssociationById } from './association.controller.js'
import { canManageAssociation, forbidden } from '../middleware/auth.js'

// Available rooms
const rooms = [
  { id: 1, name: 'A101', capacity: 4 },
  { id: 2, name: 'A102', capacity: 6 },
  { id: 3, name: 'B201', capacity: 4 },
  { id: 4, name: 'B202', capacity: 8 }
]

export function hasInterviewsForAssociation (id) {
  return Interview.exists({ associationId: id })
}

export function hasInterviewsForStudent (id) {
  return Interview.exists({ studentId: id })
}

function isValidDate (value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const date = new Date(value)
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value
}

function isValidTime (time) {
  return typeof time === 'string' &&
        /^([01]\d|2[0-3]):[0-5]\d$/.test(time)
}

// Check if a room is already occupied
async function hasConflict (roomId, date, startTime, endTime, excludedId = null) {
  return Interview.find().overlapping(roomId, date, startTime, endTime).where(excludedId == null ? {} : { id: { $ne: excludedId } }).select('_id').lean().then(items => items.length > 0)
}

// GET all available rooms
export function listRooms (req, res) {
  res.status(200).json(rooms)
}

// GET rooms available for a specific date and time
export async function listAvailableRooms (req, res) {
  const { date, startTime, endTime } = req.query

  if (!isValidDate(date) || !isValidTime(startTime) || !isValidTime(endTime) || startTime >= endTime) {
    return res.status(400).json({
      error: 'Missing or invalid date and time'
    })
  }

  const availability = await Promise.all(rooms.map(room => hasConflict(room.id, date, startTime, endTime)))
  const availableRooms = rooms.filter((_room, index) => !availability[index])

  res.status(200).json(availableRooms)
}

// GET all interviews
export async function listInterviews (req, res) {
  res.status(200).json(await Interview.find().select('-_id -createdAt -updatedAt').lean())
}

// GET available interviews
export async function listAvailableInterviews (req, res) {
  res.status(200).json(await Interview.find().available().select('-_id -createdAt -updatedAt').lean())
}

// GET interview by ID
export async function getInterview (req, res) {
  const interview = await Interview.findOne({ id: Number(req.params.id) || -1 }).select('-_id -createdAt -updatedAt').lean()

  if (!interview) {
    return res.status(404).json({
      error: 'Interview not found'
    })
  }

  res.status(200).json(interview)
}

// POST create a new interview
export async function createInterview (req, res, next) {
  if (!canManageAssociation(req.user, req.body?.associationId)) return next(forbidden())
  const {
    associationId,
    roomId,
    date,
    startTime,
    endTime
  } = req.body ?? {}

  if (!associationId || !roomId || !isValidDate(date) || !isValidTime(startTime) || !isValidTime(endTime) || startTime >= endTime) {
    return res.status(400).json({
      error: 'Missing or invalid fields'
    })
  }

  try {
    if (!await findAssociationById(associationId)) return res.status(404).json({ error: 'Association not found' })
  } catch (err) { return next(err) }

  const room = rooms.find(r => r.id === Number(roomId))

  if (!room) {
    return res.status(404).json({
      error: 'Room not found'
    })
  }

  if (await hasConflict(roomId, date, startTime, endTime)) {
    return res.status(409).json({
      error: 'Room already occupied'
    })
  }

  const newInterview = {
    associationId: Number(associationId),
    roomId: Number(roomId),
    date,
    startTime,
    endTime,
    studentId: null,
    status: 'available'
  }

  res.status(201).json(await Interview.create(newInterview))
}

// POST book an interview
export async function bookInterview (req, res, next) {
  const interview = await Interview.findOne({ id: Number(req.params.id) || -1 })

  // A student books for themselves; the board (or an administrator) can book for a student
  const isStudent = req.user.role === 'student'
  const studentId = isStudent ? (req.body?.studentId ?? req.user.studentId) : req.body?.studentId

  if (!interview) {
    return res.status(404).json({
      error: 'Interview not found'
    })
  }
  if (isStudent ? Number(studentId) !== req.user.studentId : !canManageAssociation(req.user, interview.associationId)) {
    return next(forbidden())
  }

  if (!studentId) {
    return res.status(400).json({
      error: 'Student ID required'
    })
  }

  if (interview.status !== 'available') {
    return res.status(409).json({
      error: 'Interview not available'
    })
  }

  try {
    if (!/^[1-9]\d*$/.test(String(studentId)) || !Number.isSafeInteger(Number(studentId)) || !await Student.exists({ id: Number(studentId) })) {
      return res.status(404).json({ error: 'Student not found' })
    }
  } catch (err) { return next(err) }

  const booked = await Interview.findOneAndUpdate({ id: interview.id, status: 'available' }, { studentId: Number(studentId), status: 'booked' }, { returnDocument: 'after' }).select('-_id -createdAt -updatedAt').lean()
  if (!booked) return res.status(409).json({ error: 'Interview not available' })
  res.status(200).json(booked)
}

// PUT update an interview
export async function updateInterview (req, res, next) {
  const id = Number(req.params.id) || -1

  const current = await Interview.findOne({ id }).select('-_id -createdAt -updatedAt').lean()

  if (!current) {
    return res.status(404).json({
      error: 'Interview not found'
    })
  }

  // A student can only release their own booking; the board manages its slots
  if (!canManageAssociation(req.user, current.associationId)) {
    if (req.user.role !== 'student' || current.studentId !== req.user.studentId || current.status !== 'booked') return next(forbidden())
    const released = await Interview.findOneAndUpdate({ id, studentId: req.user.studentId, status: 'booked' }, { studentId: null, status: 'available' }, { returnDocument: 'after' }).select('-_id -createdAt -updatedAt').lean()
    if (!released) return res.status(409).json({ error: 'Interview is no longer booked' })
    return res.status(200).json(released)
  }

  const updated = {
    ...current,
    ...req.body,
    id
  }
  if (!canManageAssociation(req.user, updated.associationId)) return next(forbidden())

  if (
    !updated.associationId ||
        !rooms.some(r => r.id === Number(updated.roomId)) ||
        !isValidDate(updated.date) ||
        !isValidTime(updated.startTime) ||
        !isValidTime(updated.endTime) ||
        updated.startTime >= updated.endTime
  ) {
    return res.status(400).json({
      error: 'Invalid interview information'
    })
  }

  try {
    if (!await findAssociationById(updated.associationId)) return res.status(404).json({ error: 'Association not found' })
    if (updated.studentId != null && (!/^[1-9]\d*$/.test(String(updated.studentId)) || !Number.isSafeInteger(Number(updated.studentId)) || !await Student.exists({ id: Number(updated.studentId) }))) return res.status(404).json({ error: 'Student not found' })
  } catch (err) { return next(err) }

  if (updated.status !== 'cancelled' &&
        await hasConflict(
          updated.roomId,
          updated.date,
          updated.startTime,
          updated.endTime,
          id
        )) {
    return res.status(409).json({
      error: 'Room already occupied'
    })
  }

  const saved = await Interview.findOneAndUpdate({ id }, { $set: { ...updated, roomId: Number(updated.roomId), associationId: Number(updated.associationId) } }, { returnDocument: 'after', runValidators: true }).select('-_id -createdAt -updatedAt').lean()
  res.status(200).json(saved)
}

export async function deleteInterview (req, res, next) {
  const interview = await Interview.findOne({ id: Number(req.params.id) || -1 }).lean()
  if (!interview) return res.status(404).json({ error: 'Interview not found' })
  if (!canManageAssociation(req.user, interview.associationId)) return next(forbidden())
  await Interview.deleteOne({ id: interview.id })
  res.status(204).end()
}
