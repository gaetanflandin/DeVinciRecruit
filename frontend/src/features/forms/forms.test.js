import { describe, expect, it } from 'vitest'
import { validateFormDefinition } from '../../lib/validation'
import { formStatus } from './status'
import { FORM_TEMPLATES } from './templates'

describe('formStatus', () => {
  const form = { openDate: '2026-10-01', closeDate: '2026-10-31T00:00:00.000Z' }

  it('dépend de la date du jour', () => {
    expect(formStatus(form, '2026-09-30')).toBe('upcoming')
    expect(formStatus(form, '2026-10-01')).toBe('open')
    expect(formStatus(form, '2026-10-31')).toBe('open')
    expect(formStatus(form, '2026-11-01')).toBe('closed')
  })
})

describe('modèles de formulaires', () => {
  it.each(FORM_TEMPLATES.map((template) => [template.name, template]))('« %s » respecte les règles du backend', (_, template) => {
    const fields = template.fields.map((field, index) => ({ ...field, key: String(index), options: field.options ?? [] }))
    const result = validateFormDefinition({ title: template.name, openDate: '2026-10-01', closeDate: '2026-10-31', fields })
    expect(result).toEqual({ errors: {}, fieldErrors: {} })
  })

  it('ont des identifiants uniques', () => {
    const ids = FORM_TEMPLATES.map((template) => template.id)
    expect(new Set(ids).size).toBe(ids.length)
  })
})
