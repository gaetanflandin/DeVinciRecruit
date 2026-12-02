// Client HTTP unique pour parler au backend Express.
// L'URL de base vient du fichier .env (VITE_API_URL).

const BASE_URL = import.meta.env.VITE_API_URL || '/api'

/**
 * Erreur renvoyée par l'API.
 * Le backend utilise deux formats : { error: "message" } et { error: true, message }.
 * Les deux sont ramenés ici à { status, message }.
 */
export class ApiError extends Error {
  constructor(status, message) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

// Jeton de la session (JWT) et réaction à un jeton refusé : tenus à jour par SessionProvider
let authToken = null
let onUnauthorized = () => {}

/** @param {string|null} token jeton envoyé dans l'en-tête Authorization (null : aucun) */
export function setAuthToken(token) {
  authToken = token
}

/** @param {() => void} handler appelé quand l'API refuse le jeton envoyé (401) */
export function setUnauthorizedHandler(handler) {
  onUnauthorized = handler
}

function readErrorMessage(data, status) {
  if (data && typeof data.error === 'string') return data.error
  if (data && typeof data.message === 'string') return data.message
  return `HTTP ${status}`
}

/**
 * Appelle l'API et renvoie le JSON de la réponse (ou null pour un 204).
 * @param {string} path chemin relatif, ex : '/students'
 * @param {{ method?: string, body?: unknown, headers?: Record<string, string> }} [options]
 */
export async function apiFetch(path, { method = 'GET', body, headers = {} } = {}) {
  const token = authToken
  let response
  try {
    response = await fetch(`${BASE_URL}${path}`, {
      method,
      headers: {
        Accept: 'application/json',
        ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...headers,
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    })
  } catch {
    // Le serveur ne répond pas du tout (backend arrêté, réseau coupé…)
    throw new ApiError(0, 'Network error')
  }

  if (response.status === 204) return null

  const isJson = response.headers.get('content-type')?.includes('application/json')
  const data = isJson ? await response.json() : null

  // Jeton expiré ou invalide : la session est fermée (un 401 sans jeton est une erreur normale, ex. mauvais mot de passe)
  if (response.status === 401 && token) onUnauthorized()
  if (!response.ok) throw new ApiError(response.status, readErrorMessage(data, response.status))
  return data
}
