import Button from '../components/ui/Button'
import { EmptyState } from '../components/ui/States'
import useDocumentTitle from '../lib/useDocumentTitle'

export default function NotFoundPage() {
  useDocumentTitle('Page introuvable')

  return (
    <EmptyState
      title="Page introuvable"
      description="Cette adresse ne correspond à aucune page de DeVinci Recruit."
      action={<Button to="/">Retour à l&apos;accueil</Button>}
      className="mx-auto max-w-xl"
    />
  )
}
