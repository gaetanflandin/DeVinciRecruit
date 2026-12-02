import { describe, expect, it } from 'vitest'
import { errorMessage } from './errors'

describe('errorMessage', () => {
  it('traduit les codes HTTP connus', () => {
    expect(errorMessage({ status: 0 })).toMatch(/backend/)
    expect(errorMessage({ status: 404 })).toBe("L'élément demandé est introuvable.")
  })

  it("privilégie les messages propres à l'écran", () => {
    expect(errorMessage({ status: 409 }, { 409: 'Déjà réservé.' })).toBe('Déjà réservé.')
  })

  it('a un message par défaut', () => {
    expect(errorMessage(new Error('boom'))).toBe('Une erreur inattendue est survenue.')
  })
})
