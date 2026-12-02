import { describe, it, expect } from 'vitest'
import {
  validateApplicationForm,
  validateField,
  normalizeFields,
  isValidAssociationId,
  isValidDate
} from '../../src/utils/applicationFormValidation.js'

const validForm = {
  associationId: 1,
  title: 'Recrutement 2026',
  fields: [
    { label: 'Pourquoi nous rejoindre ?', type: 'textarea', required: true },
    { label: 'Pôle souhaité', type: 'select', options: ['Mécanique', 'Communication'] }
  ],
  openDate: '2026-09-01',
  closeDate: '2026-09-30'
}

describe('validateApplicationForm', () => {
  it('returns null for a valid form', () => {
    expect(validateApplicationForm(validForm)).toBeNull()
  })

  it('returns an error if data is missing', () => {
    expect(validateApplicationForm(null)).toBe('Request body is required')
  })

  it.each([0, -1, 'abc', 1.5, null])('rejects associationId %s', associationId => {
    expect(validateApplicationForm({ ...validForm, associationId })).toMatch(/associationId/)
  })

  it('does not check associationId when withAssociation is false (PUT)', () => {
    const { associationId, ...form } = validForm
    expect(validateApplicationForm(form, { withAssociation: false })).toBeNull()
  })

  it('rejects a missing title', () => {
    expect(validateApplicationForm({ ...validForm, title: '  ' })).toBe('title is required')
  })

  it.each([undefined, [], 'not a list'])('rejects fields = %s', fields => {
    expect(validateApplicationForm({ ...validForm, fields })).toMatch(/fields/)
  })

  it('rejects an invalid question', () => {
    const fields = [{ label: '' }]
    expect(validateApplicationForm({ ...validForm, fields })).toBe('fields[0].label is required')
  })

  it.each(['openDate', 'closeDate'])('rejects an invalid %s', field => {
    expect(validateApplicationForm({ ...validForm, [field]: 'not a date' })).toMatch(field)
  })

  it('rejects a closeDate before the openDate', () => {
    const form = { ...validForm, openDate: '2026-10-01', closeDate: '2026-09-01' }
    expect(validateApplicationForm(form)).toBe('closeDate must be after openDate')
  })
})

describe('validateField', () => {
  it('accepts a minimal question (label only)', () => {
    expect(validateField({ label: 'Nom' }, 0)).toBeNull()
  })

  it.each([null, 'text', []])('rejects a question that is not an object: %s', field => {
    expect(validateField(field, 2)).toBe('fields[2] must be an object')
  })

  it('rejects an unknown type', () => {
    expect(validateField({ label: 'Nom', type: 'video' }, 0)).toMatch(/type must be one of/)
  })

  it('rejects a non-boolean required', () => {
    expect(validateField({ label: 'Nom', required: 'yes' }, 0)).toMatch(/required/)
  })

  it.each([undefined, [], ['ok', '']])('rejects a select field with options = %s', options => {
    expect(validateField({ label: 'Pôle', type: 'select', options }, 0)).toMatch(/options/)
  })
})

describe('normalizeFields', () => {
  it('fills the default values and drops unknown properties', () => {
    const fields = normalizeFields([
      { label: ' Nom ', extra: true },
      { label: 'Pôle', type: 'select', options: [' A ', 'B'] }
    ])
    expect(fields).toEqual([
      { label: 'Nom', type: 'text', required: false },
      { label: 'Pôle', type: 'select', required: false, options: ['A', 'B'] }
    ])
  })
})

describe('small helpers', () => {
  it('isValidAssociationId accepts 1 and "2"', () => {
    expect(isValidAssociationId(1)).toBe(true)
    expect(isValidAssociationId('2')).toBe(true)
    expect(isValidAssociationId({})).toBe(false)
  })

  it('isValidDate accepts ISO dates only as strings', () => {
    expect(isValidDate('2026-09-01T10:00:00Z')).toBe(true)
    expect(isValidDate(20260901)).toBe(false)
  })
})
