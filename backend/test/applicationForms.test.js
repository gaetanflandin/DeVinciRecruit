import request from 'supertest'
import { describe, it, expect, beforeAll, beforeEach, afterAll } from 'vitest'
import app from '../src/app.js'
import Association from '../src/models/association.model.js'
import ApplicationForm from '../src/models/applicationForm.model.js'
import Counter from '../src/models/counter.model.js'
import { connectToDb, disconnectFromDb } from '../src/db/mongo.js'

// Separate database on the same cluster, so real data is never deleted.
const TEST_DB = 'devincirecruit_test_forms'
const skip = !process.env.MONGODB_URI

const BASE = '/api/forms'
const DAY = 24 * 60 * 60 * 1000
const daysFromNow = days => new Date(Date.now() + days * DAY).toISOString()

// A form open today (opened yesterday, closes in 30 days)
const validForm = {
  associationId: 1,
  title: 'Recrutement 2026',
  fields: [
    { label: 'Pourquoi nous rejoindre ?', type: 'textarea', required: true },
    { label: 'Pôle souhaité', type: 'select', options: ['Mécanique', 'Communication'] }
  ],
  openDate: daysFromNow(-1),
  closeDate: daysFromNow(30)
}

const createForm = (overrides = {}) => request(app).post(BASE).send({ ...validForm, ...overrides })

beforeAll(async () => {
  if (skip) return
  await connectToDb(TEST_DB)
})

// Fresh fixture for every test: association 1 exists, no forms.
beforeEach(async () => {
  if (skip) return
  await Association.deleteMany({})
  await ApplicationForm.deleteMany({})
  await Counter.deleteMany({})
  await Association.create({
    name: 'Vinci Racing Team',
    description: 'A student team bringing together motorsport and engineering enthusiasts.',
    category: 'Engineering',
    logoUrl: 'https://example.com/logos/vinci-racing-team.png'
  })
})

afterAll(async () => {
  if (skip) return
  await Association.deleteMany({})
  await ApplicationForm.deleteMany({})
  await disconnectFromDb()
})

describe.skipIf(skip)('Application forms API - create and read', () => {
  it('POST creates a form with a numeric id and a Location header', async () => {
    const res = await createForm({ id: 99, extra: 'ignored' })
    expect(res.status).toBe(201)
    expect(res.body).toMatchObject({ id: 1, associationId: 1, title: 'Recrutement 2026' })
    expect(res.body).not.toHaveProperty('_id')
    expect(res.body).not.toHaveProperty('extra')
    expect(res.body.fields).toEqual([
      { label: 'Pourquoi nous rejoindre ?', type: 'textarea', required: true },
      { label: 'Pôle souhaité', type: 'select', required: false, options: ['Mécanique', 'Communication'] }
    ])
    expect(res.headers.location).toBe(`${BASE}/1`)
  })

  it('POST returns 400 for an invalid form', async () => {
    const res = await createForm({ title: '' })
    expect(res.status).toBe(400)
    expect(res.body).toEqual({ error: 'title is required' })
    expect(await ApplicationForm.countDocuments()).toBe(0)
  })

  it('POST returns 404 when the association does not exist', async () => {
    const res = await createForm({ associationId: 999 })
    expect(res.status).toBe(404)
    expect(res.body).toEqual({ error: 'Association not found' })
  })

  it('GET /:id returns the form', async () => {
    const created = await createForm()
    const res = await request(app).get(`${BASE}/${created.body.id}`)
    expect(res.status).toBe(200)
    expect(res.body).toEqual(created.body)
  })

  it.each(['999', 'abc', '1.5'])('GET /%s returns 404', async id => {
    const res = await request(app).get(`${BASE}/${id}`)
    expect(res.status).toBe(404)
    expect(res.body).toEqual({ error: 'Application form not found' })
  })

  it('GET lists all forms, and ?associationId filters them', async () => {
    await createForm()
    await Association.create({
      name: 'De Vinci Coding Club',
      description: 'Programming club.',
      category: 'Technology',
      logoUrl: 'https://example.com/logos/coding-club.png'
    })
    await createForm({ associationId: 2, title: 'Coding Club 2026' })

    expect((await request(app).get(BASE)).body).toHaveLength(2)
    const filtered = await request(app).get(`${BASE}?associationId=2`)
    expect(filtered.body.map(form => form.title)).toEqual(['Coding Club 2026'])
    expect((await request(app).get(`${BASE}?associationId=abc`)).body).toEqual([])
  })
})

describe.skipIf(skip)('Application forms API - open forms of an association', () => {
  it('returns only the forms open today', async () => {
    await createForm({ title: 'Open' })
    await createForm({ title: 'Closed', openDate: daysFromNow(-30), closeDate: daysFromNow(-1) })
    await createForm({ title: 'Not open yet', openDate: daysFromNow(5), closeDate: daysFromNow(10) })

    const res = await request(app).get('/api/associations/1/forms')
    expect(res.status).toBe(200)
    expect(res.body.map(form => form.title)).toEqual(['Open'])
  })

  it('returns 404 for an unknown association', async () => {
    const res = await request(app).get('/api/associations/999/forms')
    expect(res.status).toBe(404)
    expect(res.body).toEqual({ error: 'Association not found' })
  })
})

describe.skipIf(skip)('Application forms API - update and delete', () => {
  it('PUT replaces the form but keeps its id and association', async () => {
    const created = await createForm()
    const res = await request(app)
      .put(`${BASE}/${created.body.id}`)
      .send({ ...validForm, associationId: 42, title: ' Recrutement 2027 ', fields: [{ label: 'Nom' }] })
    expect(res.status).toBe(200)
    expect(res.body).toMatchObject({ id: 1, associationId: 1, title: 'Recrutement 2027' })
    expect(res.body.fields).toEqual([{ label: 'Nom', type: 'text', required: false }])
  })

  it('PUT returns 400 for invalid data and 404 for an unknown form', async () => {
    const created = await createForm()
    const invalid = await request(app)
      .put(`${BASE}/${created.body.id}`)
      .send({ ...validForm, closeDate: daysFromNow(-10) })
    expect(invalid.status).toBe(400)
    expect(invalid.body).toEqual({ error: 'closeDate must be after openDate' })

    expect((await request(app).put(`${BASE}/999`).send(validForm)).status).toBe(404)
    expect((await request(app).put(`${BASE}/abc`).send(validForm)).status).toBe(404)
  })

  it('DELETE removes the form', async () => {
    const created = await createForm()
    const res = await request(app).delete(`${BASE}/${created.body.id}`)
    expect(res.status).toBe(204)
    expect((await request(app).get(`${BASE}/${created.body.id}`)).status).toBe(404)
    expect((await request(app).delete(`${BASE}/${created.body.id}`)).status).toBe(404)
    expect((await request(app).delete(`${BASE}/abc`)).status).toBe(404)
  })
})
