/**
 * Applications API: a student applies to an association.
 * GET /api/applications, GET /api/applications/:id, POST, PUT /:id, DELETE /:id
 */
import Application from '../models/application.model.js'
import { findFormById } from './form.controller.js'
import { findAssociationById } from './association.controller.js'
import { canLeadAssociation, canManageAssociation, forbidden, isAdmin } from '../middleware/auth.js'

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const REQUIRED_FIELDS = ['associationId', 'firstName', 'lastName', 'email', 'year', 'major', 'motivation']
const STATUSES = ['pending', 'interview', 'accepted', 'rejected']

const clean = (value) => String(value).trim()
const isEmpty = (value) => value === undefined || value === null || clean(value) === ''

// Returns an error message, or null if the field is valid
const validateEmail = (email) => (EMAIL_REGEX.test(clean(email)) ? null : 'Invalid email')
const validateYear = (year) =>
  Number.isInteger(year) && year >= 1 && year <= 5 ? null : 'Year must be an integer between 1 and 5'
const validateMotivation = (motivation) =>
  clean(motivation).length >= 20 ? null : 'Motivation must be at least 20 characters'

// Checks the answers to the form questions; returns an error message, or null if valid
function validateAnswers (answers, form) {
  if (!Array.isArray(answers)) return 'answers must be an array'
  if (!form) return 'answers require a formId'
  const names = form.fields.map((field) => field.name)
  if (!answers.every((answer) => answer && names.includes(answer.name))) {
    return 'Each answer must match a field of the form'
  }
  const missing = form.fields.filter(
    (field) => field.required && !answers.some((answer) => answer.name === field.name && !isEmpty(answer.value))
  )
  return missing.length > 0 ? 'Missing answers for required fields' : null
}

// Keeps only name and value; text values are trimmed
const cleanAnswers = (answers) =>
  answers.map(({ name, value }) => ({ name, value: typeof value === 'string' ? clean(value) : value }))

// Used by forms.route.js: a form cannot be deleted while applications reference it
export function hasApplicationsForForm (formId) {
  return Application.exists({ formId })
}
const isDuplicate = (email, associationId, ignoreId = null) =>
  Application.exists({ email, associationId, ...(ignoreId != null ? { id: { $ne: ignoreId } } : {}) })

export function hasApplicationsForAssociation (id) {
  return Application.exists({ associationId: id })
}

// GET all applications (optional filter: ?associationId=1)
export async function listApplications (req, res) {
  const { associationId } = req.query
  if (associationId !== undefined) {
    if (!Number.isFinite(Number(associationId))) return res.status(200).json([])
    return res
      .status(200)
      .json(await Application.find().forAssociation(Number(associationId)).select('-_id').lean())
  }
  res.status(200).json(await Application.find().select('-_id').lean())
}

// GET one application
export async function getApplication (req, res) {
  const application = await Application.findOne({ id: Number(req.params.id) || -1 }).select('-_id').lean()
  if (!application) {
    return res.status(404).json({ error: 'Application not found' })
  }
  res.status(200).json(application)
}

// POST a new application (a student fills in an association's form)
export async function createApplication (req, res, next) {
  const body = req.body ?? {}

  const missing = REQUIRED_FIELDS.filter((field) => isEmpty(body[field]))
  if (missing.length > 0) {
    return res.status(400).json({ error: 'Missing required fields', fields: missing })
  }

  // The association is looked up in MongoDB
  let association
  try {
    association = await findAssociationById(body.associationId)
  } catch (err) {
    return next(err)
  }
  if (!association) {
    return res.status(404).json({ error: 'Association not found' })
  }

  let form = null
  if (body.formId !== undefined) {
    if (!Number.isSafeInteger(body.formId) || body.formId < 1) return res.status(400).json({ error: 'Invalid formId' })
    form = await findFormById(body.formId)
    if (!form) return res.status(404).json({ error: 'Application form not found' })
    if (form.associationId !== association.id) return res.status(400).json({ error: 'Form does not belong to association' })
  }

  // Answers are optional; when sent, they must match the form questions
  if (body.answers !== undefined) {
    const answersError = validateAnswers(body.answers, form)
    if (answersError) return res.status(400).json({ error: answersError })
  }

  // Accepts 4 or "4" (the students route stores year as a string)
  const year = Number(body.year)
  const error =
    validateEmail(body.email) || validateYear(year) || validateMotivation(body.motivation)
  if (error) {
    return res.status(400).json({ error })
  }

  const email = clean(body.email).toLowerCase()
  // A student applies in their own name (applications are linked to students by email)
  if (req.user.role === 'student' && email !== req.user.email) {
    return next(forbidden('You can only apply with your own email'))
  }
  if (await isDuplicate(email, association.id)) {
    return res
      .status(409)
      .json({ error: 'An application with this email already exists for this association' })
  }

  const newApplication = {
    associationId: association.id,
    associationName: association.name,
    ...(body.formId !== undefined ? { formId: body.formId } : {}),
    ...(body.answers !== undefined ? { answers: cleanAnswers(body.answers) } : {}),
    firstName: clean(body.firstName),
    lastName: clean(body.lastName),
    email,
    year,
    major: clean(body.major),
    motivation: clean(body.motivation),
    position: body.position ? clean(body.position) : null,
    availability: body.availability ? clean(body.availability) : null,
    status: 'pending',
    createdAt: new Date().toISOString()
  }

  try {
    res.status(201).json(await Application.create(newApplication))
  } catch (err) {
    if (err.code === 11000) return res.status(409).json({ error: 'An application with this email already exists for this association' })
    throw err
  }
}

// PUT update an application (e.g. the association changes its status)
export async function updateApplication (req, res, next) {
  const current = await Application.findOne({ id: Number(req.params.id) || -1 }).select('-_id').lean()
  if (!current) {
    return res.status(404).json({ error: 'Application not found' })
  }

  const body = req.body ?? {}
  // The association's board manages the status; the student can only edit their own application
  const isBoard = canManageAssociation(req.user, current.associationId)
  const isOwner = req.user.role === 'student' && req.user.email === current.email
  if (!isBoard && !isOwner) return next(forbidden())
  if (body.status !== undefined && body.status !== current.status && !isBoard) {
    return next(forbidden('Only the association can change the status'))
  }
  if (body.email !== undefined && clean(body.email).toLowerCase() !== current.email && !isAdmin(req.user)) {
    return next(forbidden('Only an administrator can change the email'))
  }
  const updated = { ...current }

  // Text fields that can be updated
  for (const field of ['firstName', 'lastName', 'major', 'position', 'availability']) {
    if (body[field] !== undefined) {
      if (isEmpty(body[field])) {
        return res.status(400).json({ error: `${field} cannot be empty` })
      }
      updated[field] = clean(body[field])
    }
  }

  if (body.email !== undefined) {
    const error = validateEmail(body.email)
    if (error) return res.status(400).json({ error })
    updated.email = clean(body.email).toLowerCase()
  }

  if (body.year !== undefined) {
    const year = Number(body.year)
    const error = validateYear(year)
    if (error) return res.status(400).json({ error })
    updated.year = year
  }

  if (body.motivation !== undefined) {
    const error = validateMotivation(body.motivation)
    if (error) return res.status(400).json({ error })
    updated.motivation = clean(body.motivation)
  }

  if (body.answers !== undefined) {
    const form = current.formId != null ? await findFormById(current.formId) : null
    const error = validateAnswers(body.answers, form)
    if (error) return res.status(400).json({ error })
    updated.answers = cleanAnswers(body.answers)
  }

  if (body.status !== undefined) {
    if (!STATUSES.includes(body.status)) {
      return res.status(400).json({ error: `Status must be one of: ${STATUSES.join(', ')}` })
    }
    if (body.status !== current.status && (['accepted', 'rejected'].includes(body.status) || ['accepted', 'rejected'].includes(current.status))) {
      return res.status(403).json({ error: 'Use the decision endpoint to change a final decision' })
    }
    updated.status = body.status
  }

  if (await isDuplicate(updated.email, updated.associationId, current.id)) {
    return res
      .status(409)
      .json({ error: 'An application with this email already exists for this association' })
  }

  // id, associationId and createdAt never change
  updated.updatedAt = new Date().toISOString()
  try {
    const saved = await Application.findOneAndUpdate({ id: current.id }, { $set: updated }, { returnDocument: 'after', runValidators: true }).select('-_id').lean()
    res.status(200).json(saved)
  } catch (err) {
    if (err.code === 11000) return res.status(409).json({ error: 'An application with this email already exists for this association' })
    throw err
  }
}

// PATCH a recruitment decision: reserved to the president of the association (or an administrator)
export async function decideApplication (req, res, next) {
  const id = Number(req.params.id)
  const application = /^[1-9]\d*$/.test(req.params.id) && Number.isSafeInteger(id)
    ? await Application.findOne({ id })
    : undefined
  if (!application) {
    return next(Object.assign(new Error('Application not found'), { status: 404 }))
  }
  if (!canLeadAssociation(req.user, application.associationId)) {
    return next(forbidden('Only the president of the association can decide'))
  }
  const decidedBy = req.user.name

  const decision = req.body?.decision
  if (!['accepted', 'rejected', 'pending'].includes(decision)) {
    return next(Object.assign(new Error('decision must be accepted, rejected or pending'), { status: 400 }))
  }

  application.status = decision
  application.decidedBy = decision === 'pending' ? null : decidedBy
  application.decidedAt = decision === 'pending' ? null : new Date().toISOString()

  await application.save({ timestamps: false })

  // Return only decision fields; never copy request notes or other private data
  res.status(200).json({
    id: application.id,
    status: application.status,
    decidedBy: application.decidedBy,
    decidedAt: application.decidedAt
  })
}

// DELETE an application
// DELETE an application: the student withdraws it (or an administrator removes it)
export async function deleteApplication (req, res, next) {
  const application = await Application.findOne({ id: Number(req.params.id) || -1 }).lean()
  if (!application) return res.status(404).json({ error: 'Application not found' })
  const isOwner = req.user.role === 'student' && req.user.email === application.email
  if (!isOwner && !isAdmin(req.user)) return next(forbidden())
  await Application.deleteOne({ id: application.id })
  res.status(204).end()
}
