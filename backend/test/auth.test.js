import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import app from '../src/app.js'
import Account from '../src/models/account.model.js'
import Association from '../src/models/association.model.js'
import Student from '../src/models/student.model.js'
import { ADMIN, anonymous, as, bearer, member, president } from './helpers/auth.js'
import { closeTestDb, openTestDb } from './testDb.js'

const api = () => anonymous(app)
const admin = () => as(ADMIN)(app)

const PASSWORD = 'motdepasse-solide'
const studentBody = (overrides = {}) => ({
  firstName: 'Alice',
  lastName: 'Martin',
  email: 'alice.martin@edu.devinci.fr',
  studentId: 'E2026001',
  program: 'Data & IA',
  year: 3,
  password: PASSWORD,
  ...overrides
})
const associationBody = (overrides = {}) => ({
  association: { name: 'Club Robotique', description: 'Des robots', category: 'Technique', logoUrl: '/logos/default.svg' },
  name: 'Bob Leroy',
  email: 'bob@devinci.fr',
  password: PASSWORD,
  ...overrides
})

beforeAll(() => openTestDb('auth'))
afterAll(closeTestDb)
beforeEach(async () => {
  await Promise.all([Account.deleteMany({}), Student.deleteMany({}), Association.deleteMany({})])
})

describe('POST /api/auth/register/student', () => {
  it('creates the profile and the account, and returns a token', async () => {
    const res = await api().post('/api/auth/register/student').send(studentBody({ email: ' Alice.Martin@EDU.devinci.fr ' }))
    expect(res.status).toBe(201)
    expect(res.body.token).toEqual(expect.any(String))
    expect(res.body.user).toMatchObject({ role: 'student', email: 'alice.martin@edu.devinci.fr', name: 'Alice Martin', studentId: expect.any(Number) })
    expect(res.body.user).not.toHaveProperty('passwordHash')
    expect(await Student.exists({ email: 'alice.martin@edu.devinci.fr' })).toBeTruthy()

    const me = await api().get('/api/auth/me').set('Authorization', `Bearer ${res.body.token}`)
    expect(me.status).toBe(200)
    expect(me.body).toMatchObject({ email: 'alice.martin@edu.devinci.fr', role: 'student' })
  })

  it.each([
    ['a non-school email', { email: 'alice@gmail.com' }],
    ['a short password', { password: 'court' }],
    ['a missing password', { password: undefined }],
    ['an invalid year', { year: 8 }],
    ['a missing first name', { firstName: '' }]
  ])('refuses %s', async (_label, overrides) => {
    const res = await api().post('/api/auth/register/student').send(studentBody(overrides))
    expect(res.status).toBe(400)
    expect(await Account.countDocuments()).toBe(0)
    expect(await Student.countDocuments()).toBe(0)
  })

  it('refuses an email already used by an account', async () => {
    await api().post('/api/auth/register/student').send(studentBody())
    const res = await api().post('/api/auth/register/student').send(studentBody({ studentId: 'E2026002' }))
    expect(res.status).toBe(409)
  })

  it('refuses a student number already used, without creating an account', async () => {
    await Student.create({ firstName: 'Eve', lastName: 'Durand', email: 'eve@edu.devinci.fr', studentId: 'E2026001', program: 'IA', year: 2 })
    const res = await api().post('/api/auth/register/student').send(studentBody())
    expect(res.status).toBe(409)
    expect(await Account.countDocuments()).toBe(0)
  })
})

describe('POST /api/auth/register/association', () => {
  it('creates the association and its president', async () => {
    const res = await api().post('/api/auth/register/association').send(associationBody())
    expect(res.status).toBe(201)
    expect(res.body.user).toMatchObject({ role: 'president', name: 'Bob Leroy', associationName: 'Club Robotique', associationId: expect.any(Number) })
    expect(await Association.exists({ id: res.body.user.associationId })).toBeTruthy()
  })

  it.each([
    ['an invalid association', { association: { name: 'X' } }],
    ['a missing association', { association: undefined }],
    ['a missing name', { name: ' ' }],
    ['an invalid email', { email: 'bob' }],
    ['a short password', { password: '123' }]
  ])('refuses %s', async (_label, overrides) => {
    const res = await api().post('/api/auth/register/association').send(associationBody(overrides))
    expect(res.status).toBe(400)
    expect(await Association.countDocuments()).toBe(0)
  })

  it('refuses an email already used, without creating the association', async () => {
    await api().post('/api/auth/register/association').send(associationBody())
    const res = await api().post('/api/auth/register/association').send(associationBody({ association: { ...associationBody().association, name: 'Autre' } }))
    expect(res.status).toBe(409)
    expect(await Association.countDocuments()).toBe(1)
  })
})

describe('POST /api/auth/login', () => {
  beforeEach(async () => {
    await api().post('/api/auth/register/student').send(studentBody())
  })

  it('returns a token for valid credentials (email is case-insensitive)', async () => {
    const res = await api().post('/api/auth/login').send({ email: 'ALICE.martin@edu.devinci.fr', password: PASSWORD })
    expect(res.status).toBe(200)
    expect(res.body).toMatchObject({ token: expect.any(String), user: { role: 'student' } })
  })

  it.each([
    ['a wrong password', { email: 'alice.martin@edu.devinci.fr', password: 'mauvais-mdp' }],
    ['an unknown email', { email: 'nobody@edu.devinci.fr', password: PASSWORD }]
  ])('answers 401 with the same message for %s', async (_label, body) => {
    const res = await api().post('/api/auth/login').send(body)
    expect(res.status).toBe(401)
    expect(res.body).toEqual({ error: true, message: 'Invalid email or password' })
  })

  it('answers 400 without email or password', async () => {
    expect((await api().post('/api/auth/login').send({ email: 'a@b.c' })).status).toBe(400)
    expect((await api().post('/api/auth/login')).status).toBe(400)
  })

  it('refuses a student whose profile was deleted', async () => {
    await Student.updateOne({ email: 'alice.martin@edu.devinci.fr' }, { deletedAt: new Date() })
    const res = await api().post('/api/auth/login').send({ email: 'alice.martin@edu.devinci.fr', password: PASSWORD })
    expect(res.status).toBe(401)
  })

  it('refuses a board member whose association was deleted', async () => {
    const created = await api().post('/api/auth/register/association').send(associationBody())
    await Association.deleteOne({ id: created.body.user.associationId })
    const res = await api().post('/api/auth/login').send({ email: 'bob@devinci.fr', password: PASSWORD })
    expect(res.status).toBe(401)
  })
})

describe('GET /api/auth/me and PUT /api/auth/password', () => {
  let token

  beforeEach(async () => {
    token = (await api().post('/api/auth/register/student').send(studentBody())).body.token
  })

  it('requires a valid token', async () => {
    expect((await api().get('/api/auth/me')).status).toBe(401)
    expect((await api().get('/api/auth/me').set('Authorization', 'Bearer abc')).status).toBe(401)
    expect((await api().get('/api/auth/me').set('Authorization', 'Basic abc')).status).toBe(401)
  })

  it('answers 401 when the account no longer exists', async () => {
    await Account.deleteMany({})
    expect((await api().get('/api/auth/me').set('Authorization', `Bearer ${token}`)).status).toBe(401)
    expect((await api().put('/api/auth/password').set('Authorization', `Bearer ${token}`).send({ currentPassword: PASSWORD, newPassword: 'nouveau-mdp-1' })).status).toBe(401)
  })

  it('changes the password', async () => {
    const res = await api().put('/api/auth/password').set('Authorization', `Bearer ${token}`).send({ currentPassword: PASSWORD, newPassword: 'nouveau-mdp-1' })
    expect(res.status).toBe(204)
    expect((await api().post('/api/auth/login').send({ email: 'alice.martin@edu.devinci.fr', password: PASSWORD })).status).toBe(401)
    expect((await api().post('/api/auth/login').send({ email: 'alice.martin@edu.devinci.fr', password: 'nouveau-mdp-1' })).status).toBe(200)
  })

  it('refuses a wrong current password or a weak new one', async () => {
    const auth = { Authorization: `Bearer ${token}` }
    expect((await api().put('/api/auth/password').set(auth).send({ currentPassword: 'faux-mdp-123', newPassword: 'nouveau-mdp-1' })).status).toBe(400)
    expect((await api().put('/api/auth/password').set(auth).send({ currentPassword: PASSWORD, newPassword: 'court' })).status).toBe(400)
  })
})

describe('board members /api/associations/:id/members', () => {
  let associationId
  let presidentAccount
  let presidentToken
  const membersUrl = () => `/api/associations/${associationId}/members`
  const newMember = (overrides = {}) => ({ name: 'Chloé Petit', email: 'chloe@devinci.fr', password: PASSWORD, ...overrides })

  beforeEach(async () => {
    const res = await api().post('/api/auth/register/association').send(associationBody())
    associationId = res.body.user.associationId
    presidentAccount = res.body.user
    presidentToken = { Authorization: `Bearer ${res.body.token}` }
  })

  it('lets the president add a member who can then sign in', async () => {
    const res = await api().post(membersUrl()).set(presidentToken).send(newMember())
    expect(res.status).toBe(201)
    expect(res.body).toMatchObject({ role: 'member', associationId, email: 'chloe@devinci.fr' })
    expect(res.body).not.toHaveProperty('passwordHash')

    const login = await api().post('/api/auth/login').send({ email: 'chloe@devinci.fr', password: PASSWORD })
    expect(login.body.user).toMatchObject({ role: 'member', associationId, associationName: 'Club Robotique' })

    const list = await api().get(membersUrl()).set('Authorization', `Bearer ${login.body.token}`)
    expect(list.status).toBe(200)
    expect(list.body.map((account) => account.email)).toEqual(['bob@devinci.fr', 'chloe@devinci.fr'])
  })

  it('keeps the board private to its association', async () => {
    expect((await api().get(membersUrl())).status).toBe(401)
    expect((await api().get(membersUrl()).set(bearer(member(associationId + 1)))).status).toBe(403)
    expect((await api().get('/api/associations/9999/members').set(presidentToken)).status).toBe(404)
    expect((await api().get('/api/associations/abc/members').set(presidentToken)).status).toBe(404)
  })

  it('only lets the president (or an administrator) manage the board', async () => {
    expect((await api().post(membersUrl()).set(bearer(member(associationId))).send(newMember())).status).toBe(403)
    expect((await api().post(membersUrl()).set(bearer(president(associationId + 1))).send(newMember())).status).toBe(403)
    expect((await api().post(membersUrl()).set(presidentToken).send(newMember({ role: 'president' }))).status).toBe(403)
    expect((await admin().post(membersUrl()).send(newMember({ role: 'president' }))).status).toBe(201)
  })

  it.each([
    ['an unknown role', { role: 'admin' }, 400],
    ['a missing name', { name: '' }, 400],
    ['an invalid email', { email: 'chloe' }, 400],
    ['a short password', { password: 'abc' }, 400],
    ['an email already used', { email: 'bob@devinci.fr' }, 409]
  ])('refuses a member with %s', async (_label, overrides, status) => {
    expect((await api().post(membersUrl()).set(presidentToken).send(newMember(overrides))).status).toBe(status)
  })

  it('removes members, but never the president themself', async () => {
    const added = await api().post(membersUrl()).set(presidentToken).send(newMember())
    expect((await api().delete(`${membersUrl()}/${added.body.id}`).set(bearer(member(associationId)))).status).toBe(403)
    expect((await api().delete(`${membersUrl()}/${added.body.id}`).set(presidentToken)).status).toBe(204)
    expect((await api().delete(`${membersUrl()}/${added.body.id}`).set(presidentToken)).status).toBe(404)
    expect((await api().delete(`${membersUrl()}/abc`).set(presidentToken)).status).toBe(404)
    expect((await api().delete(`${membersUrl()}/${presidentAccount.id}`).set(presidentToken)).status).toBe(409)
  })

  it('lets only an administrator remove a president', async () => {
    const other = await admin().post(membersUrl()).send(newMember({ role: 'president' }))
    expect((await api().delete(`${membersUrl()}/${other.body.id}`).set(presidentToken)).status).toBe(403)
    expect((await admin().delete(`${membersUrl()}/${other.body.id}`)).status).toBe(204)
  })

  it('deletes the board accounts with the association', async () => {
    expect((await admin().delete(`/api/associations/${associationId}`)).status).toBe(204)
    expect(await Account.countDocuments({ associationId })).toBe(0)
  })
})
