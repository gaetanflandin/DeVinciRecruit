// test/integration/associationApi.test.js
import request from 'supertest'
import { describe, it, expect, beforeAll, beforeEach, afterAll } from 'vitest'
import app from '../../src/app.js'
import Association from '../../src/models/association.model.js'
import { connectToDb, disconnectFromDb } from '../../src/db/mongo.js'

// Separate database on the same cluster, so real data is never deleted.
const TEST_DB = 'devincirecruit_test_integration'

const newAssociation = {
  name: 'Vinci Racing Team',
  description: 'A student team bringing together motorsport and engineering enthusiasts.',
  category: 'Engineering',
  logoUrl: 'https://example.com/logos/vinci-racing-team.png'
}

describe.skipIf(!process.env.MONGODB_URI)('Associations API (integration)', () => {
  beforeAll(async () => {
    await connectToDb(TEST_DB)
  })

  beforeEach(async () => {
    await Association.deleteMany({})
  })

  afterAll(async () => {
    await disconnectFromDb()
  })

  it('creates an association and then returns it in the list', async () => {
    // Create a new association
    const createRes = await request(app)
      .post('/api/associations')
      .send(newAssociation)
    expect(createRes.status).toBe(201)
    expect(createRes.body.id).toEqual(expect.any(Number))
    expect(createRes.body).not.toHaveProperty('_id')
    expect(createRes.body).toMatchObject(newAssociation)

    // List all associations
    const listRes = await request(app).get('/api/associations')
    expect(listRes.status).toBe(200)
    expect(Array.isArray(listRes.body)).toBe(true)
    expect(listRes.body.length).toBe(1)
    expect(listRes.body[0].name).toBe('Vinci Racing Team')
  })

  it('returns 400 and saves nothing when a required field is missing', async () => {
    const { logoUrl, ...incomplete } = newAssociation
    const res = await request(app).post('/api/associations').send(incomplete)

    expect(res.status).toBe(400)
    expect(res.body).toHaveProperty('error')
    expect(await Association.countDocuments()).toBe(0)
  })
})
