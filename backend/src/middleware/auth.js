/**
 * Authentication and role-based access control (SRS §3.2.2 RBAC).
 * - authenticate: reads "Authorization: Bearer <token>" and sets req.user (or leaves it null).
 * - requireAuth / requireRole: route guards.
 * - can*: ownership checks used by controllers.
 * Reads stay public; only sensitive actions require a token.
 */
import { BOARD_ROLES } from '../models/account.model.js'
import { verifyToken } from '../utils/token.js'

export function httpError (status, message) {
  return Object.assign(new Error(message), { status })
}

export const unauthenticated = () => httpError(401, 'Authentication required')
export const forbidden = (message = 'You are not allowed to perform this action') => httpError(403, message)

export function authenticate (req, _res, next) {
  req.user = null
  const header = req.get('Authorization')
  if (!header) return next()
  const [scheme, token] = header.split(' ')
  const user = scheme === 'Bearer' && token ? verifyToken(token) : null
  if (!user) return next(httpError(401, 'Invalid or expired token'))
  req.user = user
  next()
}

export function requireAuth (req, _res, next) {
  next(req.user ? undefined : unauthenticated())
}

export function requireRole (...roles) {
  return (req, _res, next) => {
    if (!req.user) return next(unauthenticated())
    next(roles.includes(req.user.role) ? undefined : forbidden())
  }
}

export const isAdmin = (user) => user?.role === 'admin'

/** Board member (member or president) of this association, or admin. */
export const canManageAssociation = (user, associationId) =>
  isAdmin(user) || (BOARD_ROLES.includes(user?.role) && user.associationId === Number(associationId))

/** President of this association, or admin. */
export const canLeadAssociation = (user, associationId) =>
  isAdmin(user) || (user?.role === 'president' && user.associationId === Number(associationId))

/** The student owning this profile, or admin. */
export const canActAsStudent = (user, studentId) =>
  isAdmin(user) || (user?.role === 'student' && user.studentId === Number(studentId))
