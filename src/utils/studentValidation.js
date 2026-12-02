export const STUDENT_FIELDS = ['name', 'email', 'school', 'year']

function isNonEmptyString (value) {
  return typeof value === 'string' && value.trim().length > 0
}

function validField (field, value) {
  if (!isNonEmptyString(value)) return false
  if (field === 'email') return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim())
  if (field === 'year') return /^[1-5]$/.test(value.trim())
  return true
}

/**
 * Returns true when every required field is a non-empty string (used for POST).
 */
export function isValidStudent (data) {
  if (!data) return false
  return STUDENT_FIELDS.every(field => validField(field, data[field]))
}

/**
 * Returns true when the fields sent for an update are valid (used for PUT):
 * at least one known field, and every known field sent is a non-empty string.
 */
export function isValidStudentUpdate (data) {
  if (!data) return false
  const fields = STUDENT_FIELDS.filter(field => field in data)
  if (fields.length === 0) return false
  return fields.every(field => validField(field, data[field]))
}
