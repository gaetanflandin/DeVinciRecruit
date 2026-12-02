import Application from '../src/models/application.model.js'
import Form from '../src/models/form.model.js'
import Interview from '../src/models/interview.model.js'
import Counter from '../src/models/counter.model.js'
import request from './helpers/adminRequest.js'
import { beforeAll, afterAll, beforeEach, describe, expect, it, vi } from 'vitest'
import Association from '../src/models/association.model.js'
import Student from '../src/models/student.model.js'
import { openTestDb, closeTestDb } from './testDb.js'

let app
const association = { name: 'Test', description: 'Test', category: 'Test', logoUrl: 'https://example.com' }
const form = { associationId: 1, title: 'Form', fields: [{ name: 'message', type: 'text' }], openDate: '2026-01-01', closeDate: '2027-01-01' }
const application = { associationId: 1, firstName: 'Alice', lastName: 'Martin', email: 'alice@example.com', year: 3, major: 'Maths', motivation: 'I would like to help the association.' }
const interview = { associationId: 1, roomId: 2, date: '2035-02-01', startTime: '10:00', endTime: '10:30' }

beforeAll(async () => {
  await openTestDb('references')
  await Association.create(association)
  await Association.create({ ...association, name: 'Other' })
  await Student.create({ firstName: 'Alice', lastName: 'Martin', email: 'alice@example.com', studentId: 'E2024001', program: 'ESILV', year: 3 })
})
afterAll(closeTestDb)
beforeEach(async () => {
  await Promise.all([Application.deleteMany({}), Form.deleteMany({}), Interview.deleteMany({}), Counter.deleteMany({ _id: { $in: ['applications', 'forms', 'interviews'] } })])
  vi.resetModules()
  app = (await import('../src/app.js')).default
})

describe('Cross-entity integrity', () => {
  it('rejects unknown associations for forms and interviews', async () => {
    expect((await request(app).post('/api/forms').send({ ...form, associationId: 999 })).status).toBe(404)
    expect((await request(app).post('/api/interviews').send({ ...interview, associationId: 999 })).status).toBe(404)
  })

  it('rejects forms belonging to another association', async () => {
    const created = await request(app).post('/api/forms').send({ ...form, associationId: 2 })
    const res = await request(app).post('/api/applications').send({ ...application, formId: created.body.id })
    expect(res.status).toBe(400)
  })

  it('rejects a missing student and protects a booked student from deletion', async () => {
    const created = await request(app).post('/api/interviews').send(interview)
    expect((await request(app).post(`/api/interviews/${created.body.id}/book`).send({ studentId: 999 })).status).toBe(404)
    expect((await request(app).post(`/api/interviews/${created.body.id}/book`).send({ studentId: 1 })).status).toBe(200)
    expect((await request(app).delete('/api/students/1')).status).toBe(409)
  })

  it('prevents deletion of an association referenced by a form', async () => {
    expect((await request(app).post('/api/forms').send({ ...form, associationId: 2 })).status).toBe(201)
    expect((await request(app).delete('/api/associations/2')).status).toBe(409)
  })

  it.each(['2026-02-30', 'not-a-date'])('rejects invalid interview date %s on POST and PUT', async date => {
    expect((await request(app).post('/api/interviews').send({ ...interview, date })).status).toBe(400)
    const created = await request(app).post('/api/interviews').send(interview)
    expect((await request(app).put(`/api/interviews/${created.body.id}`).send({ date })).status).toBe(400)
  })

  it('rejects invalid interview hours on PUT', async () => {
    const created = await request(app).post('/api/interviews').send(interview)
    expect((await request(app).put(`/api/interviews/${created.body.id}`).send({ startTime: '25:00' })).status).toBe(400)
  })

  it('validates student email and study year on create and update', async () => {
    const valid = { firstName: 'Bob', lastName: 'Durand', email: 'bob@example.com', studentId: 'E2024002', program: 'ESILV', year: 3 }
    expect((await request(app).post('/api/students').send({ ...valid, email: 'bad' })).status).toBe(400)
    expect((await request(app).post('/api/students').send({ ...valid, year: '6' })).status).toBe(400)
    expect((await request(app).put('/api/students/1').send({ email: 'bad' })).status).toBe(400)
    expect((await request(app).put('/api/students/1').send({ year: '0' })).status).toBe(400)
  })
})
