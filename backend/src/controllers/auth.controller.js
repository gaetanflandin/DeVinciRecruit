/**
 * Authentication API (SDD §3.2 AuthService, §5 /api/auth/*).
 *  POST /api/auth/register/student      student account + profile (school email only)
 *  POST /api/auth/register/association  association + its president account
 *  POST /api/auth/login                 returns { token, user }
 *  GET  /api/auth/me                    current account
 *  PUT  /api/auth/password              change own password
 * Board management (president of the association, or admin):
 *  GET/POST /api/associations/:id/members, DELETE /api/associations/:id/members/:accountId
 */
import Account, { BOARD_ROLES } from '../models/account.model.js'
import Association from '../models/association.model.js'
import Student from '../models/student.model.js'
import { canLeadAssociation, canManageAssociation, forbidden, httpError } from '../middleware/auth.js'
import { ASSOCIATION_FIELDS, isValidAssociation } from '../utils/associationValidation.js'
import { hashPassword, isValidPassword, PASSWORD_MIN_LENGTH, verifyPassword } from '../utils/password.js'
import { isValidEmail, isValidStudent, STUDENT_FIELDS } from '../utils/studentValidation.js'
import { signToken } from '../utils/token.js'
import { parseAssociationId } from './association.controller.js'

// SRS §3.1.3: students join with their school email
export const schoolDomain = () => (process.env.SCHOOL_EMAIL_DOMAIN || 'edu.devinci.fr').toLowerCase()
export const isSchoolEmail = (email) => String(email).trim().toLowerCase().endsWith(`@${schoolDomain()}`)

const INVALID_CREDENTIALS = 'Invalid email or password'
const passwordError = () => httpError(400, `Password must be at least ${PASSWORD_MIN_LENGTH} characters`)
const emailTaken = () => httpError(409, 'An account with this email already exists')

const clean = (value) => String(value ?? '').trim()

async function publicUser (account) {
  const user = account.toJSON ? account.toJSON() : { ...account }
  delete user.passwordHash
  delete user._id
  if (account.associationId != null) {
    const association = await Association.findOne({ id: account.associationId }).select('name').lean()
    user.associationName = association?.name ?? null
  }
  return user
}

async function authResponse (account) {
  return { token: signToken(account), user: await publicUser(account) }
}

async function createAccount ({ email, password, role, name, studentId = null, associationId = null }) {
  return Account.create({ email: clean(email).toLowerCase(), passwordHash: await hashPassword(password), role, name: clean(name), studentId, associationId })
}

export async function registerStudent (req, res, next) {
  const body = req.body ?? {}
  if (!isValidStudent(body)) return next(httpError(400, 'Missing or invalid student fields'))
  if (!isSchoolEmail(body.email)) return next(httpError(400, `Email must be a school address (@${schoolDomain()})`))
  if (!isValidPassword(body.password)) return next(passwordError())
  const email = clean(body.email).toLowerCase()
  if (await Account.exists({ email })) return next(emailTaken())

  let student
  try {
    const profile = Object.fromEntries(STUDENT_FIELDS.map((field) => [field, field === 'year' ? Number(body.year) : clean(body[field])]))
    student = await Student.create({ ...profile, email })
  } catch (err) {
    if (err?.code === 11000) return next(httpError(409, 'A student with this email or studentId already exists'))
    return next(err)
  }

  try {
    const account = await createAccount({ email, password: body.password, role: 'student', name: `${student.firstName} ${student.lastName}`, studentId: student.id })
    res.status(201).json(await authResponse(account))
  } catch (err) {
    // Keep the database consistent: no profile without its account
    await Student.deleteOne({ id: student.id })
    next(err?.code === 11000 ? emailTaken() : err)
  }
}

export async function registerAssociation (req, res, next) {
  const body = req.body ?? {}
  if (!isValidAssociation(body.association)) return next(httpError(400, 'name, description, category and logoUrl must be non-empty strings'))
  if (!clean(body.name)) return next(httpError(400, 'name is required'))
  if (!isValidEmail(body.email)) return next(httpError(400, 'Invalid email'))
  if (!isValidPassword(body.password)) return next(passwordError())
  const email = clean(body.email).toLowerCase()
  if (await Account.exists({ email })) return next(emailTaken())

  const association = await Association.create(Object.fromEntries(ASSOCIATION_FIELDS.map((field) => [field, clean(body.association[field])])))
  try {
    const account = await createAccount({ email, password: body.password, role: 'president', name: body.name, associationId: association.id })
    res.status(201).json(await authResponse(account))
  } catch (err) {
    await Association.deleteOne({ id: association.id })
    next(err?.code === 11000 ? emailTaken() : err)
  }
}

export async function login (req, res, next) {
  const { email, password } = req.body ?? {}
  if (typeof email !== 'string' || typeof password !== 'string') return next(httpError(400, 'email and password are required'))

  const account = await Account.findOne({ email: clean(email).toLowerCase() })
  if (!account || !(await verifyPassword(password, account.passwordHash))) return next(httpError(401, INVALID_CREDENTIALS))

  // A deleted student profile or association can no longer sign in
  if (account.role === 'student' && !(await Student.exists({ id: account.studentId, deletedAt: null }))) return next(httpError(401, INVALID_CREDENTIALS))
  if (BOARD_ROLES.includes(account.role) && !(await Association.exists({ id: account.associationId }))) return next(httpError(401, INVALID_CREDENTIALS))

  res.status(200).json(await authResponse(account))
}

export async function me (req, res, next) {
  const account = await Account.findOne({ id: req.user.id })
  if (!account) return next(httpError(401, 'Account not found'))
  res.status(200).json(await publicUser(account))
}

export async function changePassword (req, res, next) {
  const { currentPassword, newPassword } = req.body ?? {}
  if (!isValidPassword(newPassword)) return next(passwordError())
  const account = await Account.findOne({ id: req.user.id })
  if (!account) return next(httpError(401, 'Account not found'))
  if (!(await verifyPassword(currentPassword, account.passwordHash))) return next(httpError(400, 'Current password is incorrect'))
  account.passwordHash = await hashPassword(newPassword)
  await account.save()
  res.status(204).end()
}

// --- Board members ---------------------------------------------------------

async function findAssociationOr404 (req, next) {
  const id = parseAssociationId(req.params.id)
  const association = id === null ? null : await Association.findOne({ id }).lean()
  if (!association) next(httpError(404, 'Association not found'))
  return association
}

export async function listMembers (req, res, next) {
  const association = await findAssociationOr404(req, next)
  if (!association) return
  if (!canManageAssociation(req.user, association.id)) return next(forbidden())
  const members = await Account.find({ associationId: association.id, role: { $in: BOARD_ROLES } }).sort({ id: 1 })
  res.status(200).json(members.map((member) => member.toJSON()))
}

export async function addMember (req, res, next) {
  const association = await findAssociationOr404(req, next)
  if (!association) return
  if (!canLeadAssociation(req.user, association.id)) return next(forbidden('Only the president can manage the board'))

  const { name, email, password, role = 'member' } = req.body ?? {}
  if (!BOARD_ROLES.includes(role)) return next(httpError(400, 'role must be member or president'))
  // Only an administrator can appoint a president
  if (role === 'president' && req.user.role !== 'admin') return next(forbidden('Only an administrator can appoint a president'))
  if (!clean(name)) return next(httpError(400, 'name is required'))
  if (!isValidEmail(email)) return next(httpError(400, 'Invalid email'))
  if (!isValidPassword(password)) return next(passwordError())
  if (await Account.exists({ email: clean(email).toLowerCase() })) return next(emailTaken())

  try {
    const account = await createAccount({ email, password, role, name, associationId: association.id })
    res.status(201).json(account.toJSON())
  } catch (err) {
    next(err?.code === 11000 ? emailTaken() : err)
  }
}

export async function removeMember (req, res, next) {
  const association = await findAssociationOr404(req, next)
  if (!association) return
  if (!canLeadAssociation(req.user, association.id)) return next(forbidden('Only the president can manage the board'))

  const accountId = Number(req.params.accountId)
  const member = await Account.findOne({ id: Number.isSafeInteger(accountId) ? accountId : -1, associationId: association.id, role: { $in: BOARD_ROLES } })
  if (!member) return next(httpError(404, 'Member not found'))
  if (member.id === req.user.id) return next(httpError(409, 'You cannot remove your own account'))
  if (member.role === 'president' && req.user.role !== 'admin') return next(forbidden('Only an administrator can remove a president'))

  await Account.deleteOne({ id: member.id })
  res.status(204).end()
}
