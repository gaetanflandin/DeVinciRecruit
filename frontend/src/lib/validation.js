// Règles de validation alignées sur celles du backend.
// Chaque validateur renvoie un message d'erreur (string) ou null si la valeur est valide.

// Même expression régulière que backend/src/utils/studentValidation.js
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export const isBlank = (value) => value === undefined || value === null || String(value).trim() === ''

export const required = (value) => (isBlank(value) ? 'Ce champ est obligatoire.' : null)

export const email = (value) => {
  if (isBlank(value)) return 'Ce champ est obligatoire.'
  return EMAIL_REGEX.test(String(value).trim()) ? null : 'Adresse email invalide.'
}

// Année d'étude : entier entre 1 et 5 (comme le backend)
export const studyYear = (value) => {
  if (isBlank(value)) return 'Ce champ est obligatoire.'
  const year = Number(value)
  return Number.isInteger(year) && year >= 1 && year <= 5 ? null : "L'année doit être comprise entre 1 et 5."
}

/**
 * Applique un ensemble de règles à des valeurs de formulaire.
 * @param {Record<string, unknown>} values
 * @param {Record<string, (value: unknown) => string|null>} rules
 * @returns {Record<string, string>} les erreurs, par nom de champ (vide si tout est valide)
 */
export function validate(values, rules) {
  const errors = {}
  for (const [field, rule] of Object.entries(rules)) {
    const message = rule(values[field])
    if (message) errors[field] = message
  }
  return errors
}

// Motivation : au moins 20 caractères (comme le backend)
export const MOTIVATION_MIN = 20
export const motivation = (value) => {
  if (isBlank(value)) return 'Ce champ est obligatoire.'
  const length = String(value).trim().length
  return length >= MOTIVATION_MIN ? null : `Au moins ${MOTIVATION_MIN} caractères (actuellement ${length}).`
}

// Règles des champs fixes d'une candidature (POST/PUT /api/applications)
export const applicationRules = {
  major: required,
  motivation,
}

/**
 * Valide les réponses aux questions d'un formulaire d'association.
 * @param {{ name: string, type: string, required?: boolean }[]} fields
 * @param {Record<string, unknown>} answers valeurs par nom de champ
 */
export function validateAnswers(fields, answers) {
  const errors = {}
  for (const field of fields) {
    const value = answers[field.name]
    if (field.type === 'checkbox') {
      if (field.required && value !== true) errors[field.name] = 'Cette case doit être cochée.'
      continue
    }
    if (isBlank(value)) {
      if (field.required) errors[field.name] = 'Ce champ est obligatoire.'
      continue
    }
    if (field.type === 'email' && email(value)) errors[field.name] = 'Adresse email invalide.'
    if (field.type === 'number' && !Number.isFinite(Number(value))) errors[field.name] = 'Saisissez un nombre.'
  }
  return errors
}

// Règles du profil d'association (PUT /api/associations/:id) : 4 champs texte non vides
export const associationRules = {
  name: required,
  description: required,
  category: required,
  logoUrl: required,
}

const ISO_DAY = /^\d{4}-\d{2}-\d{2}$/
const isIsoDay = (value) => ISO_DAY.test(value ?? '') && !Number.isNaN(new Date(value).getTime())

/**
 * Valide un formulaire de candidature comme le backend (form.controller.js) :
 * titre obligatoire, dates valides avec ouverture < clôture, au moins une question,
 * libellés et noms uniques, options obligatoires pour une liste.
 * @returns {{ errors: Record<string, string>, fieldErrors: Record<string, string> }}
 */
export function validateFormDefinition({ title, openDate, closeDate, fields }) {
  const errors = {}
  if (isBlank(title)) errors.title = 'Le titre est obligatoire.'
  if (!isIsoDay(openDate)) errors.openDate = "Indiquez une date d'ouverture."
  if (!isIsoDay(closeDate)) errors.closeDate = 'Indiquez une date de clôture.'
  else if (isIsoDay(openDate) && openDate >= closeDate) errors.closeDate = "La clôture doit être après l'ouverture."
  if (fields.length === 0) errors.fields = 'Ajoutez au moins une question.'

  const fieldErrors = {}
  const labels = new Set()
  for (const field of fields) {
    const label = field.label.trim().toLowerCase()
    if (!label) fieldErrors[field.key] = 'Le libellé de la question est obligatoire.'
    else if (labels.has(label)) fieldErrors[field.key] = 'Deux questions ne peuvent pas avoir le même libellé.'
    else if (field.type === 'select' && field.options.length === 0) fieldErrors[field.key] = 'Ajoutez au moins une option.'
    labels.add(label)
  }
  return { errors, fieldErrors }
}

// --- Comptes (POST /api/auth/*) ---------------------------------------------

// Inscription étudiante réservée aux emails de l'école (SRS 3.1.3), comme le backend
export const SCHOOL_EMAIL_DOMAIN = import.meta.env.VITE_SCHOOL_EMAIL_DOMAIN || 'edu.devinci.fr'

export const schoolEmail = (value) =>
  email(value) ??
  (String(value).trim().toLowerCase().endsWith(`@${SCHOOL_EMAIL_DOMAIN}`) ? null : `Utilisez votre adresse de l'école (@${SCHOOL_EMAIL_DOMAIN}).`)

// Mot de passe : 8 à 128 caractères (comme le backend)
export const PASSWORD_MIN = 8
export const password = (value) => {
  if (isBlank(value)) return 'Ce champ est obligatoire.'
  if (String(value).length < PASSWORD_MIN) return `Au moins ${PASSWORD_MIN} caractères.`
  return String(value).length > 128 ? '128 caractères maximum.' : null
}

/** Vérifie le mot de passe et sa confirmation ; renvoie les erreurs par champ. */
export function validatePasswordPair(values, field = 'password', confirmField = 'passwordConfirm') {
  const errors = {}
  const passwordError = password(values[field])
  if (passwordError) errors[field] = passwordError
  else if (values[field] !== values[confirmField]) errors[confirmField] = 'Les deux mots de passe ne correspondent pas.'
  return errors
}

// Règles du formulaire étudiant (POST/PUT /api/students)
export const studentRules = {
  firstName: required,
  lastName: required,
  email,
  studentId: required,
  program: required,
  year: studyYear,
}
