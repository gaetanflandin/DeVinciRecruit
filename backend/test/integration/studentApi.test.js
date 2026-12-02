// test/integration/studentApi.test.js
import request from 'supertest'
import { describe, it, expect, beforeAll, beforeEach, afterAll } from 'vitest'
import app from '../../src/app.js'
import Student from '../../src/models/student.model.js'
import Counter from '../../src/models/counter.model.js'
import { connectToDb, disconnectFromDb } from '../../src/db/mongo.js'

// Separate database on the same cluster, so real data is never deleted.
const TEST_DB = 'devincirecruit_test_student_int'

const newStudent = {
  firstName: 'Alice',
  lastName: 'Martin',
  email: 'alice.martin@edu.devinci.fr',
  studentId: 'E2024001',
  program: 'Data & IA',
  year: 3
}

describe.skipIf(!process.env.MONGODB_URI)('Students API (integration)', () => {
  beforeAll(async () => {
    await connectToDb(TEST_DB)
    await Student.init() // makes sure the unique indexes exist
  })

  beforeEach(async () => {
    await Student.deleteMany({})
    await Counter.deleteMany({})
  })

  afterAll(async () => {
    await disconnectFromDb()
  })

  it('creates a student and then returns it in the list', async () => {
    // Create a new student
    const createRes = await request(app)
      .post('/api/students')
      .send(newStudent)
    expect(createRes.status).toBe(201)
    expect(createRes.body).toMatchObject({ id: 1, ...newStudent })
    expect(createRes.body).toHaveProperty('createdAt')
    expect(createRes.body).not.toHaveProperty('_id')

    // List all students
    const listRes = await request(app).get('/api/students')
    expect(listRes.status).toBe(200)
    expect(Array.isArray(listRes.body)).toBe(true)
    expect(listRes.body.length).toBe(1)
    expect(listRes.body[0]).toMatchObject({ id: 1, firstName: 'Alice' })
  })

  it('gives consecutive ids 1, 2, 3 to new students', async () => {
    const ids = []
    for (const n of [1, 2, 3]) {
      const res = await request(app)
        .post('/api/students')
        .send({ ...newStudent, email: `s${n}@edu.devinci.fr`, studentId: `E00${n}` })
      ids.push(res.body.id)
    }
    expect(ids).toEqual([1, 2, 3])
  })

  it('returns 400 and saves nothing when a required field is missing', async () => {
    const { studentId, ...incomplete } = newStudent
    const res = await request(app).post('/api/students').send(incomplete)

    expect(res.status).toBe(400)
    expect(res.body).toHaveProperty('error', 'Missing required fields')
    expect(await Student.countDocuments()).toBe(0)
  })

  it('soft-deletes a student: hidden from the API but kept in the database', async () => {
    const created = await request(app).post('/api/students').send(newStudent)

    const deleteRes = await request(app).delete(`/api/students/${created.body.id}`)
    expect(deleteRes.status).toBe(204)

    expect((await request(app).get(`/api/students/${created.body.id}`)).status).toBe(404)
    expect((await request(app).get('/api/students')).body).toHaveLength(0)

    const inDb = await Student.findOne({ id: created.body.id }).lean()
    expect(inDb).not.toBeNull()
    expect(inDb.deletedAt).toBeInstanceOf(Date)
  })
})
