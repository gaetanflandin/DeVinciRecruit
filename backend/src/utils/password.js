/**
 * Password hashing with scrypt (built into Node.js, no native dependency).
 * Stored format: "scrypt$<salt hex>$<hash hex>".
 */
import { randomBytes, scrypt, timingSafeEqual } from 'node:crypto'
import { promisify } from 'node:util'

const scryptAsync = promisify(scrypt)
const KEY_LENGTH = 64

export const PASSWORD_MIN_LENGTH = 8

export function isValidPassword (password) {
  return typeof password === 'string' && password.length >= PASSWORD_MIN_LENGTH && password.length <= 128
}

export async function hashPassword (password) {
  const salt = randomBytes(16).toString('hex')
  const hash = await scryptAsync(password, salt, KEY_LENGTH)
  return `scrypt$${salt}$${hash.toString('hex')}`
}

export async function verifyPassword (password, stored) {
  const [scheme, salt, hashHex] = String(stored ?? '').split('$')
  if (scheme !== 'scrypt' || !salt || !hashHex || typeof password !== 'string') return false
  const expected = Buffer.from(hashHex, 'hex')
  const actual = await scryptAsync(password, salt, expected.length)
  return expected.length === actual.length && timingSafeEqual(expected, actual)
}
