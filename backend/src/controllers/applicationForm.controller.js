import ApplicationForm from '../models/applicationForm.model.js'
import { findAssociationById } from './association.controller.js'
import { validateApplicationForm, normalizeFields } from '../utils/applicationFormValidation.js'

const NOT_FOUND = { error: 'Application form not found' }
const ASSOCIATION_NOT_FOUND = { error: 'Association not found' }

// Fields hidden from API responses (clients only see the numeric `id`).
const HIDDEN_FIELDS = '-_id -__v'

// Returns the numeric id from the URL, or null if it is not a positive integer.
function parseId (value) {
  const id = Number(value)
  return /^[1-9]\d*$/.test(value) && Number.isSafeInteger(id) ? id : null
}

// Keeps only the fields a client is allowed to set (id and extra fields are ignored).
function pickFormFields (body) {
  return {
    title: body.title.trim(),
    fields: normalizeFields(body.fields),
    openDate: new Date(body.openDate),
    closeDate: new Date(body.closeDate)
  }
}

// GET /api/forms (optional filter: ?associationId=1)
export async function listForms (req, res, next) {
  try {
    const filter = {}
    if (req.query.associationId !== undefined) {
      const associationId = parseId(req.query.associationId)
      if (associationId === null) return res.status(200).json([])
      filter.associationId = associationId
    }
    const forms = await ApplicationForm.find(filter).sort({ id: 1 }).select(HIDDEN_FIELDS).lean()
    res.status(200).json(forms)
  } catch (err) {
    next(err)
  }
}

// GET /api/associations/:id/forms: only the forms open today (SDD §5)
export async function listOpenFormsOfAssociation (req, res, next) {
  try {
    const association = await findAssociationById(req.params.id)
    if (!association) return res.status(404).json(ASSOCIATION_NOT_FOUND)
    const now = new Date()
    const forms = await ApplicationForm.find({
      associationId: association.id,
      openDate: { $lte: now },
      closeDate: { $gte: now }
    }).sort({ id: 1 }).select(HIDDEN_FIELDS).lean()
    res.status(200).json(forms)
  } catch (err) {
    next(err)
  }
}

export async function getForm (req, res, next) {
  try {
    const id = parseId(req.params.id)
    if (id === null) return res.status(404).json(NOT_FOUND)
    const form = await ApplicationForm.findOne({ id }).select(HIDDEN_FIELDS).lean()
    if (!form) return res.status(404).json(NOT_FOUND)
    res.status(200).json(form)
  } catch (err) {
    next(err)
  }
}

export async function createForm (req, res, next) {
  try {
    const error = validateApplicationForm(req.body)
    if (error) return res.status(400).json({ error })

    // The form must belong to an existing association
    const association = await findAssociationById(req.body.associationId)
    if (!association) return res.status(404).json(ASSOCIATION_NOT_FOUND)

    const created = await ApplicationForm.create({
      associationId: association.id,
      ...pickFormFields(req.body)
    })
    res.location(`/api/forms/${created.id}`).status(201).json(created)
  } catch (err) {
    next(err)
  }
}

// PUT replaces the whole form; its id and associationId never change.
export async function updateForm (req, res, next) {
  try {
    const id = parseId(req.params.id)
    if (id === null) return res.status(404).json(NOT_FOUND)
    const error = validateApplicationForm(req.body, { withAssociation: false })
    if (error) return res.status(400).json({ error })

    const updated = await ApplicationForm.findOneAndUpdate({ id }, pickFormFields(req.body), {
      returnDocument: 'after',
      runValidators: true
    }).select(HIDDEN_FIELDS).lean()
    if (!updated) return res.status(404).json(NOT_FOUND)
    res.status(200).json(updated)
  } catch (err) {
    next(err)
  }
}

export async function deleteForm (req, res, next) {
  try {
    const id = parseId(req.params.id)
    const deleted = id === null ? null : await ApplicationForm.findOneAndDelete({ id })
    if (!deleted) return res.status(404).json(NOT_FOUND)
    res.status(204).end()
  } catch (err) {
    next(err)
  }
}
