import Form from '../models/form.model.js'
import { hasApplicationsForForm } from './application.controller.js'
import { findAssociationById } from './association.controller.js'
import { canManageAssociation, forbidden } from '../middleware/auth.js'

export function findFormById (id) {
  return Form.findOne({ id: Number(id) }).select('-_id -createdAt -updatedAt').lean()
}

export function hasFormsForAssociation (id) {
  return Form.findOne().forAssociation(id).select('_id').lean()
}
const fieldTypes = ['text', 'textarea', 'email', 'number', 'date', 'select', 'checkbox']
const positiveId = value => Number.isSafeInteger(value) && value > 0
const nonempty = value => typeof value === 'string' && value.trim().length > 0
const fail = (status, message) => Object.assign(new Error(message), { status })

function validDate (value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}(T\d{2}:\d{2}:\d{2}(\.\d{3})?Z)?$/.test(value)) return false
  const date = new Date(value)
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value.slice(0, 10)
}

function formFrom (body) {
  if (!body || !positiveId(body.associationId) || !nonempty(body.title) ||
      (body.templateId !== undefined && !positiveId(body.templateId))) {
    throw fail(400, 'associationId and optional templateId must be positive integer IDs; title is required')
  }
  if (!validDate(body.openDate) || !validDate(body.closeDate) || new Date(body.openDate) >= new Date(body.closeDate)) {
    throw fail(400, 'Use valid ISO dates with openDate before closeDate')
  }
  if (!Array.isArray(body.fields) || body.fields.length === 0) {
    throw fail(400, 'fields must be a non-empty array')
  }
  const names = new Set()
  const fields = body.fields.map(field => {
    if (!field || !nonempty(field.name) || !fieldTypes.includes(field.type) ||
        (field.label !== undefined && !nonempty(field.label)) ||
        (field.required !== undefined && typeof field.required !== 'boolean')) {
      throw fail(400, 'Each field requires a name and supported type; label and required must be valid when supplied')
    }
    const name = field.name.trim()
    if (names.has(name)) throw fail(400, 'Field names must be unique')
    names.add(name)
    if ((field.type === 'select' || field.options !== undefined) &&
        (!Array.isArray(field.options) || field.options.length === 0 || !field.options.every(nonempty))) {
      throw fail(400, 'Select fields require non-empty string options')
    }
    return {
      name,
      type: field.type,
      ...(field.label !== undefined ? { label: field.label.trim() } : {}),
      ...(field.required !== undefined ? { required: field.required } : {}),
      ...(field.options !== undefined ? { options: field.options.map(option => option.trim()) } : {})
    }
  })
  return {
    associationId: body.associationId,
    ...(body.templateId !== undefined ? { templateId: body.templateId } : {}),
    title: body.title.trim(),
    fields,
    openDate: body.openDate,
    closeDate: body.closeDate
  }
}

export async function resolveForm (req, res, next, value) {
  try {
    const form = /^[1-9]\d*$/.test(value) && positiveId(Number(value)) ? await findFormById(value) : undefined
    if (!form) return next(fail(404, 'Application form not found'))
    res.locals.form = form
    next()
  } catch (err) { next(err) }
}

export async function listForms (_req, res) {
  res.status(200).json(await Form.find().select('-_id -createdAt -updatedAt').lean())
}
export function getForm (_req, res) { res.status(200).json(res.locals.form) }

export async function createForm (req, res, next) {
  const profile = formFrom(req.body)
  if (!canManageAssociation(req.user, profile.associationId)) return next(forbidden())
  if (!await findAssociationById(profile.associationId)) return next(fail(404, 'Association not found'))
  const form = await Form.create(profile)
  res.location(`/api/forms/${form.id}`).status(201).json(form)
}

export async function updateForm (req, res, next) {
  const profile = formFrom(req.body)
  const form = res.locals.form
  if (!canManageAssociation(req.user, form.associationId) || !canManageAssociation(req.user, profile.associationId)) return next(forbidden())
  if (profile.associationId !== form.associationId && await hasApplicationsForForm(form.id)) return next(fail(409, 'Cannot reassign a form referenced by student applications'))
  if (!await findAssociationById(profile.associationId)) return next(fail(404, 'Association not found'))
  const updated = await Form.findOneAndUpdate({ id: form.id }, { $set: profile, ...(profile.templateId === undefined ? { $unset: { templateId: 1 } } : {}) }, { returnDocument: 'after', runValidators: true }).select('-_id -createdAt -updatedAt').lean()
  res.status(200).json(updated)
}

export async function deleteForm (req, res, next) {
  const form = res.locals.form
  if (!canManageAssociation(req.user, form.associationId)) return next(forbidden())
  if (await hasApplicationsForForm(form.id)) return next(fail(409, 'Cannot delete a form referenced by student applications'))
  await Form.deleteOne({ id: form.id })
  res.status(204).end()
}
