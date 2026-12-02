// Fields a client can send for a student (SDD §4).
export const STUDENT_FIELDS = ['firstName', 'lastName', 'email', 'studentId', 'program', 'year']

const TEXT_FIELDS = ['firstName', 'lastName', 'studentId', 'program']
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function isEmpty (value) {
  return value === undefined || value === null || String(value).trim() === ''
}

function isNonEmptyString (value) {
  return typeof value === 'string' && value.trim().length > 0
}

// Accepts 3 or "3": an integer between 1 and 5.
export function isValidYear (value) {
  if (typeof value !== 'number' && typeof value !== 'string') return false
  const year = Number(value)
  return String(value).trim() !== '' && Number.isInteger(year) && year >= 1 && year <= 5
}

export function isValidEmail (value) {
  return typeof value === 'string' && EMAIL_REGEX.test(value.trim())
}

// Checks the format of one field.
function isValidField (field, value) {
  if (field === 'email') return isValidEmail(value)
  if (field === 'year') return isValidYear(value)
  return TEXT_FIELDS.includes(field) && isNonEmptyString(value)
}

/**
 * Returns true when every required field is present (used for POST).
 */
export function hasAllStudentFields (data) {
  if (!data) return false
  return STUDENT_FIELDS.every(field => !isEmpty(data[field]))
}

/**
 * Returns true when every required field is present and valid (used for POST).
 */
export function isValidStudent (data) {
  if (!hasAllStudentFields(data)) return false
  return STUDENT_FIELDS.every(field => isValidField(field, data[field]))
}

/**
 * Returns true when the fields sent for an update are valid (used for PUT):
 * at least one known field, and every known field sent is valid.
 */
export function isValidStudentUpdate (data) {
  if (!data) return false
  const fields = STUDENT_FIELDS.filter(field => field in data)
  if (fields.length === 0) return false
  return fields.every(field => isValidField(field, data[field]))
}
