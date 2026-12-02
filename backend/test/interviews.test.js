import request from './helpers/adminRequest.js'
import { describe, it, expect, beforeAll, afterAll } from 'vitest'
import Association from '../src/models/association.model.js'
import Student from '../src/models/student.model.js'
import { openTestDb, closeTestDb } from './testDb.js'
import app from '../src/app.js'

beforeAll(async () => {
  await openTestDb('interviews')
  await Association.create({ name: 'Test', description: 'Test', category: 'Test', logoUrl: 'https://example.com' })
  await Student.create({ firstName: 'Test', lastName: 'Student', email: 'test@example.com', studentId: 'E2024001', program: 'ESILV', year: 3 })
  await request(app).post('/api/interviews').send({ associationId: 1, roomId: 1, date: '2026-12-10', startTime: '10:00', endTime: '10:30' })
})
afterAll(closeTestDb)

// Constante pour faciliter les changements d'URL
const BASE = '/api/interviews'

// Créneau valide de base ; chaque test change la date pour éviter les conflits de salle
const validInterview = {
  associationId: 1,
  roomId: 2,
  date: '2026-12-10',
  startTime: '14:00',
  endTime: '14:30'
}

// Crée un créneau et renvoie la réponse (raccourci utilisé dans plusieurs tests)
const createInterview = (overrides = {}) =>
  request(app).post(BASE).send({ ...validInterview, ...overrides })

describe('Interviews API - GET', () => {
  it('GET should return an array', async () => {
    const res = await request(app).get(BASE)
    expect(res.status).toBe(200)
    expect(Array.isArray(res.body)).toBe(true)
  })

  it('GET /available should only return available slots', async () => {
    const res = await request(app).get(`${BASE}/available`)
    expect(res.status).toBe(200)
    expect(res.body.every(i => i.status === 'available')).toBe(true)
  })

  it('GET /:id should return the interview', async () => {
    const res = await request(app).get(`${BASE}/1`)
    expect(res.status).toBe(200)
    expect(res.body).toHaveProperty('id', 1)
  })

  it('GET /:id should return 404 if not found', async () => {
    const res = await request(app).get(`${BASE}/9999`)
    expect(res.status).toBe(404)
    expect(res.body).toHaveProperty('error')
  })
})

describe('Interviews API - POST', () => {
  it('POST should create an interview slot', async () => {
    const res = await createInterview({ date: '2026-12-01' })
    expect(res.status).toBe(201)
    expect(res.body).toHaveProperty('id')
    expect(res.body.status).toBe('available')
    expect(res.body.studentId).toBeNull()
  })

  it('POST should return 400 when required fields are missing', async () => {
    const res = await request(app).post(BASE).send({ roomId: 1 })
    expect(res.status).toBe(400)
  })

  it('POST should return 404 for an unknown room', async () => {
    const res = await createInterview({ roomId: 999, date: '2026-12-02' })
    expect(res.status).toBe(404)
  })

  it('POST should return 400 when start time is after end time', async () => {
    const res = await createInterview({ date: '2026-12-03', startTime: '15:00', endTime: '14:00' })
    expect(res.status).toBe(400)
  })

  it('POST should return 409 when the room is already booked', async () => {
    await createInterview({ date: '2026-12-04', startTime: '09:00', endTime: '10:00' })
    // Ce créneau chevauche le précédent (09:30 < 10:00)
    const res = await createInterview({ date: '2026-12-04', startTime: '09:30', endTime: '10:30' })
    expect(res.status).toBe(409)
  })
})

describe('Interviews API - book', () => {
  it('POST /:id/book should book an available slot', async () => {
    const created = await createInterview({ date: '2026-12-05' })
    const res = await request(app)
      .post(`${BASE}/${created.body.id}/book`)
      .send({ studentId: 1 })
    expect(res.status).toBe(200)
    expect(res.body.status).toBe('booked')
    expect(res.body.studentId).toBe(1)
  })

  it('POST /:id/book should return 409 if the slot is already booked', async () => {
    const created = await createInterview({ date: '2026-12-06' })
    await request(app).post(`${BASE}/${created.body.id}/book`).send({ studentId: 1 })
    const res = await request(app).post(`${BASE}/${created.body.id}/book`).send({ studentId: 2 })
    expect(res.status).toBe(409)
  })

  it('POST /:id/book should return 400 without studentId', async () => {
    const created = await createInterview({ date: '2026-12-07' })
    const res = await request(app).post(`${BASE}/${created.body.id}/book`).send({})
    expect(res.status).toBe(400)
  })

  it('POST /:id/book should return 404 if not found', async () => {
    const res = await request(app).post(`${BASE}/9999/book`).send({ studentId: 1 })
    expect(res.status).toBe(404)
  })
})

describe('Interviews API - PUT', () => {
  it('PUT /:id should update the interview', async () => {
    const created = await createInterview({ date: '2026-12-08' })
    const res = await request(app)
      .put(`${BASE}/${created.body.id}`)
      .send({ startTime: '16:00', endTime: '16:30' })
    expect(res.status).toBe(200)
    expect(res.body.startTime).toBe('16:00')
  })

  it('PUT /:id should return 409 when the new time overlaps another slot', async () => {
    await createInterview({ date: '2026-12-09', startTime: '11:00', endTime: '11:30' })
    const second = await createInterview({ date: '2026-12-09', startTime: '12:00', endTime: '12:30' })
    const res = await request(app)
      .put(`${BASE}/${second.body.id}`)
      .send({ startTime: '11:15', endTime: '11:45' })
    expect(res.status).toBe(409)
  })

  it('PUT /:id should return 404 if not found', async () => {
    const res = await request(app).put(`${BASE}/9999`).send({ startTime: '10:00' })
    expect(res.status).toBe(404)
  })
})

describe('Interviews API - DELETE', () => {
  it('DELETE /:id should delete the interview', async () => {
    const created = await createInterview({ date: '2026-12-11' })
    const res = await request(app).delete(`${BASE}/${created.body.id}`)
    expect(res.status).toBe(204)

    const check = await request(app).get(`${BASE}/${created.body.id}`)
    expect(check.status).toBe(404)
  })

  it('DELETE /:id should return 404 if not found', async () => {
    const res = await request(app).delete(`${BASE}/9999`)
    expect(res.status).toBe(404)
  })
})
