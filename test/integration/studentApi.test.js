// test/integration/studentApi.test.js
import request from 'supertest'
import { describe, it, expect, beforeAll, beforeEach, afterAll } from 'vitest'
import app from '../../src/app.js'
import Student from '../../src/models/student.model.js'
import Counter from '../../src/models/counter.model.js'
import { openTestDb, closeTestDb } from '../testDb.js'

// Each suite uses a uniquely named local test database.

const newStudent = {
  name: 'Alice Martin',
  email: 'alice.martin@example.com',
  school: 'ESILV',
  year: '3'
}

describe('Students API (integration)', () => {
  beforeAll(async () => {
    await openTestDb('student_int')
  })

  beforeEach(async () => {
    await Student.deleteMany({})
    await Counter.deleteMany({})
  })

  afterAll(async () => {
    await closeTestDb()
  })

  it('creates a student and then returns it in the list', async () => {
    // Create a new student
    const createRes = await request(app)
      .post('/api/students')
      .send(newStudent)
    expect(createRes.status).toBe(201)
    expect(createRes.body).toMatchObject({ id: 1, ...newStudent })
    expect(createRes.body).not.toHaveProperty('_id')

    // List all students
    const listRes = await request(app).get('/api/students')
    expect(listRes.status).toBe(200)
    expect(Array.isArray(listRes.body)).toBe(true)
    expect(listRes.body.length).toBe(1)
    expect(listRes.body[0]).toMatchObject({ id: 1, name: 'Alice Martin' })
  })

  it('gives consecutive ids 1, 2, 3 to new students', async () => {
    const ids = []
    for (const email of ['a@example.com', 'b@example.com', 'c@example.com']) {
      const res = await request(app).post('/api/students').send({ ...newStudent, email })
      ids.push(res.body.id)
    }
    expect(ids).toEqual([1, 2, 3])
  })

  it('returns 400 and saves nothing when a required field is missing', async () => {
    const { email, ...incomplete } = newStudent
    const res = await request(app).post('/api/students').send(incomplete)

    expect(res.status).toBe(400)
    expect(res.body).toHaveProperty('error', 'Missing required fields')
    expect(await Student.countDocuments()).toBe(0)
  })
})
