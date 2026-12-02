/**
 * JSON Web Tokens (SDD §5: POST /api/auth/login returns a JWT).
 * The secret comes from JWT_SECRET; it is mandatory in production.
 */
import jwt from 'jsonwebtoken'

const DEV_SECRET = 'devincirecruit-dev-secret-change-me'
export const TOKEN_LIFETIME = '8h'

let warned = false

function secret () {
  if (process.env.JWT_SECRET) return process.env.JWT_SECRET
  if (process.env.NODE_ENV === 'production') throw new Error('JWT_SECRET is required in production')
  if (!warned && process.env.NODE_ENV !== 'test') {
    console.warn('JWT_SECRET is not set: using an insecure development secret')
    warned = true
  }
  return DEV_SECRET
}

/**
 * Claims carried by the token (the API trusts them until the token expires):
 * sub (account id), role, name, email, studentId (students), associationId (board members).
 */
export function signToken (account) {
  const claims = {
    role: account.role,
    name: account.name,
    email: account.email,
    ...(account.studentId != null ? { studentId: account.studentId } : {}),
    ...(account.associationId != null ? { associationId: account.associationId } : {})
  }
  return jwt.sign(claims, secret(), { subject: String(account.id), expiresIn: TOKEN_LIFETIME })
}

/** Returns the user described by a token, or null if it is invalid or expired. */
export function verifyToken (token) {
  try {
    const { sub, role, name, email, studentId, associationId } = jwt.verify(token, secret())
    return { id: Number(sub), role, name, email, studentId: studentId ?? null, associationId: associationId ?? null }
  } catch {
    return null
  }
}
