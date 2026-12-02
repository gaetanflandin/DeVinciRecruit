import { Link } from 'react-router-dom'
import Badge from '../components/ui/Badge'
import Button from '../components/ui/Button'
import Card from '../components/ui/Card'
import Kpi from '../components/ui/Kpi'
import PageHeader from '../components/ui/PageHeader'
import { Alert, EmptyState, QueriesState } from '../components/ui/States'
import { useMyApplications } from '../features/applications/hooks'
import { statusOf } from '../features/applications/status'
import { useAssociations } from '../features/associations/hooks'
import { useForms } from '../features/forms/hooks'
import DateBadge from '../features/interviews/DateBadge'
import { useInterviews, useRooms } from '../features/interviews/hooks'
import useSession from '../features/session/useSession'
import { summarizeStudent } from '../features/students/dashboard'
import { useStudent } from '../features/students/hooks'
import { formatDate, formatWeekday, todayIso } from '../lib/format'

/**
 * Tableau de bord étudiant (SRS 6.1) : entretiens à venir, candidatures,
 * et campagnes ouvertes auxquelles l'étudiant n'a pas encore répondu.
 */
export default function StudentDashboardPage() {
  const { session } = useSession()
  const student = useStudent(session.studentId)
  const applications = useMyApplications(student.data?.email)
  const interviews = useInterviews()
  const forms = useForms()
  const rooms = useRooms()
  const associations = useAssociations()

  return (
    <div>
      <PageHeader
        eyebrow="Espace étudiant"
        title={student.data ? `Bonjour ${student.data.firstName}` : 'Tableau de bord'}
        documentTitle="Tableau de bord"
        description="Vos entretiens, vos candidatures et les campagnes encore ouvertes."
        actions={<Button to="/associations">Trouver une association</Button>}
      />

      <QueriesState queries={[student, applications, interviews, forms, rooms, associations]} loadingRows={4}>
        {([, myApplications, allInterviews, allForms, roomList, associationList]) => {
          const summary = summarizeStudent({
            studentId: session.studentId,
            applications: myApplications,
            interviews: allInterviews,
            forms: allForms,
            today: todayIso(),
          })
          const roomName = (id) => roomList.find((room) => room.id === id)?.name ?? `n°${id}`
          const association = (id) => associationList.find((item) => item.id === id)

          return (
            <div className="flex flex-col gap-10">
              <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                <Kpi label="Candidatures" value={summary.counts.total} />
                <Kpi label="En attente" value={summary.counts.pending} />
                <Kpi label="Entretiens à venir" value={summary.upcomingInterviews.length} highlight={summary.invitations.length > 0} hint={summary.invitations.length > 0 ? `${summary.invitations.length} créneau(x) à réserver` : undefined} />
                <Kpi label="Acceptées" value={summary.counts.accepted} />
              </dl>

              {summary.invitations.length > 0 && (
                <Alert tone="info">
                  Invitation à un entretien : {summary.invitations.map((application) => application.associationName).join(', ')}.{' '}
                  <Link to="/etudiant/entretiens" className="font-medium underline underline-offset-2">
                    Réserver un créneau
                  </Link>
                </Alert>
              )}

              <div className="grid gap-8 lg:grid-cols-2">
                <section aria-labelledby="prochains-entretiens">
                  <div className="mb-4 flex items-baseline justify-between">
                    <h2 id="prochains-entretiens" className="text-2xl font-semibold text-ink">
                      Prochains entretiens
                    </h2>
                    <Link to="/etudiant/entretiens" className="text-sm font-medium text-brand-600 hover:text-brand-700">
                      Gérer
                    </Link>
                  </div>
                  {summary.upcomingInterviews.length === 0 ? (
                    <EmptyState title="Aucun entretien prévu" description="Quand une association vous invitera, vous pourrez réserver un créneau." />
                  ) : (
                    <ul className="flex flex-col gap-3">
                      {summary.upcomingInterviews.map((interview) => (
                        <Card as="li" key={interview.id} className="flex items-center gap-4 p-4">
                          <DateBadge date={interview.date} />
                          <div className="min-w-0">
                            <p className="truncate font-medium text-ink">{association(interview.associationId)?.name ?? 'Association'}</p>
                            <p className="tabular text-sm text-muted">
                              {formatWeekday(interview.date)} · {interview.startTime}–{interview.endTime}
                            </p>
                            <p className="text-sm text-muted">Salle {roomName(interview.roomId)}</p>
                          </div>
                        </Card>
                      ))}
                    </ul>
                  )}
                </section>

                <section aria-labelledby="mes-candidatures">
                  <div className="mb-4 flex items-baseline justify-between">
                    <h2 id="mes-candidatures" className="text-2xl font-semibold text-ink">
                      Mes candidatures
                    </h2>
                    <Link to="/etudiant/candidatures" className="text-sm font-medium text-brand-600 hover:text-brand-700">
                      Tout voir
                    </Link>
                  </div>
                  {summary.recentApplications.length === 0 ? (
                    <EmptyState title="Aucune candidature" description="Candidatez à une campagne ouverte pour la suivre ici." />
                  ) : (
                    <Card as="ul" className="divide-y divide-line">
                      {summary.recentApplications.map((application) => {
                        const status = statusOf(application)
                        return (
                          <li key={application.id} className="flex items-center justify-between gap-3 px-5 py-3">
                            <div className="min-w-0">
                              <p className="truncate font-medium text-ink">{application.associationName}</p>
                              <p className="tabular text-xs text-muted">Envoyée le {formatDate(application.createdAt)}</p>
                            </div>
                            <Badge tone={status.tone}>{status.label}</Badge>
                          </li>
                        )
                      })}
                    </Card>
                  )}
                </section>
              </div>

              <section aria-labelledby="campagnes-ouvertes">
                <h2 id="campagnes-ouvertes" className="mb-1 text-2xl font-semibold text-ink">
                  Campagnes ouvertes
                </h2>
                <p className="mb-4 text-sm text-muted">Les associations qui recrutent et auxquelles vous n&apos;avez pas encore candidaté.</p>
                {summary.openForms.length === 0 ? (
                  <EmptyState title="Rien de nouveau" description="Vous avez répondu à toutes les campagnes ouvertes, ou aucune n'est en cours." />
                ) : (
                  <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    {summary.openForms.slice(0, 6).map((form) => (
                      <Card as="li" key={form.id} className="flex flex-col justify-between gap-4 p-5">
                        <div>
                          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brand-600">{association(form.associationId)?.name ?? 'Association'}</p>
                          <p className="mt-1 font-display text-lg font-semibold text-ink">{form.title}</p>
                          <p className="tabular mt-1 text-sm text-muted">Jusqu&apos;au {formatDate(form.closeDate)}</p>
                        </div>
                        <Button to={`/candidater/${form.id}`} variant="secondary" size="sm" className="self-start">
                          Candidater
                        </Button>
                      </Card>
                    ))}
                  </ul>
                )}
              </section>
            </div>
          )
        }}
      </QueriesState>
    </div>
  )
}
