import PropTypes from 'prop-types'
import { Link, useParams } from 'react-router-dom'
import Badge from '../components/ui/Badge'
import Button from '../components/ui/Button'
import Card from '../components/ui/Card'
import { EmptyState, QueryState } from '../components/ui/States'
import AssociationLogo from '../features/associations/AssociationLogo'
import { useAssociation } from '../features/associations/hooks'
import { useAssociationForms } from '../features/forms/hooks'
import { FORM_STATUS, byStatus, formStatus } from '../features/forms/status'
import useSession from '../features/session/useSession'
import { formatDate } from '../lib/format'
import useDocumentTitle from '../lib/useDocumentTitle'

// Bouton d'action d'une campagne, selon le statut et le rôle du visiteur
function FormAction({ form }) {
  const { session } = useSession()
  if (formStatus(form) !== 'open' || session?.role === 'association') return null

  if (session?.role === 'student') return <Button to={`/candidater/${form.id}`}>Candidater</Button>

  return (
    <Button to="/connexion" state={{ from: `/candidater/${form.id}` }} variant="secondary">
      Se connecter pour candidater
    </Button>
  )
}

FormAction.propTypes = {
  form: PropTypes.shape({ id: PropTypes.number.isRequired }).isRequired,
}

function FormCard({ form }) {
  const status = FORM_STATUS[formStatus(form)]
  const questions = form.fields.length

  return (
    <Card as="li" className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="text-lg font-semibold text-ink">{form.title}</h3>
          <Badge tone={status.tone}>{status.label}</Badge>
        </div>
        <p className="tabular mt-1 text-sm text-muted">
          Du {formatDate(form.openDate)} au {formatDate(form.closeDate)} · {questions} question{questions > 1 ? 's' : ''}
        </p>
      </div>
      <FormAction form={form} />
    </Card>
  )
}

FormCard.propTypes = {
  form: PropTypes.shape({
    id: PropTypes.number.isRequired,
    title: PropTypes.string.isRequired,
    openDate: PropTypes.string.isRequired,
    closeDate: PropTypes.string.isRequired,
    fields: PropTypes.array.isRequired,
  }).isRequired,
}

export default function AssociationDetailPage() {
  const { id } = useParams()
  const association = useAssociation(id)
  const forms = useAssociationForms(id)
  useDocumentTitle(association.data?.name)

  if (association.error?.status === 404) {
    return (
      <EmptyState
        title="Association introuvable"
        description="Cette association n'existe pas ou a été supprimée."
        action={<Button to="/associations">Voir toutes les associations</Button>}
        className="mx-auto max-w-xl"
      />
    )
  }

  return (
    <div className="flex flex-col gap-10">
      <Link to="/associations" className="self-start text-sm font-medium text-muted hover:text-brand-700">
        <span aria-hidden="true">←</span> Toutes les associations
      </Link>

      <QueryState query={association} loadingRows={2}>
        {(data) => (
          <header className="flex flex-col gap-6 border-b border-line pb-8 sm:flex-row sm:items-center">
            <AssociationLogo association={data} size="lg" />
            <div className="max-w-3xl">
              <Badge tone="brand">{data.category}</Badge>
              <h1 className="mt-2 text-4xl font-semibold text-ink sm:text-5xl">{data.name}</h1>
              <p className="mt-3 text-lg text-muted">{data.description}</p>
            </div>
          </header>
        )}
      </QueryState>

      <section aria-labelledby="campagnes">
        <h2 id="campagnes" className="mb-4 text-2xl font-semibold text-ink">
          Campagnes de recrutement
        </h2>
        <QueryState
          query={forms}
          loadingRows={2}
          isEmpty={(list) => list.length === 0}
          empty={<EmptyState title="Pas de campagne pour le moment" description="Cette association n'a publié aucun formulaire de candidature. Revenez bientôt !" />}
        >
          {(list) => (
            <ul className="flex flex-col gap-3">
              {[...list].sort(byStatus).map((form) => (
                <FormCard key={form.id} form={form} />
              ))}
            </ul>
          )}
        </QueryState>
      </section>
    </div>
  )
}
