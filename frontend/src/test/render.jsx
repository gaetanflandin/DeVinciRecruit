// Rendu d'un composant avec les fournisseurs de l'application (routeur, TanStack Query, session).
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import SessionProvider from '../features/session/SessionProvider'

export function renderWithProviders(ui, { route = '/' } = {}) {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={queryClient}>
      <SessionProvider>
        <MemoryRouter initialEntries={[route]}>{ui}</MemoryRouter>
      </SessionProvider>
    </QueryClientProvider>,
  )
}

/** Faux JWT (non signé) : seul le champ `exp` est lu par le frontend. */
export function fakeToken(expiresInSeconds = 3600) {
  const encode = (value) => btoa(JSON.stringify(value)).replace(/=+$/, '')
  return `${encode({ alg: 'HS256', typ: 'JWT' })}.${encode({ exp: Math.floor(Date.now() / 1000) + expiresInSeconds })}.signature`
}

/** Enregistre une session dans le navigateur, comme après une connexion. */
export function storeSession(session, token = fakeToken()) {
  localStorage.setItem('dvr-auth', JSON.stringify({ token, session }))
}
