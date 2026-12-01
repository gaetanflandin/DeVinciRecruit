import { describe, it, expect } from 'vitest'
import { isValidStudent, isValidStudentUpdate } from '../../src/utils/studentValidation.js'

const validStudent = {
  name: 'Alice Martin',
  email: 'alice.martin@example.com',
  school: 'ESILV',
  year: '3'
}

describe('isValidStudent', () => {
  it('returns true for a valid student object', () => {
    expect(isValidStudent(validStudent)).toBe(true)
  })

  it('returns false if data is missing', () => {
    expect(isValidStudent(null)).toBe(false)
  })

  it.each(['name', 'email', 'school', 'year'])('returns false if %s is missing', field => {
    const student = { ...validStudent }
    delete student[field]
    expect(isValidStudent(student)).toBe(false)
  })

  it('returns false if a field is not a string', () => {
    expect(isValidStudent({ ...validStudent, year: 3 })).toBe(false)
  })

  it('returns false if a field is an empty string', () => {
    expect(isValidStudent({ ...validStudent, school: '  ' })).toBe(false)
  })
})

describe('isValidStudentUpdate', () => {
  it('returns true when updating a single valid field', () => {
    expect(isValidStudentUpdate({ year: '5' })).toBe(true)
  })

  it('returns false if data is missing', () => {
    expect(isValidStudentUpdate(null)).toBe(false)
  })

  it('returns false when no known field is sent', () => {
    expect(isValidStudentUpdate({ age: 21 })).toBe(false)
  })

  it('returns false when a sent field is empty', () => {
    expect(isValidStudentUpdate({ year: '' })).toBe(false)
  })
})
