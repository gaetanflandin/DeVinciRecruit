import request from 'supertest'
import { describe, it, expect, beforeAll, afterAll } from 'vitest'
import app from '../src/app.js'
import Student from '../src/models/student.model.js'
import Counter from '../src/models/counter.model.js'
import { connectToDb, disconnectFromDb } from '../src/db/mongo.js'

// Constante pour faciliter les changements d'URL
const BASE = '/api/students'

// Base séparée sur le même cluster, pour ne jamais supprimer les vraies données
const TEST_DB = 'devincirecruit_test_students'

// Un id qui n'existe pas (les ids commencent à 1)
const UNKNOWN_ID = 999999

// Modèle de base valide (champs du SDD §4)
const validStudent = {
  firstName: 'Alice',
  lastName: 'Martin',
  email: 'alice.martin@edu.devinci.fr',
  studentId: 'E2024001',
  program: 'Data & IA',
  year: 3
}

// email et studentId sont uniques : chaque étudiant créé reçoit les siens
let counter = 0
const uniqueStudent = (overrides = {}) => {
  counter++
  return {
    ...validStudent,
    email: `student${counter}@edu.devinci.fr`,
    studentId: `E${String(counter).padStart(7, '0')}`,
    ...overrides
  }
}

describe.skipIf(!process.env.MONGODB_URI)('Students API', () => {
  beforeAll(async () => {
    await connectToDb(TEST_DB)
    await Student.deleteMany({})
    await Counter.deleteMany({})
    await Student.init() // makes sure the unique indexes exist
  })

  afterAll(async () => {
    await Student.deleteMany({})
    await Counter.deleteMany({})
    await disconnectFromDb()
  })

  it('GET should return an array', async () => {
    const res = await request(app).get(BASE)
    expect(res.status).toBe(200)
    expect(Array.isArray(res.body)).toBe(true)
  })

  it('POST should create a student', async () => {
    const res = await request(app).post(BASE).send(uniqueStudent())
    expect(res.status).toBe(201)
    expect(res.body).toHaveProperty('id')
    expect(res.body).toHaveProperty('createdAt')
    expect(res.body.firstName).toBe('Alice')
    expect(res.body.year).toBe(3)
  })

  it('POST should store the year as a number', async () => {
    const res = await request(app).post(BASE).send(uniqueStudent({ year: '4' }))
    expect(res.status).toBe(201)
    expect(res.body.year).toBe(4)
  })

  it('POST should return 400 when required fields are missing', async () => {
    const res = await request(app).post(BASE).send({ firstName: 'Bob' })
    expect(res.status).toBe(400)
    expect(res.body).toHaveProperty('error', 'Missing required fields')
  })

  it('POST should return 400 for an invalid email or year', async () => {
    for (const invalid of [{ email: 'not-an-email' }, { year: 9 }]) {
      const res = await request(app).post(BASE).send(uniqueStudent(invalid))
      expect(res.status).toBe(400)
      expect(res.body).toHaveProperty('error', 'Invalid fields')
    }
  })

  it('POST should return 409 when the email or studentId already exists', async () => {
    const first = uniqueStudent()
    await request(app).post(BASE).send(first)

    const sameEmail = await request(app).post(BASE).send(uniqueStudent({ email: first.email }))
    expect(sameEmail.status).toBe(409)

    const sameStudentId = await request(app).post(BASE).send(uniqueStudent({ studentId: first.studentId }))
    expect(sameStudentId.status).toBe(409)
  })

  it('GET /:id should return the student', async () => {
    // 1. On crée un étudiant spécifiquement pour ce test
    const created = await request(app)
      .post(BASE)
      .send(uniqueStudent({ email: 'carl@edu.devinci.fr' }))
    // 2. On vient le chercher avec l'ID généré
    const res = await request(app).get(`${BASE}/${created.body.id}`)
    expect(res.status).toBe(200)
    expect(res.body.email).toBe('carl@edu.devinci.fr')
  })

  it('GET /:id should return 404 if not found', async () => {
    const res = await request(app).get(`${BASE}/${UNKNOWN_ID}`)
    expect(res.status).toBe(404)
    expect(res.body).toHaveProperty('error', 'Student not found')
  })

  it('GET /:id should return 404 if the id is not a number', async () => {
    const res = await request(app).get(`${BASE}/abc`)
    expect(res.status).toBe(404)
    expect(res.body).toHaveProperty('error', 'Student not found')
  })

  it('PUT /:id should update the student', async () => {
    // 1. On crée un étudiant
    const created = await request(app)
      .post(BASE)
      .send(uniqueStudent({ firstName: 'ToBeUpdated' }))
    // 2. On modifie uniquement son année
    const res = await request(app)
      .put(`${BASE}/${created.body.id}`)
      .send({ year: 5 })
    expect(res.status).toBe(200)
    expect(res.body.year).toBe(5)
    expect(res.body.program).toBe(validStudent.program)
  })

  it('PUT /:id should return 400 for invalid fields', async () => {
    const created = await request(app).post(BASE).send(uniqueStudent())
    const res = await request(app)
      .put(`${BASE}/${created.body.id}`)
      .send({ year: 0 })
    expect(res.status).toBe(400)
    expect(res.body).toHaveProperty('error', 'Invalid fields')
  })

  it('PUT /:id should return 409 when the new email is already used', async () => {
    const first = uniqueStudent()
    await request(app).post(BASE).send(first)
    const second = await request(app).post(BASE).send(uniqueStudent())
    const res = await request(app)
      .put(`${BASE}/${second.body.id}`)
      .send({ email: first.email })
    expect(res.status).toBe(409)
  })

  it('PUT /:id should return 404 if not found', async () => {
    const res = await request(app).put(`${BASE}/${UNKNOWN_ID}`).send({ year: 5 })
    expect(res.status).toBe(404)
  })

  it('DELETE /:id should delete the student', async () => {
    // 1. On crée un étudiant
    const created = await request(app).post(BASE).send(uniqueStudent())
    // 2. On le supprime
    const deleteRes = await request(app).delete(`${BASE}/${created.body.id}`)
    expect(deleteRes.status).toBe(204)
    // 3. On vérifie qu'il a bien disparu de l'API
    const getRes = await request(app).get(`${BASE}/${created.body.id}`)
    expect(getRes.status).toBe(404)
    // 4. Un étudiant supprimé ne peut plus être modifié ni re-supprimé
    expect((await request(app).put(`${BASE}/${created.body.id}`).send({ year: 1 })).status).toBe(404)
    expect((await request(app).delete(`${BASE}/${created.body.id}`)).status).toBe(404)
  })

  it('DELETE /:id should return 404 if not found', async () => {
    const res = await request(app).delete(`${BASE}/${UNKNOWN_ID}`)
    expect(res.status).toBe(404)
  })
})
