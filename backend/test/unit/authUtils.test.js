import jwt from 'jsonwebtoken'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { canActAsStudent, canLeadAssociation, canManageAssociation, requireRole } from '../../src/middleware/auth.js'
import { hashPassword, isValidPassword, verifyPassword } from '../../src/utils/password.js'
import { signToken, verifyToken } from '../../src/utils/token.js'

describe('password hashing', () => {
  it('hashes with a random salt and verifies', async () => {
    const first = await hashPassword('motdepasse-1')
    const second = await hashPassword('motdepasse-1')
    expect(first).toMatch(/^scrypt\$[0-9a-f]{32}\$[0-9a-f]{128}$/)
    expect(first).not.toBe(second)
    expect(await verifyPassword('motdepasse-1', first)).toBe(true)
    expect(await verifyPassword('motdepasse-2', first)).toBe(false)
  })

  it('rejects malformed stored values', async () => {
    expect(await verifyPassword('x', undefined)).toBe(false)
    expect(await verifyPassword('x', 'md5$abc$def')).toBe(false)
    expect(await verifyPassword(undefined, await hashPassword('motdepasse-1'))).toBe(false)
  })

  it('requires 8 to 128 characters', () => {
    expect(isValidPassword('1234567')).toBe(false)
    expect(isValidPassword('12345678')).toBe(true)
    expect(isValidPassword('x'.repeat(129))).toBe(false)
    expect(isValidPassword(12345678)).toBe(false)
  })
})

describe('tokens', () => {
  afterEach(() => vi.unstubAllEnvs())

  it('round-trips the account claims', () => {
    const token = signToken({ id: 4, role: 'member', name: 'Chloé', email: 'c@devinci.fr', associationId: 2, studentId: null })
    expect(verifyToken(token)).toEqual({ id: 4, role: 'member', name: 'Chloé', email: 'c@devinci.fr', associationId: 2, studentId: null })
  })

  it('rejects a tampered, foreign or expired token', () => {
    expect(verifyToken('abc')).toBeNull()
    expect(verifyToken(jwt.sign({ role: 'admin' }, 'another-secret', { subject: '1' }))).toBeNull()
    vi.stubEnv('JWT_SECRET', 'test-secret')
    expect(verifyToken(jwt.sign({ role: 'admin' }, 'test-secret', { subject: '1', expiresIn: -10 }))).toBeNull()
  })

  it('requires JWT_SECRET in production', () => {
    vi.stubEnv('JWT_SECRET', '')
    vi.stubEnv('NODE_ENV', 'production')
    expect(() => signToken({ id: 1, role: 'admin', name: 'A', email: 'a@b.c' })).toThrow('JWT_SECRET is required')
  })

  it('warns once when the development secret is used', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    vi.stubEnv('JWT_SECRET', '')
    vi.stubEnv('NODE_ENV', 'development')
    signToken({ id: 1, role: 'admin', name: 'A', email: 'a@b.c' })
    signToken({ id: 1, role: 'admin', name: 'A', email: 'a@b.c' })
    expect(warn).toHaveBeenCalledTimes(1)
    warn.mockRestore()
  })
})

describe('access helpers', () => {
  const admin = { role: 'admin' }
  const president = { role: 'president', associationId: 1 }
  const member = { role: 'member', associationId: 1 }
  const student = { role: 'student', studentId: 5 }

  it('checks association ownership', () => {
    expect([admin, president, member, student].map((user) => canManageAssociation(user, '1'))).toEqual([true, true, true, false])
    expect([admin, president, member, student].map((user) => canLeadAssociation(user, 1))).toEqual([true, true, false, false])
    expect(canManageAssociation(member, 2)).toBe(false)
    expect(canManageAssociation(null, 1)).toBe(false)
  })

  it('checks student ownership', () => {
    expect(canActAsStudent(student, '5')).toBe(true)
    expect(canActAsStudent(student, 6)).toBe(false)
    expect(canActAsStudent(admin, 6)).toBe(true)
  })

  it('requireRole answers 401 without user and 403 with another role', () => {
    const next = vi.fn()
    requireRole('admin')({ user: null }, {}, next)
    requireRole('admin')({ user: student }, {}, next)
    requireRole('admin', 'student')({ user: student }, {}, next)
    expect(next.mock.calls.map(([err]) => err?.status)).toEqual([401, 403, undefined])
  })
})
