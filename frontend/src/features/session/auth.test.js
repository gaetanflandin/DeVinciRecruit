import { describe, expect, it } from 'vitest'
import { fakeToken } from '../../test/render'
import { isExpired, readStoredAuth, redirectAfterLogin, sessionFromUser, tokenExpiry } from './auth'

describe('sessionFromUser', () => {
  it('traduit chaque rôle du backend en session', () => {
    expect(sessionFromUser({ id: 1, email: 'a@edu.devinci.fr', role: 'student', name: 'Alice', studentId: 7 })).toEqual({
      accountId: 1,
      email: 'a@edu.devinci.fr',
      role: 'student',
      studentId: 7,
      name: 'Alice',
    })
    expect(sessionFromUser({ id: 2, email: 'b@devinci.fr', role: 'president', name: 'Bob', associationId: 3, associationName: 'BDE' })).toEqual({
      accountId: 2,
      email: 'b@devinci.fr',
      role: 'association',
      associationId: 3,
      associationName: 'BDE',
      boardRole: 'president',
      memberName: 'Bob',
    })
    expect(sessionFromUser({ id: 3, email: 'c@devinci.fr', role: 'member', name: 'Chloé', associationId: 3 })).toMatchObject({ role: 'association', boardRole: 'member', associationName: '' })
    expect(sessionFromUser({ id: 4, email: 'admin@devinci.fr', role: 'admin', name: 'Admin' })).toEqual({ accountId: 4, email: 'admin@devinci.fr', role: 'admin', name: 'Admin' })
  })
})

describe('jeton', () => {
  it("lit la date d'expiration", () => {
    const token = fakeToken(60)
    expect(tokenExpiry(token)).toBeGreaterThan(Date.now())
    expect(isExpired(token)).toBe(false)
    expect(isExpired(fakeToken(-1))).toBe(true)
  })

  it('considère un jeton illisible comme expiré', () => {
    expect(tokenExpiry('abc')).toBeNull()
    expect(isExpired('abc')).toBe(true)
  })

  it('ne relit une session stockée que si son jeton est valide', () => {
    const storage = new Map()
    const fake = { getItem: (key) => storage.get(key) ?? null }
    expect(readStoredAuth(fake)).toBeNull()
    storage.set('dvr-auth', '{pas du json')
    expect(readStoredAuth(fake)).toBeNull()
    storage.set('dvr-auth', JSON.stringify({ token: fakeToken(-10), session: { role: 'admin' } }))
    expect(readStoredAuth(fake)).toBeNull()
    const valid = { token: fakeToken(), session: { role: 'admin' } }
    storage.set('dvr-auth', JSON.stringify(valid))
    expect(readStoredAuth(fake)).toEqual(valid)
  })
})

describe('redirectAfterLogin', () => {
  it("renvoie vers la page demandée si le rôle y a accès, sinon vers l'accueil du rôle", () => {
    expect(redirectAfterLogin('student', '/candidater/4')).toBe('/candidater/4')
    expect(redirectAfterLogin('student', '/associations/2')).toBe('/associations/2')
    expect(redirectAfterLogin('student', '/asso/candidatures')).toBe('/etudiant')
    expect(redirectAfterLogin('association', '/candidater/4')).toBe('/asso')
    expect(redirectAfterLogin('admin', undefined)).toBe('/admin')
  })
})
