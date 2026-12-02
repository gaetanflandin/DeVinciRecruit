import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { QueryState } from './States'

const renderState = (query) =>
  render(
    <QueryState query={query} isEmpty={(list) => list.length === 0} empty={<p>Liste vide</p>}>
      {(list) => <p>{list.length} élément(s)</p>}
    </QueryState>,
  )

describe('QueryState', () => {
  it('annonce le chargement', () => {
    renderState({ isPending: true })
    expect(screen.getByRole('status')).toHaveTextContent('Chargement…')
  })

  it('affiche une erreur traduite et relance la requête', async () => {
    const refetch = vi.fn()
    renderState({ isPending: false, isError: true, error: { status: 0 }, refetch })
    expect(screen.getByRole('alert')).toHaveTextContent('Impossible de joindre le serveur')
    await userEvent.click(screen.getByRole('button', { name: 'Réessayer' }))
    expect(refetch).toHaveBeenCalledOnce()
  })

  it("affiche l'état vide puis les données", () => {
    const { rerender } = renderState({ isPending: false, isError: false, data: [] })
    expect(screen.getByText('Liste vide')).toBeInTheDocument()
    rerender(
      <QueryState query={{ isPending: false, isError: false, data: [1, 2] }} isEmpty={(list) => list.length === 0}>
        {(list) => <p>{list.length} élément(s)</p>}
      </QueryState>,
    )
    expect(screen.getByText('2 élément(s)')).toBeInTheDocument()
  })
})
