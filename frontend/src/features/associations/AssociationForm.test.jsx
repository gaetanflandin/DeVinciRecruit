import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import AssociationForm from './AssociationForm'

describe('AssociationForm', () => {
  it("n'envoie rien tant que les champs obligatoires sont vides et relie les erreurs aux champs", async () => {
    const onSubmit = vi.fn()
    render(<AssociationForm submitLabel="Créer" onSubmit={onSubmit} withAccount />)

    await userEvent.type(screen.getByLabelText(/^Mot de passe/), 'motdepasse')
    await userEvent.type(screen.getByLabelText(/Confirmer/), 'autre-chose')
    await userEvent.click(screen.getByRole('button', { name: 'Créer' }))

    expect(onSubmit).not.toHaveBeenCalled()
    const name = screen.getByLabelText(/Nom de l'association/)
    expect(name).toHaveAttribute('aria-invalid', 'true')
    expect(name).toHaveAccessibleDescription('Ce champ est obligatoire.')
    expect(screen.getByLabelText(/Votre nom/)).toHaveAttribute('aria-invalid', 'true')
    expect(screen.getByLabelText(/Confirmer/)).toHaveAccessibleDescription('Les deux mots de passe ne correspondent pas.')
  })

  it('envoie des valeurs nettoyées et affiche le message de succès', async () => {
    const onSubmit = vi.fn().mockResolvedValue('Association créée.')
    render(<AssociationForm submitLabel="Créer" onSubmit={onSubmit} withAccount />)

    await userEvent.type(screen.getByLabelText(/Nom de l'association/), '  Robotique  ')
    await userEvent.type(screen.getByLabelText(/Catégorie/), 'Technique')
    await userEvent.type(screen.getByLabelText(/Description/), 'Nous construisons des robots.')
    await userEvent.type(screen.getByLabelText(/Votre nom/), 'Alice Martin')
    await userEvent.type(screen.getByLabelText(/^Email/), 'alice@devinci.fr')
    await userEvent.type(screen.getByLabelText(/^Mot de passe/), 'motdepasse')
    await userEvent.type(screen.getByLabelText(/Confirmer/), 'motdepasse')
    await userEvent.click(screen.getByRole('button', { name: 'Créer' }))

    expect(onSubmit).toHaveBeenCalledWith(
      { name: 'Robotique', category: 'Technique', description: 'Nous construisons des robots.', logoUrl: '/logos/default.svg' },
      { name: 'Alice Martin', email: 'alice@devinci.fr', password: 'motdepasse' },
    )
    expect(await screen.findByText('Association créée.')).toBeInTheDocument()
  })

  it("traduit l'erreur renvoyée par l'API", async () => {
    const onSubmit = vi.fn().mockRejectedValue({ status: 400 })
    render(<AssociationForm submitLabel="Enregistrer" onSubmit={onSubmit} initialValues={{ name: 'A', category: 'B', description: 'C', logoUrl: 'D' }} />)
    await userEvent.click(screen.getByRole('button', { name: 'Enregistrer' }))
    expect(await screen.findByText('Certaines informations sont invalides.')).toBeInTheDocument()
  })
})
