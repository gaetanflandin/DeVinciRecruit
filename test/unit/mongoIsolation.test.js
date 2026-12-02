import { afterEach, describe, expect, it, vi } from 'vitest'
import { connectToDb } from '../../src/db/mongo.js'

afterEach(() => vi.unstubAllEnvs())

describe('MongoDB test isolation', () => {
  it('rejects a missing test URI even if a development URI exists', async () => {
    vi.stubEnv('MONGODB_TEST_URI', '')
    vi.stubEnv('MONGODB_URI', 'mongodb://127.0.0.1:27017/development')
    await expect(connectToDb('devincirecruit_test_guard')).rejects.toThrow('MONGODB_TEST_URI')
  })

  it.each(['mongodb://example.com:27027', 'mongodb+srv://example.com',
    'mongodb://localhost:27027', 'mongodb://127.0.0.1:27027/?directConnection=false'])(
    'rejects unsafe URI %s', async uri => {
      vi.stubEnv('MONGODB_TEST_URI', uri)
      await expect(connectToDb('devincirecruit_test_guard')).rejects.toThrow('MONGODB_TEST_URI')
    }
  )

  it('rejects a database outside the test namespace', async () => {
    vi.stubEnv('MONGODB_TEST_URI', 'mongodb://127.0.0.1:27027')
    await expect(connectToDb('development')).rejects.toThrow('dedicated test database')
  })
})
