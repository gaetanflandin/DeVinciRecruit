import { describe, expect, it } from 'vitest'
import Application from '../../src/models/application.model.js'
import Form from '../../src/models/form.model.js'
import Interview from '../../src/models/interview.model.js'

describe('Recruitment model validation', () => {
  it('rejects an application with an invalid study year', async () => {
    const doc = new Application({ associationId: 1, associationName: 'Test', firstName: 'A', lastName: 'B', email: 'a@example.com', year: 6, major: 'Engineering', motivation: 'A sufficiently long motivation.' })
    await expect(doc.validate()).rejects.toThrow('year')
  })

  it('rejects unsupported application statuses', async () => {
    const doc = new Application({ associationId: 1, associationName: 'Test', firstName: 'A', lastName: 'B', email: 'a@example.com', year: 3, major: 'Engineering', motivation: 'A sufficiently long motivation.', status: 'invalid' })
    await expect(doc.validate()).rejects.toThrow('status')
  })

  it('rejects unsupported form field types', async () => {
    const doc = new Form({ associationId: 1, title: 'Test', fields: [{ name: 'test', type: 'invalid' }], openDate: '2026-01-01', closeDate: '2027-01-01' })
    await expect(doc.validate()).rejects.toThrow('fields.0.type')
  })

  it('requires the interview room', async () => {
    const doc = new Interview({ associationId: 1, date: '2035-01-01', startTime: '10:00', endTime: '11:00' })
    await expect(doc.validate()).rejects.toThrow('roomId')
  })
})
