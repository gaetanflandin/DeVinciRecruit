import PropTypes from 'prop-types'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { setAuthToken, setUnauthorizedHandler } from '../../api/client'
import { STORAGE_KEY, readStoredAuth, sessionFromUser, tokenExpiry } from './auth'
import { SessionContext } from './SessionContext'

/**
 * Session authentifiée : le jeton JWT renvoyé par /api/auth/login (ou l'inscription)
 * est gardé dans le localStorage et envoyé par apiFetch dans l'en-tête Authorization.
 * La session se ferme à l'expiration du jeton ou dès que l'API le refuse (401).
 */
export default function SessionProvider({ children }) {
  // Le jeton est donné au client HTTP dès le premier rendu : les requêtes des pages partent avant les effets
  const [auth, setAuth] = useState(() => {
    const stored = readStoredAuth()
    setAuthToken(stored?.token ?? null)
    return stored
  })
  // Message affiché sur la page de connexion après une expiration
  const [notice, setNotice] = useState(null)
  const queryClient = useQueryClient()

  const store = useCallback((next) => {
    setAuthToken(next?.token ?? null)
    if (next) localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
    else localStorage.removeItem(STORAGE_KEY)
    setAuth(next)
  }, [])

  /** @param {import('../../api/endpoints').AuthResponse} response */
  const signIn = useCallback(
    (response) => {
      setNotice(null)
      store({ token: response.token, session: sessionFromUser(response.user) })
    },
    [store],
  )

  const signOut = useCallback(
    (reason) => {
      store(null)
      setNotice(reason === 'expired' ? 'Votre session a expiré. Reconnectez-vous pour continuer.' : null)
      queryClient.clear()
    },
    [store, queryClient],
  )

  /** Met à jour un champ affiché de la session (ex : nouveau nom de l'association). */
  const updateSession = useCallback((changes) => store(auth && { ...auth, session: { ...auth.session, ...changes } }), [auth, store])

  // Jeton refusé par l'API (expiré, compte supprimé…) : la session est fermée
  useEffect(() => {
    setUnauthorizedHandler(() => signOut('expired'))
  }, [signOut])

  // Déconnexion automatique à l'expiration du jeton
  useEffect(() => {
    if (!auth) return undefined
    const delay = (tokenExpiry(auth.token) ?? 0) - Date.now()
    const timer = setTimeout(() => signOut('expired'), Math.max(delay, 0))
    return () => clearTimeout(timer)
  }, [auth, signOut])

  const value = useMemo(
    () => ({ session: auth?.session ?? null, notice, signIn, signOut, updateSession }),
    [auth, notice, signIn, signOut, updateSession],
  )

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>
}

SessionProvider.propTypes = {
  children: PropTypes.node.isRequired,
}
