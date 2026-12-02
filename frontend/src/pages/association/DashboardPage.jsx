import { Link } from 'react-router-dom'
import Badge from '../../components/ui/Badge'
import Button from '../../components/ui/Button'
import Card from '../../components/ui/Card'
import Kpi from '../../components/ui/Kpi'
import PageHeader from '../../components/ui/PageHeader'
import { EmptyState, QueriesState } from '../../components/ui/States'
import { useApplications } from '../../features/applications/hooks'
import { statusOf } from '../../features/applications/status'
import { useAssociationForms } from '../../features/forms/hooks'
import { FORM_STATUS, byStatus, formStatus } from '../../features/forms/status'
import { useInterviews } from '../../features/interviews/hooks'
import useSession from '../../features/session/useSession'
import { formatDate, todayIso } from '../../lib/format'

export default function DashboardPage() {
  const { session } = useSession()
  const applications = useApplications(session.associationId)
  const forms = useAssociationForms(session.associationId)
  const interviews = useInterviews()

  return (
    <div>
      <PageHeader
        eyebrow={session.boardRole === 'president' ? 'Présidence' : 'Bureau'}
        title={`Bonjour ${session.memberName}`}
        description={`Le recrutement de ${session.associationName} en un coup d'œil.`}
        actions={
          <>
            <Button to="/asso/formulaires/nouveau" variant="secondary">
              Nouveau formulaire
            </Button>
            <Button to="/asso/profil" variant="ghost">
              Profil de l&apos;asso
            </Button>
          </>
        }
      />

      <QueriesState queries={[applications, forms, interviews]} loadingRows={3}>
        {([applicationList, formList, interviewList]) => {
          const count = (status) => applicationList.filter((application) => application.status === status).length
          const today = todayIso()
          const upcomingInterviews = interviewList.filter(
            (interview) => interview.associationId === session.associationId && interview.status === 'booked' && interview.date >= today,
          )
          const openForms = formList.filter((form) => formStatus(form) === 'open')
          const recent = [...applicationList].sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt))).slice(0, 5)

          return (
            <div className="flex flex-col gap-10">
              <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                <Kpi label="À traiter" value={count('pending')} hint="Candidatures en attente" highlight={count('pending') > 0} />
                <Kpi label="En entretien" value={count('interview')} hint={`${upcomingInterviews.length} entretien(s) à venir`} />
                <Kpi label="Acceptées" value={count('accepted')} />
                <Kpi label="Campagnes ouvertes" value={openForms.length} hint={`${formList.length} formulaire(s) au total`} />
              </dl>

              <div className="grid gap-8 lg:grid-cols-2">
                <section aria-labelledby="dernieres">
                  <div className="mb-4 flex items-baseline justify-between">
                    <h2 id="dernieres" className="text-2xl font-semibold text-ink">
                      Dernières candidatures
                    </h2>
                    <Link to="/asso/candidatures" className="text-sm font-medium text-brand-600 hover:text-brand-700">
                      Tout voir
                    </Link>
                  </div>
                  {recent.length === 0 ? (
                    <EmptyState title="Aucune candidature" description="Elles apparaîtront ici dès qu'un étudiant aura candidaté." />
                  ) : (
                    <Card as="ul" className="divide-y divide-line">
                      {recent.map((application) => {
                        const status = statusOf(application)
                        return (
                          <li key={application.id}>
                            <Link
                              to={`/asso/candidatures/${application.id}`}
                              className="flex items-center justify-between gap-3 px-5 py-3 transition-colors hover:bg-brand-50/50"
                            >
                              <div className="min-w-0">
                                <p className="truncate font-medium text-ink">
                                  {application.firstName} {application.lastName}
                                </p>
                                <p className="tabular text-xs text-muted">
                                  {application.major} · {formatDate(application.createdAt)}
                                </p>
                              </div>
                              <Badge tone={status.tone}>{status.label}</Badge>
                            </Link>
                          </li>
                        )
                      })}
                    </Card>
                  )}
                </section>

                <section aria-labelledby="campagnes">
                  <div className="mb-4 flex items-baseline justify-between">
                    <h2 id="campagnes" className="text-2xl font-semibold text-ink">
                      Campagnes
                    </h2>
                    <Link to="/asso/formulaires" className="text-sm font-medium text-brand-600 hover:text-brand-700">
                      Gérer
                    </Link>
                  </div>
                  {formList.length === 0 ? (
                    <EmptyState
                      title="Aucun formulaire"
                      description="Publiez un formulaire pour ouvrir vos candidatures."
                      action={<Button to="/asso/formulaires/nouveau">Créer un formulaire</Button>}
                    />
                  ) : (
                    <Card as="ul" className="divide-y divide-line">
                      {[...formList].sort(byStatus).map((form) => {
                        const status = FORM_STATUS[formStatus(form)]
                        return (
                          <li key={form.id} className="flex items-center justify-between gap-3 px-5 py-3">
                            <div className="min-w-0">
                              <p className="truncate font-medium text-ink">{form.title}</p>
                              <p className="tabular text-xs text-muted">Clôture le {formatDate(form.closeDate)}</p>
                            </div>
                            <Badge tone={status.tone}>{status.label}</Badge>
                          </li>
                        )
                      })}
                    </Card>
                  )}
                </section>
              </div>
            </div>
          )
        }}
      </QueriesState>
    </div>
  )
}
