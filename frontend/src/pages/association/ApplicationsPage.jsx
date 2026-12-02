import { Link, useSearchParams } from 'react-router-dom'
import Badge from '../../components/ui/Badge'
import Button from '../../components/ui/Button'
import Card from '../../components/ui/Card'
import { SelectField, TextField } from '../../components/ui/Fields'
import PageHeader from '../../components/ui/PageHeader'
import { EmptyState, QueriesState } from '../../components/ui/States'
import { useApplications } from '../../features/applications/hooks'
import { APPLICATION_STATUS, statusOf } from '../../features/applications/status'
import { useAssociationForms } from '../../features/forms/hooks'
import useSession from '../../features/session/useSession'
import { cx, formatDate, yearLabel } from '../../lib/format'

const STATUS_TABS = [['', 'Toutes'], ...Object.entries(APPLICATION_STATUS).map(([key, status]) => [key, status.label])]

export default function ApplicationsPage() {
  const { session } = useSession()
  const applications = useApplications(session.associationId)
  const forms = useAssociationForms(session.associationId)
  const [params, setParams] = useSearchParams()
  const status = params.get('statut') ?? ''
  const formId = params.get('formulaire') ?? ''
  const search = params.get('q') ?? ''

  function setFilter(key, value) {
    const next = new URLSearchParams(params)
    if (value) next.set(key, value)
    else next.delete(key)
    setParams(next, { replace: true })
  }

  return (
    <div>
      <PageHeader eyebrow={session.associationName} title="Candidatures" description="Étudiez les candidatures, invitez les candidats en entretien et suivez les décisions." />

      <QueriesState queries={[applications, forms]} loadingRows={4}>
        {([applicationList, formList]) => {
          if (applicationList.length === 0) {
            return (
              <EmptyState
                title="Aucune candidature reçue"
                description="Les candidatures apparaîtront ici dès qu'un étudiant aura répondu à l'un de vos formulaires."
                action={<Button to="/asso/formulaires">Voir mes formulaires</Button>}
              />
            )
          }

          const formTitle = (id) => formList.find((form) => form.id === id)?.title
          const query = search.trim().toLowerCase()
          const filtered = applicationList
            .filter((application) => !status || application.status === status)
            .filter((application) => !formId || application.formId === Number(formId))
            .filter((application) => !query || `${application.firstName} ${application.lastName} ${application.email}`.toLowerCase().includes(query))
            .sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)))
          const countOf = (key) => applicationList.filter((application) => !key || application.status === key).length

          return (
            <div className="flex flex-col gap-5">
              <div role="group" aria-label="Filtrer par statut" className="flex flex-wrap gap-2">
                {STATUS_TABS.map(([key, label]) => (
                  <button
                    key={key || 'all'}
                    type="button"
                    aria-pressed={status === key}
                    onClick={() => setFilter('statut', key)}
                    className={cx(
                      'rounded-full border px-3.5 py-1.5 text-sm font-medium transition-colors',
                      status === key ? 'border-brand-600 bg-brand-600 text-white' : 'border-line-strong bg-surface text-ink hover:border-ink',
                    )}
                  >
                    {label} <span className="tabular opacity-75">({countOf(key)})</span>
                  </button>
                ))}
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <TextField label="Rechercher un candidat" type="search" placeholder="Nom ou email" value={search} onChange={(event) => setFilter('q', event.target.value)} />
                <SelectField
                  label="Formulaire"
                  placeholder="Tous les formulaires"
                  options={formList.map((form) => ({ value: form.id, label: form.title }))}
                  value={formId}
                  onChange={(event) => setFilter('formulaire', event.target.value)}
                />
              </div>

              <p className="text-sm text-muted" aria-live="polite">
                {filtered.length} candidature{filtered.length > 1 ? 's' : ''}
              </p>

              {filtered.length === 0 ? (
                <EmptyState
                  title="Aucune candidature ne correspond"
                  action={
                    <Button variant="secondary" onClick={() => setParams({}, { replace: true })}>
                      Réinitialiser les filtres
                    </Button>
                  }
                />
              ) : (
                <Card as="ul" className="divide-y divide-line overflow-hidden">
                  {filtered.map((application) => {
                    const applicationStatus = statusOf(application)
                    return (
                      <li key={application.id}>
                        <Link
                          to={`/asso/candidatures/${application.id}`}
                          className="flex flex-col gap-2 px-5 py-4 transition-colors hover:bg-brand-50 focus-visible:bg-brand-50 sm:flex-row sm:items-center sm:justify-between"
                        >
                          <div className="min-w-0">
                            <p className="font-medium text-ink">
                              {application.firstName} {application.lastName}
                            </p>
                            <p className="tabular truncate text-sm text-muted">
                              {application.major} · {yearLabel(application.year)}
                              {formTitle(application.formId) ? ` · ${formTitle(application.formId)}` : ''} · {formatDate(application.createdAt)}
                            </p>
                          </div>
                          <Badge tone={applicationStatus.tone} className="self-start sm:self-center">
                            {applicationStatus.label}
                          </Badge>
                        </Link>
                      </li>
                    )
                  })}
                </Card>
              )}
            </div>
          )
        }}
      </QueriesState>
    </div>
  )
}
