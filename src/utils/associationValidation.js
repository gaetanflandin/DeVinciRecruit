const REQUIRED_FIELDS = ['name', 'description', 'category', 'logoUrl']

/**
 * Returns true when every required field is a non-empty string.
 */
export function isValidAssociation (data) {
  if (!data) return false
  return REQUIRED_FIELDS.every(field =>
    typeof data[field] === 'string' && data[field].trim().length > 0
  )
}
