import PropTypes from 'prop-types'
import { useState } from 'react'
import Badge from '../../components/ui/Badge'
import Button from '../../components/ui/Button'
import Card from '../../components/ui/Card'
import ConfirmButton from '../../components/ui/ConfirmButton'
import PageHeader from '../../components/ui/PageHeader'
import { Alert, EmptyState, QueriesState } from '../../components/ui/States'
import { useApplications } from '../../features/applications/hooks'
import { useAssociationForms, useDeleteForm } from '../../features/forms/hooks'
import { FORM_STATUS, byStatus, formStatus } from '../../features/forms/status'
import useSession from '../../features/session/useSession'
import { errorMessage } from '../../lib/errors'
import { formatDate } from '../../lib/format'

function FormRow({ form, applicationCount }) {
  const status = FORM_STATUS[formStatus(form)]
  const deleteForm = useDeleteForm()
  const [error, setError] = useState(null)

  async function handleDelete() {
    setError(null)
    try {
      await deleteForm.mutateAsync(form.id)
    } catch (err) {
      setError(errorMessage(err, { 409: 'Ce formulaire a déjà reçu des candidatures : il ne peut pas être supprimé.' }))
    }
  }

  return (
    <Card as="li" className="p-5">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-lg font-semibold text-ink">{form.title}</h2>
            <Badge tone={status.tone}>{status.label}</Badge>
          </div>
          <p className="tabular mt-1 text-sm text-muted">
            Du {formatDate(form.openDate)} au {formatDate(form.closeDate)} · {form.fields.length} question{form.fields.length > 1 ? 's' : ''} ·{' '}
            <span className="font-medium text-ink">
              {applicationCount} candidature{applicationCount > 1 ? 's' : ''}
            </span>
          </p>
        </div>
        <div className="flex shrink-0 gap-2">
          <Button to={`/asso/formulaires/${form.id}/modifier`} variant="secondary" size="sm">
            Modifier
          </Button>
          <ConfirmButton
            variant="danger"
            size="sm"
            title="Supprimer ce formulaire ?"
            description={`« ${form.title} » ne sera plus proposé aux étudiants.`}
            confirmLabel="Supprimer"
            loading={deleteForm.isPending}
            onConfirm={handleDelete}
          >
            Supprimer
          </ConfirmButton>
        </div>
      </div>
      {error && (
        <div className="mt-4">
          <Alert>{error}</Alert>
        </div>
      )}
    </Card>
  )
}

FormRow.propTypes = {
  form: PropTypes.object.isRequired,
  applicationCount: PropTypes.number.isRequired,
}

export default function FormsPage() {
  const { session } = useSession()
  const forms = useAssociationForms(session.associationId)
  const applications = useApplications(session.associationId)

  return (
    <div>
      <PageHeader
        eyebrow={session.associationName}
        title="Formulaires de candidature"
        description="Créez une campagne par période de recrutement. Les étudiants peuvent candidater entre les dates d'ouverture et de clôture."
        actions={<Button to="/asso/formulaires/nouveau">Nouveau formulaire</Button>}
      />

      <QueriesState queries={[forms, applications]}>
        {([formList, applicationList]) =>
          formList.length === 0 ? (
            <EmptyState
              title="Aucun formulaire pour l'instant"
              description="Créez votre premier formulaire pour ouvrir les candidatures."
              action={<Button to="/asso/formulaires/nouveau">Créer un formulaire</Button>}
            />
          ) : (
            <ul className="flex flex-col gap-3">
              {[...formList].sort(byStatus).map((form) => (
                <FormRow key={form.id} form={form} applicationCount={applicationList.filter((application) => application.formId === form.id).length} />
              ))}
            </ul>
          )
        }
      </QueriesState>
    </div>
  )
}
