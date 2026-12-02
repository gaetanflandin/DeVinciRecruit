import { FIELD_TYPES } from '../models/applicationForm.model.js'

function isNonEmptyString (value) {
  return typeof value === 'string' && value.trim().length > 0
}

// Accepts 1 or "1": a positive integer.
export function isValidAssociationId (value) {
  if (typeof value !== 'number' && typeof value !== 'string') return false
  return /^[1-9]\d*$/.test(String(value).trim()) && Number.isSafeInteger(Number(value))
}

// Accepts "2026-09-01" or "2026-09-01T10:00:00Z".
export function isValidDate (value) {
  return isNonEmptyString(value) && !Number.isNaN(new Date(value).getTime())
}

/**
 * Returns an error message for one question of the form, or null if it is valid.
 */
export function validateField (field, index) {
  const where = `fields[${index}]`
  if (!field || typeof field !== 'object' || Array.isArray(field)) return `${where} must be an object`
  if (!isNonEmptyString(field.label)) return `${where}.label is required`
  if (field.type !== undefined && !FIELD_TYPES.includes(field.type)) {
    return `${where}.type must be one of: ${FIELD_TYPES.join(', ')}`
  }
  if (field.required !== undefined && typeof field.required !== 'boolean') {
    return `${where}.required must be true or false`
  }
  if (field.type === 'select') {
    if (!Array.isArray(field.options) || field.options.length === 0 || !field.options.every(isNonEmptyString)) {
      return `${where}.options must be a non-empty list of strings for a select field`
    }
  }
  return null
}

/**
 * Returns an error message, or null if the form is valid.
 * `withAssociation: false` is used for PUT, where the association cannot change.
 */
export function validateApplicationForm (data, { withAssociation = true } = {}) {
  if (!data || typeof data !== 'object') return 'Request body is required'
  if (withAssociation && !isValidAssociationId(data.associationId)) {
    return 'associationId must be a positive integer'
  }
  if (!isNonEmptyString(data.title)) return 'title is required'
  if (!Array.isArray(data.fields) || data.fields.length === 0) {
    return 'fields must be a non-empty list of questions'
  }
  for (const [index, field] of data.fields.entries()) {
    const error = validateField(field, index)
    if (error) return error
  }
  if (!isValidDate(data.openDate)) return 'openDate must be a valid date'
  if (!isValidDate(data.closeDate)) return 'closeDate must be a valid date'
  if (new Date(data.openDate) >= new Date(data.closeDate)) {
    return 'closeDate must be after openDate'
  }
  return null
}

/**
 * Keeps only the known properties of each question (extra properties are ignored).
 */
export function normalizeFields (fields) {
  return fields.map(field => ({
    label: field.label.trim(),
    type: field.type ?? 'text',
    required: field.required ?? false,
    ...(field.type === 'select' ? { options: field.options.map(option => option.trim()) } : {})
  }))
}
