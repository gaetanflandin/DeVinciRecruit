/**
 * Authentication helpers for tests.
 * The API trusts the claims of a valid token, so tests can sign tokens directly
 * without creating accounts in the database.
 */
import supertest from 'supertest'
import { signToken } from '../../src/utils/token.js'

export const ADMIN = { id: 9000, role: 'admin', name: 'Admin Test', email: 'admin@devinci.fr' }

export const president = (associationId, extra = {}) => ({ id: 9100 + associationId, role: 'president', name: `President ${associationId}`, email: `president${associationId}@devinci.fr`, associationId, ...extra })
export const member = (associationId, extra = {}) => ({ id: 9200 + associationId, role: 'member', name: `Member ${associationId}`, email: `member${associationId}@devinci.fr`, associationId, ...extra })
export const student = (studentId, email, extra = {}) => ({ id: 9300 + studentId, role: 'student', name: `Student ${studentId}`, email, studentId, ...extra })

export const bearer = (claims) => ({ Authorization: `Bearer ${signToken(claims)}` })

/** supertest without any token */
export const anonymous = (app) => supertest(app)

/** supertest sending every request with the token of `claims` */
export const as = (claims) => (app) => supertest.agent(app).set(bearer(claims))
