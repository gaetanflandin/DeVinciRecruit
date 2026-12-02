import { render } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import PageHeader from '../components/ui/PageHeader'

describe("titre de l'onglet", () => {
  it('PageHeader met le titre de la page dans document.title, puis le rétablit', () => {
    const { unmount } = render(<PageHeader title="Mes candidatures" />)
    expect(document.title).toBe('Mes candidatures · DeVinci Recruit')
    unmount()
    expect(document.title).toBe('DeVinci Recruit')
  })

  it('utilise documentTitle quand le titre affiché est dynamique', () => {
    render(<PageHeader title="Bonjour Alice" documentTitle="Tableau de bord" />)
    expect(document.title).toBe('Tableau de bord · DeVinci Recruit')
  })
})
