import { describe, it, expect } from 'vitest'
import { isValidAssociation } from '../../src/utils/associationValidation.js'

const validAssociation = {
  name: 'Vinci Racing Team',
  description: 'A student team bringing together motorsport and engineering enthusiasts.',
  category: 'Engineering',
  logoUrl: 'https://example.com/logos/vinci-racing-team.png'
}

describe('isValidAssociation', () => {
  it('returns true for a valid association object', () => {
    expect(isValidAssociation(validAssociation)).toBe(true)
  })

  it('returns false if data is missing', () => {
    expect(isValidAssociation(null)).toBe(false)
  })

  it.each(['name', 'description', 'category', 'logoUrl'])('returns false if %s is missing', field => {
    const association = { ...validAssociation }
    delete association[field]
    expect(isValidAssociation(association)).toBe(false)
  })

  it('returns false if a field is not a string', () => {
    expect(isValidAssociation({ ...validAssociation, category: 42 })).toBe(false)
  })

  it('returns false if a field is an empty string', () => {
    expect(isValidAssociation({ ...validAssociation, name: '   ' })).toBe(false)
  })
})
