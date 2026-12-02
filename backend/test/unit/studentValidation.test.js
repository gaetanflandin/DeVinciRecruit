import { describe, it, expect } from 'vitest'
import {
  hasAllStudentFields,
  isValidStudent,
  isValidStudentUpdate,
  isValidYear,
  isValidEmail
} from '../../src/utils/studentValidation.js'

const validStudent = {
  firstName: 'Alice',
  lastName: 'Martin',
  email: 'alice.martin@edu.devinci.fr',
  studentId: 'E2024001',
  program: 'Data & IA',
  year: 3
}

describe('isValidStudent', () => {
  it('returns true for a valid student object', () => {
    expect(isValidStudent(validStudent)).toBe(true)
  })

  it('accepts the year as a numeric string', () => {
    expect(isValidStudent({ ...validStudent, year: '4' })).toBe(true)
  })

  it('returns false if data is missing', () => {
    expect(isValidStudent(null)).toBe(false)
  })

  it.each(['firstName', 'lastName', 'email', 'studentId', 'program', 'year'])(
    'returns false if %s is missing', field => {
      const student = { ...validStudent }
      delete student[field]
      expect(hasAllStudentFields(student)).toBe(false)
      expect(isValidStudent(student)).toBe(false)
    }
  )

  it('returns false if a text field is not a string', () => {
    expect(isValidStudent({ ...validStudent, program: 42 })).toBe(false)
  })

  it('returns false for an invalid email', () => {
    expect(isValidStudent({ ...validStudent, email: 'not-an-email' })).toBe(false)
  })
})

describe('isValidYear', () => {
  it.each([1, 5, '3'])('accepts %s', year => {
    expect(isValidYear(year)).toBe(true)
  })

  it.each([0, 6, 2.5, 'abc', '', null, undefined, []])('rejects %s', year => {
    expect(isValidYear(year)).toBe(false)
  })
})

describe('isValidEmail', () => {
  it('accepts a valid email', () => {
    expect(isValidEmail('bob@edu.devinci.fr')).toBe(true)
  })

  it.each(['bob', 'bob@', '@devinci.fr', 42])('rejects %s', email => {
    expect(isValidEmail(email)).toBe(false)
  })
})

describe('isValidStudentUpdate', () => {
  it('returns true when updating a single valid field', () => {
    expect(isValidStudentUpdate({ year: 5 })).toBe(true)
  })

  it('returns false if data is missing', () => {
    expect(isValidStudentUpdate(null)).toBe(false)
  })

  it('returns false when no known field is sent', () => {
    expect(isValidStudentUpdate({ age: 21 })).toBe(false)
  })

  it('returns false when a sent field is invalid', () => {
    expect(isValidStudentUpdate({ year: 9 })).toBe(false)
    expect(isValidStudentUpdate({ firstName: '' })).toBe(false)
  })
})
