import Association from '../models/association.model.js'
import Account from '../models/account.model.js'
import { canManageAssociation, forbidden } from '../middleware/auth.js'
import { hasApplicationsForAssociation } from './application.controller.js'
import { hasFormsForAssociation } from './form.controller.js'
import { hasInterviewsForAssociation } from './interview.controller.js'
import { ASSOCIATION_FIELDS, isValidAssociation } from '../utils/associationValidation.js'

// Fields hidden from API responses (clients only see the numeric `id`).
const HIDDEN_FIELDS = '-_id -__v'

// Errors are sent to the global errorHandler: { error: true, message }
function httpError (status, message) {
  return Object.assign(new Error(message), { status })
}

const notFound = () => httpError(404, 'Association not found')
const invalidBody = () =>
  httpError(400, 'name, description, category and logoUrl must be non-empty strings')

// Accepts only complete positive integers ("1abc", "1.5", "-1" are rejected).
export function parseAssociationId (value) {
  const id = Number(value)
  return /^[1-9]\d*$/.test(String(value)) && Number.isSafeInteger(id) ? id : null
}

// Keeps only the fields a client is allowed to set (id and extra fields are ignored).
function pickAssociationFields (body) {
  return Object.fromEntries(ASSOCIATION_FIELDS.map(field => [field, body[field].trim()]))
}

/**
 * Returns the association with this numeric id, or null.
 * Also used by the applications route to check that an associationId exists.
 */
export async function findAssociationById (value) {
  const id = parseAssociationId(value)
  if (id === null) return null
  return Association.findOne({ id }).select(HIDDEN_FIELDS).lean()
}

export async function listAssociations (req, res, next) {
  try {
    const associations = await Association.find().sort({ id: 1 }).select(HIDDEN_FIELDS).lean()
    res.status(200).json(associations)
  } catch (err) {
    next(err)
  }
}

export async function getAssociation (req, res, next) {
  try {
    const association = await findAssociationById(req.params.id)
    if (!association) return next(notFound())
    res.status(200).json(association)
  } catch (err) {
    next(err)
  }
}

export async function createAssociation (req, res, next) {
  try {
    if (!isValidAssociation(req.body)) return next(invalidBody())
    const created = await Association.create(pickAssociationFields(req.body))
    res.location(`/api/associations/${created.id}`).status(201).json(created)
  } catch (err) {
    next(err)
  }
}

export async function updateAssociation (req, res, next) {
  try {
    const id = parseAssociationId(req.params.id)
    if (id === null || !(await Association.exists({ id }))) return next(notFound())
    if (!canManageAssociation(req.user, id)) return next(forbidden())
    if (!isValidAssociation(req.body)) return next(invalidBody())
    const updated = await Association.findOneAndUpdate({ id }, pickAssociationFields(req.body), {
      returnDocument: 'after',
      runValidators: true
    }).select(HIDDEN_FIELDS).lean()
    if (!updated) return next(notFound())
    res.status(200).json(updated)
  } catch (err) {
    next(err)
  }
}

export async function deleteAssociation (req, res, next) {
  try {
    const id = parseAssociationId(req.params.id)
    if (id !== null && await Association.exists({ id }) && (await hasApplicationsForAssociation(id) || await hasFormsForAssociation(id) || await hasInterviewsForAssociation(id))) return next(httpError(409, 'Association is referenced'))
    const deleted = id === null ? null : await Association.findOneAndDelete({ id })
    if (!deleted) return next(notFound())
    // The board accounts of a deleted association are removed with it
    await Account.deleteMany({ associationId: id })
    res.status(204).end()
  } catch (err) {
    next(err)
  }
}
