/**
 * Drop-in replacement for `supertest` in the CRUD tests written before authentication:
 * every request is sent by an administrator, who is allowed to do everything.
 * Access rules themselves are tested in test/auth*.test.js.
 */
import { ADMIN, as } from './auth.js'

export default as(ADMIN)
