import Application from '../src/models/application.model.js'
import Form from '../src/models/form.model.js'
import Interview from '../src/models/interview.model.js'
import Counter from '../src/models/counter.model.js'
import Association from '../src/models/association.model.js'
import { openTestDb, closeTestDb } from './testDb.js'
import request from './helpers/adminRequest.js'
import { anonymous, bearer, member, president as presidentOf, student } from './helpers/auth.js'
import { beforeAll, afterAll, beforeEach, describe, expect, it, vi } from 'vitest'

let app
let application
// Token of the president of association 1 (the association of the test application)
const president = bearer(presidentOf(1, { name: 'president-1' }))
const endpoint = id => `/api/applications/${id}/decision`

beforeAll(async () => {
  await openTestDb('decisions')
  await Association.create({ name: 'Test association', description: 'Test fixture', category: 'Test', logoUrl: 'https://example.com/logo.png' })
})
afterAll(closeTestDb)

beforeEach(async () => {
  await Promise.all([Application.deleteMany({}), Form.deleteMany({}), Interview.deleteMany({}), Counter.deleteMany({ _id: { $in: ['applications', 'forms', 'interviews'] } })])
  vi.resetModules()
  app = (await import('../src/app.js')).default
  const res = await request(app).post('/api/applications').send({
    associationId: 1,
    firstName: 'Alice',
    lastName: 'Martin',
    email: 'decision@example.com',
    year: 3,
    major: 'Engineering',
    motivation: 'I would like to contribute to student association projects.'
  })
  expect(res.status).toBe(201)
  application = res.body
})

describe('Recruitment decisions', () => {
  it.each(['accepted', 'rejected'])('records a final %s decision in the existing application', async decision => {
    const before = Date.now()
    const res = await request(app).patch(endpoint(application.id)).set(president)
      .send({ decision, decidedBy: 'spoofed', decidedAt: 'spoofed', notes: 'Private evaluation' })
    expect(res.status).toBe(200)
    expect(res.body).toEqual({
      id: application.id,
      status: decision,
      decidedBy: 'president-1',
      decidedAt: expect.any(String)
    })
    expect(Date.parse(res.body.decidedAt)).toBeGreaterThanOrEqual(before)
    expect(Date.parse(res.body.decidedAt)).toBeLessThanOrEqual(Date.now())
    const stored = (await request(app).get(`/api/applications/${application.id}`)).body
    expect(stored).toEqual({ ...application, ...res.body })
    const list = (await request(app).get('/api/applications')).body
    expect(list).toContainEqual(stored)
    expect(JSON.stringify(list)).not.toContain('Private evaluation')
    expect(res.body).not.toHaveProperty('notes')
  })

  it('keeps pending decisions without final decision metadata', async () => {
    const res = await request(app).patch(endpoint(application.id)).set(president).send({ decision: 'pending' })
    expect(res.status).toBe(200)
    expect(res.body).toEqual({ id: application.id, status: 'pending', decidedBy: null, decidedAt: null })
  })

  it('clears final metadata when returning to pending', async () => {
    await request(app).patch(endpoint(application.id)).set(president).send({ decision: 'accepted' })
    const res = await request(app).patch(endpoint(application.id)).set(president).send({ decision: 'pending' })
    expect(res.status).toBe(200)
    expect(res.body).toMatchObject({ status: 'pending', decidedBy: null, decidedAt: null })
    expect((await request(app).get(`/api/applications/${application.id}`)).body).toMatchObject(res.body)
  })

  it.each([{}, { decision: 'accept' }, { decision: 'Accepted' }, { decision: '' },
    { decision: null }, { decision: 1 }, { decision: [] }, { decision: {} }, { status: 'accepted' }])(
    'rejects invalid body %j without changing the application', async body => {
      const res = await request(app).patch(endpoint(application.id)).set(president).send(body)
      expect(res.status).toBe(400)
      expect(res.body).toMatchObject({ error: true, message: expect.any(String) })
      expect((await request(app).get(`/api/applications/${application.id}`)).body).toEqual(application)
    }
  )

  it('rejects an absent body', async () => {
    const res = await request(app).patch(endpoint(application.id)).set(president)
    expect(res.status).toBe(400)
  })

  it.each(['9999', '1abc', '1.5', '-1', '9007199254740992'])(
    'returns 404 for missing or malformed application ID %s', async id => {
      const res = await request(app).patch(endpoint(id)).set(president).send({ decision: 'accepted' })
      expect(res.status).toBe(404)
      expect(res.body).toEqual({ error: true, message: 'Application not found' })
    }
  )

  it.each([
    ['no token', {}, 401],
    ['an invalid token', { Authorization: 'Bearer not-a-token' }, 401],
    ['a legacy demo header', { 'X-Demo-Role': 'president', 'X-Demo-User-Id': 'president-1' }, 401],
    ['a student', bearer(student(1, 'decision@example.com')), 403],
    ['a board member of the association', bearer(member(1)), 403],
    ['the president of another association', bearer(presidentOf(2)), 403]
  ])('refuses a decision sent with %s', async (_label, headers, status) => {
    const res = await anonymous(app).patch(endpoint(application.id)).set(headers)
      .send({ decision: 'accepted', role: 'president', decidedBy: 'president-1' })
    expect(res.status).toBe(status)
    expect(res.body).toMatchObject({ error: true })
    expect((await request(app).get(`/api/applications/${application.id}`)).body).toEqual(application)
  })

  it('records the name of the administrator who decides', async () => {
    const res = await request(app).patch(endpoint(application.id)).send({ decision: 'rejected' })
    expect(res.status).toBe(200)
    expect(res.body).toMatchObject({ status: 'rejected', decidedBy: 'Admin Test' })
  })
  it('rejects final status changes through PUT and preserves decision metadata', async () => {
    expect((await request(app).put(`/api/applications/${application.id}`).send({ status: 'accepted' })).status).toBe(403)
    await request(app).patch(endpoint(application.id)).set(president).send({ decision: 'accepted' })
    const res = await request(app).put(`/api/applications/${application.id}`).send({ status: 'pending' })
    expect(res.status).toBe(403)
    const stored = await request(app).get(`/api/applications/${application.id}`)
    expect(stored.body).toMatchObject({ status: 'accepted', decidedBy: 'president-1', decidedAt: expect.any(String) })
  })
})
