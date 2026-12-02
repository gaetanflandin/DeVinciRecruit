import { describe, expect, it } from 'vitest'
import { email, motivation, studyYear, validate, validateAnswers, validateFormDefinition, studentRules } from './validation'

describe('validateurs simples', () => {
  it('email : refuse une adresse vide ou mal formée', () => {
    expect(email('')).toBe('Ce champ est obligatoire.')
    expect(email('alice@')).toBe('Adresse email invalide.')
    expect(email(' alice@edu.devinci.fr ')).toBeNull()
  })

  it("studyYear : entier de 1 à 5, comme le backend", () => {
    expect(studyYear('3')).toBeNull()
    expect(studyYear(0)).not.toBeNull()
    expect(studyYear(6)).not.toBeNull()
    expect(studyYear('2.5')).not.toBeNull()
  })

  it('motivation : au moins 20 caractères, en ignorant les espaces autour', () => {
    expect(motivation('   trop court   ')).toMatch(/Au moins 20 caractères/)
    expect(motivation('Je veux rejoindre le bureau.')).toBeNull()
  })
})

describe('validate', () => {
  it('renvoie une erreur par champ invalide', () => {
    const errors = validate({ firstName: 'Alice', lastName: '', email: 'x', studentId: 'E1', program: 'IA', year: 9 }, studentRules)
    expect(Object.keys(errors).sort()).toEqual(['email', 'lastName', 'year'])
  })
})

describe('validateAnswers', () => {
  const fields = [
    { name: 'pole', type: 'select', required: true },
    { name: 'heures', type: 'number', required: false },
    { name: 'charte', type: 'checkbox', required: true },
  ]

  it('signale les réponses obligatoires manquantes et les nombres invalides', () => {
    expect(validateAnswers(fields, { heures: 'abc' })).toEqual({
      pole: 'Ce champ est obligatoire.',
      heures: 'Saisissez un nombre.',
      charte: 'Cette case doit être cochée.',
    })
  })

  it('accepte des réponses complètes', () => {
    expect(validateAnswers(fields, { pole: 'Com', heures: '4', charte: true })).toEqual({})
  })
})

describe('validateFormDefinition', () => {
  const question = (key, label, extra = {}) => ({ key, label, type: 'text', options: [], ...extra })

  it("exige un titre, des dates dans l'ordre et au moins une question", () => {
    const { errors } = validateFormDefinition({ title: ' ', openDate: '2026-10-10', closeDate: '2026-10-01', fields: [] })
    expect(errors).toEqual({
      title: 'Le titre est obligatoire.',
      closeDate: "La clôture doit être après l'ouverture.",
      fields: 'Ajoutez au moins une question.',
    })
  })

  it('refuse les libellés en double et les listes sans option', () => {
    const { fieldErrors } = validateFormDefinition({
      title: 'Campagne',
      openDate: '2026-10-01',
      closeDate: '2026-10-31',
      fields: [question('a', 'Pôle'), question('b', 'pôle'), question('c', 'Choix', { type: 'select' })],
    })
    expect(fieldErrors).toEqual({ b: 'Deux questions ne peuvent pas avoir le même libellé.', c: 'Ajoutez au moins une option.' })
  })
})
