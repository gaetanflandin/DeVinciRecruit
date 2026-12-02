import request from '../helpers/adminRequest.js'
import { bearer, president } from '../helpers/auth.js'
import { beforeAll, afterAll, beforeEach, describe, expect, it, vi } from 'vitest'
import Association from '../../src/models/association.model.js'
import Student from '../../src/models/student.model.js'
import Application from '../../src/models/application.model.js'
import Form from '../../src/models/form.model.js'
import Interview from '../../src/models/interview.model.js'
import Counter from '../../src/models/counter.model.js'
import { openTestDb, closeTestDb } from '../testDb.js'

let app
const form = { associationId: 1, title: 'Recruitment', fields: [{ name: 'motivation', type: 'text' }], openDate: '2026-01-01', closeDate: '2027-01-01' }
const application = { associationId: 1, firstName: 'Alice', lastName: 'Martin', email: 'alice@example.com', year: 3, major: 'Engineering', motivation: 'I would like to contribute to this association.' }
const interview = { associationId: 1, roomId: 1, date: '2035-01-01', startTime: '10:00', endTime: '11:00' }

beforeAll(async () => {
  await openTestDb('mongoose_entities')
  await Association.create({ name: 'Association', description: 'Description', category: 'Test', logoUrl: 'https://example.com' })
  await Student.create({ firstName: 'Alice', lastName: 'Martin', email: 'alice@example.com', studentId: 'E2024001', program: 'ESILV', year: 3 })
  await Promise.all([Application.init(), Form.init(), Interview.init()])
})
afterAll(closeTestDb)
beforeEach(async () => {
  await Promise.all([Application.deleteMany({}), Form.deleteMany({}), Interview.deleteMany({}), Counter.deleteMany({ _id: { $in: ['applications', 'forms', 'interviews'] } })])
  vi.resetModules()
  app = (await import('../../src/app.js')).default
})

describe('MongoDB persistence of recruitment entities', () => {
  it('persists linked applications, forms and decisions after app reload', async () => {
    const createdForm = await request(app).post('/api/forms').send(form)
    const created = await request(app).post('/api/applications').send({ ...application, formId: createdForm.body.id })
    expect(created.status).toBe(201)
    const decision = await request(app).patch(`/api/applications/${created.body.id}/decision`).set(bearer(president(1, { name: 'president-1' }))).send({ decision: 'accepted' })
    expect(decision.status).toBe(200)
    expect(await Application.findOne({ id: created.body.id }).lean()).toMatchObject({ formId: createdForm.body.id, status: 'accepted', decidedBy: 'president-1', decidedAt: expect.any(Date) })
    vi.resetModules()
    const reloaded = (await import('../../src/app.js')).default
    expect((await request(reloaded).get(`/api/forms/${createdForm.body.id}`)).status).toBe(200)
    expect((await request(reloaded).get(`/api/applications/${created.body.id}`)).body).toMatchObject({ formId: createdForm.body.id, status: 'accepted', decidedBy: 'president-1' })
    expect((await request(reloaded).delete(`/api/forms/${createdForm.body.id}`)).status).toBe(409)
    expect((await request(reloaded).delete(`/api/applications/${created.body.id}`)).status).toBe(204)
    expect((await request(reloaded).delete(`/api/forms/${createdForm.body.id}`)).status).toBe(204)
  })

  it('persists bookings after app reload and prevents a second booking', async () => {
    const created = await request(app).post('/api/interviews').send(interview)
    expect(created.status).toBe(201)
    const responses = await Promise.all([1, 1].map(studentId => request(app).post(`/api/interviews/${created.body.id}/book`).send({ studentId })))
    expect(responses.map(res => res.status).sort()).toEqual([200, 409])
    vi.resetModules()
    const reloaded = (await import('../../src/app.js')).default
    expect((await request(reloaded).get(`/api/interviews/${created.body.id}`)).body).toMatchObject({ status: 'booked', studentId: 1 })
    expect(await Interview.findOne({ id: created.body.id }).lean()).toMatchObject({ status: 'booked', studentId: 1 })
    expect((await request(reloaded).delete(`/api/interviews/${created.body.id}`)).status).toBe(204)
  })

  it('normalizes email and enforces the compound uniqueness index', async () => {
    const one = await request(app).post('/api/applications').send({ ...application, email: ' ALICE@EXAMPLE.COM ' })
    expect(one.status).toBe(201)
    expect((await Application.findOne({ id: one.body.id }).lean()).email).toBe('alice@example.com')
    await expect(Application.create({ ...application, associationName: 'Association', email: 'ALICE@EXAMPLE.COM' })).rejects.toMatchObject({ code: 11000 })
  })

  it('supports useful association and availability query helpers', async () => {
    await request(app).post('/api/forms').send(form)
    await request(app).post('/api/applications').send(application)
    await request(app).post('/api/interviews').send(interview)
    expect(await Form.find().forAssociation(1)).toHaveLength(1)
    expect(await Application.find().forAssociation(1)).toHaveLength(1)
    expect(await Interview.find().available()).toHaveLength(1)
    expect(await Interview.find().overlapping(1, '2035-01-01', '10:30', '11:30')).toHaveLength(1)
    expect(await Interview.find().overlapping(1, '2035-01-01', '11:00', '11:30')).toHaveLength(0)
  })
  it('returns an empty result for a malformed association filter', async () => {
    const response = await request(app).get('/api/applications?associationId=not-a-number')
    expect(response.status).toBe(200)
    expect(response.body).toEqual([])
  })
})
