import request from 'supertest'
import app from '../src/app.js'
import { describe, it, expect, beforeAll, afterAll } from 'vitest'
import Association from '../src/models/association.model.js'
import { connectToDb, disconnectFromDb } from '../src/db/mongo.js'

// Separate database on the same cluster, so real data is never deleted.
const TEST_DB = 'devincirecruit_test_associations'

describe.skipIf(!process.env.MONGODB_URI)('GET /api/associations', () => {
  beforeAll(async () => {
    await connectToDb(TEST_DB)
    await Association.deleteMany({})
    await Association.create([
      {
        name: 'Vinci Racing Team',
        description: 'A student team bringing together motorsport and engineering enthusiasts.',
        category: 'Engineering',
        logoUrl: 'https://example.com/logos/vinci-racing-team.png'
      },
      {
        name: 'De Vinci Coding Club (sample)',
        description: 'A sample association for students interested in programming and software projects.',
        category: 'Technology',
        logoUrl: 'https://example.com/logos/coding-club.png'
      }
    ])
  })

  afterAll(async () => {
    await Association.deleteMany({})
    await disconnectFromDb()
  })

  it('returns HTTP 200 and a JSON array', async () => {
    const res = await request(app).get('/api/associations')

    expect(res.status).toBe(200)
    expect(res.headers['content-type']).toMatch(/application\/json/)
    expect(Array.isArray(res.body)).toBe(true)
    expect(res.body.length).toBeGreaterThan(0)
  })

  it('returns association profiles with all required fields', async () => {
    const res = await request(app).get('/api/associations')

    for (const association of res.body) {
      expect(association).toMatchObject({
        _id: expect.any(String),
        name: expect.any(String),
        description: expect.any(String),
        category: expect.any(String),
        logoUrl: expect.any(String)
      })
      for (const field of ['name', 'description', 'category', 'logoUrl']) {
        expect(association[field].length).toBeGreaterThan(0)
      }
    }
    expect(res.body.some(association => association.name === 'Vinci Racing Team')).toBe(true)
    expect(new Set(res.body.map(association => association._id)).size).toBe(res.body.length)
  })
})
