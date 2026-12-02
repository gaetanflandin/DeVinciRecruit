// Fonctions pures de la session (testées dans auth.test.js).

export const STORAGE_KEY = 'dvr-auth'

/**
 * Compte renvoyé par l'API → session utilisée par l'interface.
 * @param {import('../../api/endpoints').Account} user
 * @returns {import('./SessionContext').Session}
 */
export function sessionFromUser(user) {
  const common = { accountId: user.id, email: user.email }
  if (user.role === 'student') return { ...common, role: 'student', studentId: user.studentId, name: user.name }
  if (user.role === 'admin') return { ...common, role: 'admin', name: user.name }
  return {
    ...common,
    role: 'association',
    associationId: user.associationId,
    associationName: user.associationName ?? '',
    boardRole: user.role,
    memberName: user.name,
  }
}

/** Date d'expiration d'un JWT (en millisecondes), ou null s'il est illisible. */
export function tokenExpiry(token) {
  try {
    const payload = JSON.parse(atob(token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')))
    return typeof payload.exp === 'number' ? payload.exp * 1000 : null
  } catch {
    return null
  }
}

export const isExpired = (token, now = Date.now()) => {
  const expiry = tokenExpiry(token)
  return expiry === null || expiry <= now
}

/** Session gardée dans le navigateur, si son jeton est encore valide. */
export function readStoredAuth(storage = localStorage) {
  try {
    const stored = JSON.parse(storage.getItem(STORAGE_KEY))
    if (!stored?.token || !stored.session?.role || isExpired(stored.token)) return null
    return stored
  } catch {
    return null
  }
}

/** Page d'accueil de chaque rôle après connexion. */
export const HOME_BY_ROLE = { student: '/etudiant', association: '/asso', admin: '/admin' }

/** Préfixe des pages réservées à chaque rôle (pour ne pas renvoyer un étudiant vers /asso…). */
const AREA_BY_ROLE = { student: ['/etudiant', '/candidater'], association: ['/asso'], admin: ['/admin'] }

/** Page où aller après connexion : la page demandée si le rôle y a accès, sinon l'accueil du rôle. */
export function redirectAfterLogin(role, from) {
  // Comparaison par segment : /associations (public) n'est pas dans /asso
  const inArea = (area) => from === area || from.startsWith(`${area}/`)
  const areas = Object.values(AREA_BY_ROLE).flat()
  const allowed = from && (!areas.some(inArea) || AREA_BY_ROLE[role].some(inArea))
  return allowed ? from : HOME_BY_ROLE[role]
}
