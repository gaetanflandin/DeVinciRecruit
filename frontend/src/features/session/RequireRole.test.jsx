import { screen } from '@testing-library/react'
import { Route, Routes } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import { fakeToken, renderWithProviders, storeSession } from '../../test/render'
import RequireRole from './RequireRole'

const routes = (
  <Routes>
    <Route path="admin" element={<RequireRole role="admin" />}>
      <Route index element={<p>Page admin</p>} />
    </Route>
    <Route path="compte" element={<RequireRole role={['student', 'admin']} />}>
      <Route index element={<p>Mon compte</p>} />
    </Route>
    <Route path="connexion" element={<p>Connexion</p>} />
    <Route path="etudiant" element={<p>Espace étudiant</p>} />
  </Routes>
)

describe('RequireRole', () => {
  it('renvoie vers la connexion sans session', () => {
    renderWithProviders(routes, { route: '/admin' })
    expect(screen.getByText('Connexion')).toBeInTheDocument()
  })

  it('renvoie vers la connexion quand le jeton a expiré', () => {
    storeSession({ role: 'admin', name: 'Admin' }, fakeToken(-60))
    renderWithProviders(routes, { route: '/admin' })
    expect(screen.getByText('Connexion')).toBeInTheDocument()
  })

  it("renvoie un utilisateur connecté vers son propre espace s'il n'a pas le rôle", () => {
    storeSession({ role: 'student', studentId: 1, name: 'Alice' })
    renderWithProviders(routes, { route: '/admin' })
    expect(screen.getByText('Espace étudiant')).toBeInTheDocument()
  })

  it('affiche la page pour un rôle autorisé', () => {
    storeSession({ role: 'admin', name: 'Admin' })
    renderWithProviders(routes, { route: '/admin' })
    expect(screen.getByText('Page admin')).toBeInTheDocument()
  })

  it('accepte une liste de rôles', () => {
    storeSession({ role: 'student', studentId: 1, name: 'Alice' })
    renderWithProviders(routes, { route: '/compte' })
    expect(screen.getByText('Mon compte')).toBeInTheDocument()
  })
})
