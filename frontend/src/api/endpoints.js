// Une fonction par endpoint du backend.
// Les formes des données suivent les modèles Mongoose de backend/src/models.
import { apiFetch } from './client'

/**
 * @typedef {Object} Student
 * @property {number} id
 * @property {string} firstName
 * @property {string} lastName
 * @property {string} email
 * @property {string} studentId  numéro étudiant, ex : "E2024001"
 * @property {string} program
 * @property {number} year       entre 1 et 5
 * @property {string} createdAt
 */

/**
 * @typedef {Object} Association
 * @property {number} id
 * @property {string} name
 * @property {string} description
 * @property {string} category
 * @property {string} logoUrl
 * @property {boolean} active
 */

/**
 * @typedef {Object} FormField
 * @property {string} name
 * @property {'text'|'textarea'|'email'|'number'|'date'|'select'|'checkbox'} type
 * @property {string} [label]
 * @property {boolean} [required]
 * @property {string[]} [options]  uniquement pour le type select
 */

/**
 * @typedef {Object} ApplicationForm
 * @property {number} id
 * @property {number} associationId
 * @property {string} title
 * @property {FormField[]} fields
 * @property {string} openDate   date ISO (AAAA-MM-JJ)
 * @property {string} closeDate  date ISO (AAAA-MM-JJ)
 */

/**
 * @typedef {Object} Application
 * @property {number} id
 * @property {number} associationId
 * @property {string} associationName
 * @property {number} [formId]
 * @property {{ name: string, value: unknown }[]} [answers]
 * @property {string} firstName
 * @property {string} lastName
 * @property {string} email
 * @property {number} year
 * @property {string} major
 * @property {string} motivation
 * @property {string|null} position
 * @property {string|null} availability
 * @property {'pending'|'interview'|'accepted'|'rejected'} status
 * @property {string} [decidedBy]
 * @property {string} [decidedAt]
 * @property {string} createdAt
 */

/**
 * @typedef {Object} Interview
 * @property {number} id
 * @property {number} associationId
 * @property {number} roomId
 * @property {string} date       AAAA-MM-JJ
 * @property {string} startTime  HH:mm
 * @property {string} endTime    HH:mm
 * @property {number|null} studentId
 * @property {'available'|'booked'|'cancelled'} status
 */

/** @typedef {{ id: number, name: string, capacity: number }} Room */

/**
 * @typedef {Object} Account   compte de connexion (jamais de mot de passe dans les réponses)
 * @property {number} id
 * @property {string} email
 * @property {'student'|'member'|'president'|'admin'} role
 * @property {string} name
 * @property {number|null} studentId       profil étudiant lié (rôle student)
 * @property {number|null} associationId   association (rôles member et president)
 * @property {string|null} [associationName]
 */

/** @typedef {{ token: string, user: Account }} AuthResponse */

// --- Authentification ------------------------------------------------------
export const authApi = {
  login: (credentials) => apiFetch('/auth/login', { method: 'POST', body: credentials }),
  registerStudent: (student) => apiFetch('/auth/register/student', { method: 'POST', body: student }),
  // { association: { name, description, category, logoUrl }, name, email, password }
  registerAssociation: (data) => apiFetch('/auth/register/association', { method: 'POST', body: data }),
  me: () => apiFetch('/auth/me'),
  changePassword: (currentPassword, newPassword) => apiFetch('/auth/password', { method: 'PUT', body: { currentPassword, newPassword } }),
}

// --- Bureau d'une association (président ou admin pour modifier) -----------
export const membersApi = {
  list: (associationId) => apiFetch(`/associations/${associationId}/members`),
  add: (associationId, member) => apiFetch(`/associations/${associationId}/members`, { method: 'POST', body: member }),
  remove: (associationId, accountId) => apiFetch(`/associations/${associationId}/members/${accountId}`, { method: 'DELETE' }),
}

// --- Étudiants -------------------------------------------------------------
export const studentsApi = {
  list: () => apiFetch('/students'),
  get: (id) => apiFetch(`/students/${id}`),
  create: (student) => apiFetch('/students', { method: 'POST', body: student }),
  update: (id, changes) => apiFetch(`/students/${id}`, { method: 'PUT', body: changes }),
  remove: (id) => apiFetch(`/students/${id}`, { method: 'DELETE' }),
}

// --- Associations ----------------------------------------------------------
export const associationsApi = {
  list: () => apiFetch('/associations'),
  get: (id) => apiFetch(`/associations/${id}`),
  create: (association) => apiFetch('/associations', { method: 'POST', body: association }),
  update: (id, association) => apiFetch(`/associations/${id}`, { method: 'PUT', body: association }),
  // 409 si l'association a encore des formulaires, candidatures ou créneaux
  remove: (id) => apiFetch(`/associations/${id}`, { method: 'DELETE' }),
}

// --- Formulaires de candidature --------------------------------------------
export const formsApi = {
  list: () => apiFetch('/forms'),
  get: (id) => apiFetch(`/forms/${id}`),
  create: (form) => apiFetch('/forms', { method: 'POST', body: form }),
  update: (id, form) => apiFetch(`/forms/${id}`, { method: 'PUT', body: form }),
  remove: (id) => apiFetch(`/forms/${id}`, { method: 'DELETE' }),
}

// --- Candidatures ----------------------------------------------------------
export const applicationsApi = {
  list: (associationId) =>
    apiFetch(associationId ? `/applications?associationId=${associationId}` : '/applications'),
  get: (id) => apiFetch(`/applications/${id}`),
  create: (application) => apiFetch('/applications', { method: 'POST', body: application }),
  update: (id, changes) => apiFetch(`/applications/${id}`, { method: 'PUT', body: changes }),
  remove: (id) => apiFetch(`/applications/${id}`, { method: 'DELETE' }),
  // Décision finale : réservée au président de l'association (vérifié par le backend via le jeton)
  decide: (id, decision) => apiFetch(`/applications/${id}/decision`, { method: 'PATCH', body: { decision } }),
}

// --- Entretiens et salles --------------------------------------------------
export const interviewsApi = {
  list: () => apiFetch('/interviews'),
  available: () => apiFetch('/interviews/available'),
  get: (id) => apiFetch(`/interviews/${id}`),
  create: (interview) => apiFetch('/interviews', { method: 'POST', body: interview }),
  update: (id, changes) => apiFetch(`/interviews/${id}`, { method: 'PUT', body: changes }),
  remove: (id) => apiFetch(`/interviews/${id}`, { method: 'DELETE' }),
  book: (id, studentId) => apiFetch(`/interviews/${id}/book`, { method: 'POST', body: { studentId } }),
  rooms: () => apiFetch('/interviews/rooms'),
  availableRooms: ({ date, startTime, endTime }) =>
    apiFetch(`/interviews/rooms/available?${new URLSearchParams({ date, startTime, endTime })}`),
}
