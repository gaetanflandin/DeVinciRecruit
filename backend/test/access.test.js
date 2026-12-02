/**
 * Access rules (SRS §3.2.2 RBAC): reads are public, sensitive actions need a token
 * and are limited to the owner of the data (student) or to the board of the association.
 */
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import app from '../src/app.js'
import Account from '../src/models/account.model.js'
import Application from '../src/models/application.model.js'
import Association from '../src/models/association.model.js'
import Counter from '../src/models/counter.model.js'
import Form from '../src/models/form.model.js'
import Interview from '../src/models/interview.model.js'
import Student from '../src/models/student.model.js'
import { ADMIN, anonymous, as, member, president, student } from './helpers/auth.js'
import { closeTestDb, openTestDb } from './testDb.js'

const admin = () => as(ADMIN)(app)
const asUser = (claims) => as(claims)(app)

let alice // student 1, applies to association 1
let bob // student 2
const ALICE_EMAIL = 'alice@edu.devinci.fr'
const BOB_EMAIL = 'bob@edu.devinci.fr'
const asAlice = () => asUser(student(alice.id, ALICE_EMAIL))
const asBob = () => asUser(student(bob.id, BOB_EMAIL))

const applicationBody = (email = ALICE_EMAIL, associationId = 1) => ({
  associationId,
  firstName: 'Alice',
  lastName: 'Martin',
  email,
  year: 3,
  major: 'Data & IA',
  motivation: 'Je souhaite participer aux projets de l’association.'
})
const formBody = (associationId = 1) => ({
  associationId,
  title: 'Recrutement',
  openDate: '2026-01-01',
  closeDate: '2026-12-31',
  fields: [{ name: 'pole', type: 'text', label: 'Pôle', required: false }]
})
const slotBody = (associationId = 1, startTime = '10:00') => ({ associationId, roomId: 1, date: '2026-12-10', startTime, endTime: '10:30' })

beforeAll(async () => {
  await openTestDb('access')
})
afterAll(closeTestDb)

beforeEach(async () => {
  await Promise.all([Account, Application, Association, Form, Interview, Student].map((model) => model.deleteMany({})))
  await Counter.deleteMany({})
  for (const name of ['Asso 1', 'Asso 2']) {
    await Association.create({ name, description: 'Test', category: 'Test', logoUrl: '/logos/default.svg' })
  }
  alice = await Student.create({ firstName: 'Alice', lastName: 'Martin', email: ALICE_EMAIL, studentId: 'E1', program: 'IA', year: 3 })
  bob = await Student.create({ firstName: 'Bob', lastName: 'Durand', email: BOB_EMAIL, studentId: 'E2', program: 'IA', year: 2 })
})

describe('anonymous visitors', () => {
  it.each([
    ['post', '/api/students'],
    ['put', '/api/students/1'],
    ['delete', '/api/students/1'],
    ['post', '/api/associations'],
    ['put', '/api/associations/1'],
    ['delete', '/api/associations/1'],
    ['post', '/api/forms'],
    ['post', '/api/applications'],
    ['put', '/api/applications/1'],
    ['delete', '/api/applications/1'],
    ['patch', '/api/applications/1/decision'],
    ['post', '/api/interviews'],
    ['put', '/api/interviews/1'],
    ['delete', '/api/interviews/1'],
    ['post', '/api/interviews/1/book']
  ])('get 401 on %s %s', async (method, url) => {
    const res = await anonymous(app)[method](url).send({})
    expect(res.status).toBe(401)
    expect(res.body).toEqual({ error: true, message: 'Authentication required' })
  })

  it.each(['/api/associations', '/api/associations/1', '/api/forms', '/api/interviews', '/api/students'])('can still read %s', async (url) => {
    expect((await anonymous(app).get(url)).status).toBe(200)
  })
})

describe('roles reserved to the administrator', () => {
  it('only an administrator creates students or associations, or deletes an association', async () => {
    const association = { name: 'X', description: 'X', category: 'X', logoUrl: 'X' }
    expect((await asUser(president(1)).post('/api/associations').send(association)).status).toBe(403)
    expect((await asUser(president(1)).delete('/api/associations/1')).status).toBe(403)
    expect((await asAlice().post('/api/students').send({})).status).toBe(403)
    expect((await admin().post('/api/associations').send(association)).status).toBe(201)
  })
})

describe('association profile and forms', () => {
  it('the board edits its own association only', async () => {
    const profile = { name: 'Asso 1 bis', description: 'Test', category: 'Test', logoUrl: '/logos/default.svg' }
    expect((await asUser(member(1)).put('/api/associations/1').send(profile)).status).toBe(200)
    expect((await asUser(member(1)).put('/api/associations/2').send(profile)).status).toBe(403)
    expect((await asAlice().put('/api/associations/1').send(profile)).status).toBe(403)
  })

  it('the board manages the forms of its association only', async () => {
    expect((await asUser(member(1)).post('/api/forms').send(formBody(2))).status).toBe(403)
    const created = await asUser(member(1)).post('/api/forms').send(formBody(1))
    expect(created.status).toBe(201)
    const url = `/api/forms/${created.body.id}`
    expect((await asUser(member(2)).put(url).send(formBody(2))).status).toBe(403)
    expect((await asUser(member(1)).put(url).send(formBody(2))).status).toBe(403)
    expect((await asUser(president(1)).put(url).send({ ...formBody(1), title: 'Nouveau titre' })).status).toBe(200)
    expect((await asUser(member(2)).delete(url)).status).toBe(403)
    expect((await asUser(member(1)).delete(url)).status).toBe(204)
  })
})

describe('applications', () => {
  it('a student applies in their own name only', async () => {
    expect((await asAlice().post('/api/applications').send(applicationBody(BOB_EMAIL))).status).toBe(403)
    expect((await asUser(member(1)).post('/api/applications').send(applicationBody())).status).toBe(403)
    expect((await asAlice().post('/api/applications').send(applicationBody(' ALICE@edu.devinci.fr '))).status).toBe(201)
  })

  it('the student edits their application, the board changes its status', async () => {
    const { body: application } = await asAlice().post('/api/applications').send(applicationBody())
    const url = `/api/applications/${application.id}`

    expect((await asAlice().put(url).send({ motivation: 'Une motivation mise à jour et assez longue.' })).status).toBe(200)
    expect((await asAlice().put(url).send({ status: 'interview' })).status).toBe(403)
    expect((await asAlice().put(url).send({ email: 'autre@edu.devinci.fr' })).status).toBe(403)
    expect((await asBob().put(url).send({ major: 'Finance' })).status).toBe(403)
    expect((await asUser(member(2)).put(url).send({ status: 'interview' })).status).toBe(403)
    const invited = await asUser(member(1)).put(url).send({ status: 'interview' })
    expect(invited.status).toBe(200)
    expect(invited.body.status).toBe('interview')
  })

  it('only the student (or an administrator) withdraws an application', async () => {
    const { body: application } = await asAlice().post('/api/applications').send(applicationBody())
    const url = `/api/applications/${application.id}`
    expect((await asBob().delete(url)).status).toBe(403)
    expect((await asUser(president(1)).delete(url)).status).toBe(403)
    expect((await asAlice().delete(url)).status).toBe(204)
    expect((await asAlice().delete(url)).status).toBe(404)
  })

  it('the president of the association decides and is recorded as the decider', async () => {
    const { body: application } = await asAlice().post('/api/applications').send(applicationBody())
    const res = await asUser(president(1, { name: 'Claire Dupont' })).patch(`/api/applications/${application.id}/decision`).send({ decision: 'accepted' })
    expect(res.status).toBe(200)
    expect(res.body).toMatchObject({ status: 'accepted', decidedBy: 'Claire Dupont' })
  })
})

describe('interview slots', () => {
  it('the board publishes and deletes the slots of its association only', async () => {
    expect((await asUser(member(1)).post('/api/interviews').send(slotBody(2))).status).toBe(403)
    expect((await asAlice().post('/api/interviews').send(slotBody(1))).status).toBe(403)
    const slot = await asUser(member(1)).post('/api/interviews').send(slotBody(1))
    expect(slot.status).toBe(201)
    expect((await asUser(member(2)).put(`/api/interviews/${slot.body.id}`).send({ startTime: '09:00' })).status).toBe(403)
    expect((await asUser(member(1)).put(`/api/interviews/${slot.body.id}`).send({ associationId: 2 })).status).toBe(403)
    expect((await asUser(member(2)).delete(`/api/interviews/${slot.body.id}`)).status).toBe(403)
    expect((await asUser(member(1)).delete(`/api/interviews/${slot.body.id}`)).status).toBe(204)
  })

  it('a student books for themself and releases only their own booking', async () => {
    const { body: slot } = await asUser(member(1)).post('/api/interviews').send(slotBody(1))
    const url = `/api/interviews/${slot.id}`

    expect((await asAlice().post(`${url}/book`).send({ studentId: bob.id })).status).toBe(403)
    expect((await asUser(member(2)).post(`${url}/book`).send({ studentId: bob.id })).status).toBe(403)
    const booked = await asAlice().post(`${url}/book`).send({})
    expect(booked.status).toBe(200)
    expect(booked.body).toMatchObject({ studentId: alice.id, status: 'booked' })

    expect((await asBob().put(url).send({ studentId: null, status: 'available' })).status).toBe(403)
    // Other fields sent by a student are ignored: only the release is applied
    const released = await asAlice().put(url).send({ studentId: null, status: 'available', roomId: 4 })
    expect(released.status).toBe(200)
    expect(released.body).toMatchObject({ studentId: null, status: 'available', roomId: 1 })
    expect((await asAlice().put(url).send({ studentId: null, status: 'available' })).status).toBe(403)
  })

  it('the board can book a slot for a student', async () => {
    const { body: slot } = await asUser(member(1)).post('/api/interviews').send(slotBody(1))
    const res = await asUser(member(1)).post(`/api/interviews/${slot.id}/book`).send({ studentId: bob.id })
    expect(res.status).toBe(200)
    expect(res.body.studentId).toBe(bob.id)
  })
})

describe('student profiles', () => {
  it('a student edits and deletes their own profile only', async () => {
    expect((await asAlice().put(`/api/students/${alice.id}`).send({ program: 'Finance' })).status).toBe(200)
    expect((await asAlice().put(`/api/students/${bob.id}`).send({ program: 'Finance' })).status).toBe(403)
    expect((await asUser(president(1)).put(`/api/students/${alice.id}`).send({ program: 'Finance' })).status).toBe(403)
    expect((await asAlice().delete(`/api/students/${bob.id}`)).status).toBe(403)
    expect((await asAlice().delete(`/api/students/${alice.id}`)).status).toBe(204)
  })

  it('the email can only be changed by an administrator, who updates the login too', async () => {
    await Account.create({ email: ALICE_EMAIL, passwordHash: 'x', role: 'student', name: 'Alice Martin', studentId: alice.id })
    expect((await asAlice().put(`/api/students/${alice.id}`).send({ email: 'nouvelle@edu.devinci.fr' })).status).toBe(403)
    expect((await asAlice().put(`/api/students/${alice.id}`).send({ email: ALICE_EMAIL, program: 'Finance' })).status).toBe(200)

    expect((await admin().put(`/api/students/${alice.id}`).send({ email: 'nouvelle@edu.devinci.fr' })).status).toBe(200)
    expect(await Account.findOne({ studentId: alice.id }).lean()).toMatchObject({ email: 'nouvelle@edu.devinci.fr' })

    await Account.create({ email: 'pris@edu.devinci.fr', passwordHash: 'x', role: 'member', name: 'Membre', associationId: 1 })
    expect((await admin().put(`/api/students/${alice.id}`).send({ email: 'pris@edu.devinci.fr' })).status).toBe(409)
  })

  it('answers 404 for an unknown profile', async () => {
    expect((await admin().put('/api/students/999').send({ program: 'IA' })).status).toBe(404)
  })
})
