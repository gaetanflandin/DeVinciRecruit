import PropTypes from 'prop-types'
import { useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import Badge from '../components/ui/Badge'
import Button from '../components/ui/Button'
import Card from '../components/ui/Card'
import ConfirmButton from '../components/ui/ConfirmButton'
import PageHeader from '../components/ui/PageHeader'
import { Alert, EmptyState, QueryState } from '../components/ui/States'
import { useDeleteApplication, useMyApplications } from '../features/applications/hooks'
import { APPLICATION_STATUS, isEditable, isFinal, statusOf } from '../features/applications/status'
import { useForms } from '../features/forms/hooks'
import useSession from '../features/session/useSession'
import { useStudent } from '../features/students/hooks'
import { errorMessage } from '../lib/errors'
import { formatDate } from '../lib/format'

// Affiche une réponse selon son type
const displayValue = (value) => (value === true ? 'Oui' : value === false ? 'Non' : value === '' || value == null ? '—' : String(value))

function ApplicationCard({ application, form }) {
  const status = statusOf(application)
  const deleteApplication = useDeleteApplication()
  const [error, setError] = useState(null)
  const labelOf = (name) => form?.fields.find((field) => field.name === name)?.label || name

  async function handleWithdraw() {
    setError(null)
    try {
      await deleteApplication.mutateAsync(application.id)
    } catch (err) {
      setError(errorMessage(err))
    }
  }

  return (
    <Card as="li" className="p-5 sm:p-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <Link to={`/associations/${application.associationId}`} className="font-display text-xl font-semibold text-ink hover:text-brand-700">
              {application.associationName}
            </Link>
            <Badge tone={status.tone}>{status.label}</Badge>
          </div>
          <p className="tabular mt-1 text-sm text-muted">
            {form ? `${form.title} · ` : ''}Envoyée le {formatDate(application.createdAt)}
            {isFinal(application) && application.decidedAt ? ` · Décision le ${formatDate(application.decidedAt)}` : ''}
          </p>
        </div>
        <div className="flex shrink-0 gap-2">
          {application.status === 'interview' && (
            <Button to="/etudiant/entretiens" size="sm">
              Réserver mon entretien
            </Button>
          )}
          {isEditable(application) && (
            <Button to={`/etudiant/candidatures/${application.id}/modifier`} variant="secondary" size="sm">
              Modifier
            </Button>
          )}
          {!isFinal(application) && (
            <ConfirmButton
              variant="danger"
              size="sm"
              title="Retirer cette candidature ?"
              description={`Votre candidature à ${application.associationName} sera définitivement supprimée.`}
              confirmLabel="Retirer"
              loading={deleteApplication.isPending}
              onConfirm={handleWithdraw}
            >
              Retirer
            </ConfirmButton>
          )}
        </div>
      </div>

      {error && (
        <div className="mt-3">
          <Alert>{error}</Alert>
        </div>
      )}

      <details className="group mt-4 border-t border-line pt-4">
        <summary className="cursor-pointer text-sm font-medium text-brand-600 hover:text-brand-700">Voir ma candidature</summary>
        <dl className="mt-4 grid gap-4 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-muted">Filière</dt>
            <dd className="text-ink">{application.major}</dd>
          </div>
          <div>
            <dt className="text-muted">Poste souhaité</dt>
            <dd className="text-ink">{displayValue(application.position)}</dd>
          </div>
          <div className="sm:col-span-2">
            <dt className="text-muted">Motivation</dt>
            <dd className="whitespace-pre-line text-ink">{application.motivation}</dd>
          </div>
          <div className="sm:col-span-2">
            <dt className="text-muted">Disponibilités</dt>
            <dd className="text-ink">{displayValue(application.availability)}</dd>
          </div>
          {(application.answers ?? []).map((answer) => (
            <div key={answer.name} className="sm:col-span-2">
              <dt className="text-muted">{labelOf(answer.name)}</dt>
              <dd className="whitespace-pre-line text-ink">{displayValue(answer.value)}</dd>
            </div>
          ))}
        </dl>
      </details>
    </Card>
  )
}

ApplicationCard.propTypes = {
  application: PropTypes.object.isRequired,
  form: PropTypes.object,
}

function Counters({ applications }) {
  return (
    <dl className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
      {Object.entries(APPLICATION_STATUS).map(([key, status]) => (
        <Card key={key} className="px-4 py-3">
          <dt className="text-xs text-muted">{status.label}</dt>
          <dd className="tabular font-display text-2xl font-semibold text-ink">{applications.filter((application) => application.status === key).length}</dd>
        </Card>
      ))}
    </dl>
  )
}

Counters.propTypes = { applications: PropTypes.array.isRequired }

export default function MyApplicationsPage() {
  const { session } = useSession()
  const location = useLocation()
  const student = useStudent(session.studentId)
  const applications = useMyApplications(student.data?.email)
  const forms = useForms()
  const formById = (id) => forms.data?.find((form) => form.id === id)

  return (
    <div>
      <PageHeader
        eyebrow="Espace étudiant"
        title="Mes candidatures"
        description="Suivez l'avancement de vos candidatures et modifiez-les tant qu'elles n'ont pas été traitées."
        actions={<Button to="/associations">Trouver une association</Button>}
      />

      {location.state?.created && (
        <div className="mb-6">
          <Alert tone="success">Votre candidature à {location.state.created} a bien été envoyée.</Alert>
        </div>
      )}

      <QueryState query={student.isError ? student : applications} loadingRows={3}>
        {(list) =>
          list.length === 0 ? (
            <EmptyState
              title="Aucune candidature pour l'instant"
              description="Parcourez les associations et candidatez à celles qui ont une campagne ouverte."
              action={<Button to="/associations">Parcourir les associations</Button>}
            />
          ) : (
            <>
              <Counters applications={list} />
              <ul className="flex flex-col gap-4">
                {list.map((application) => (
                  <ApplicationCard key={application.id} application={application} form={formById(application.formId)} />
                ))}
              </ul>
            </>
          )
        }
      </QueryState>
    </div>
  )
}
