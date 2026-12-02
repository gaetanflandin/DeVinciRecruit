import PropTypes from 'prop-types'
import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import Badge from '../../components/ui/Badge'
import Button from '../../components/ui/Button'
import Card from '../../components/ui/Card'
import ConfirmButton from '../../components/ui/ConfirmButton'
import { Alert, EmptyState, QueriesState, QueryState } from '../../components/ui/States'
import { useApplication, useDecideApplication, useUpdateApplication } from '../../features/applications/hooks'
import { isFinal, statusOf } from '../../features/applications/status'
import { useApplicationForm } from '../../features/forms/hooks'
import { useInterviews, useRooms } from '../../features/interviews/hooks'
import useSession from '../../features/session/useSession'
import { useStudents } from '../../features/students/hooks'
import { errorMessage } from '../../lib/errors'
import { formatDate, formatWeekday, yearLabel } from '../../lib/format'
import useDocumentTitle from '../../lib/useDocumentTitle'

const displayValue = (value) => (value === true ? 'Oui' : value === false ? 'Non' : value === '' || value == null ? '—' : String(value))

// Actions du bureau : inviter en entretien / remettre en attente (PUT status)
function BoardActions({ application }) {
  const updateApplication = useUpdateApplication(application.id)
  const [error, setError] = useState(null)

  async function setStatus(status) {
    setError(null)
    try {
      await updateApplication.mutateAsync({ status })
    } catch (err) {
      setError(errorMessage(err))
    }
  }

  if (isFinal(application)) return null

  return (
    <div className="flex flex-col gap-3">
      {error && <Alert>{error}</Alert>}
      {application.status === 'pending' ? (
        <Button loading={updateApplication.isPending} onClick={() => setStatus('interview')}>
          Inviter en entretien
        </Button>
      ) : (
        <Button variant="secondary" loading={updateApplication.isPending} onClick={() => setStatus('pending')}>
          Remettre en attente
        </Button>
      )}
      <p className="text-xs text-muted">
        {application.status === 'pending'
          ? 'Le candidat pourra réserver un de vos créneaux libres.'
          : 'Le candidat peut réserver un créneau dans « Entretiens ».'}
      </p>
    </div>
  )
}

BoardActions.propTypes = { application: PropTypes.object.isRequired }

// Décision finale : réservée au président (PATCH /decision, vérifié par le backend)
function PresidentDecision({ application }) {
  const { session } = useSession()
  const decide = useDecideApplication(application.id)
  const [error, setError] = useState(null)
  const name = `${application.firstName} ${application.lastName}`

  async function handleDecision(decision) {
    setError(null)
    try {
      await decide.mutateAsync({ decision })
    } catch (err) {
      setError(errorMessage(err, { 403: 'Seul·e le/la président·e peut prendre la décision finale.' }))
    }
  }

  if (session.boardRole !== 'president') {
    return <p className="text-sm text-muted">La décision finale est prise par le/la président·e de l&apos;association.</p>
  }

  return (
    <div className="flex flex-col gap-3">
      {error && <Alert>{error}</Alert>}
      {isFinal(application) ? (
        <ConfirmButton
          variant="secondary"
          title="Annuler la décision ?"
          description={`La candidature de ${name} repassera « En attente ».`}
          confirmLabel="Remettre en attente"
          loading={decide.isPending}
          onConfirm={() => handleDecision('pending')}
        >
          Annuler la décision
        </ConfirmButton>
      ) : (
        <div className="grid grid-cols-2 gap-2">
          <ConfirmButton
            title={`Accepter ${name} ?`}
            description="Le candidat verra sa candidature passer à « Acceptée »."
            confirmLabel="Accepter"
            loading={decide.isPending}
            onConfirm={() => handleDecision('accepted')}
          >
            Accepter
          </ConfirmButton>
          <ConfirmButton
            variant="danger"
            title={`Refuser ${name} ?`}
            description="Le candidat verra sa candidature passer à « Refusée »."
            confirmLabel="Refuser"
            loading={decide.isPending}
            onConfirm={() => handleDecision('rejected')}
          >
            Refuser
          </ConfirmButton>
        </div>
      )}
    </div>
  )
}

PresidentDecision.propTypes = { application: PropTypes.object.isRequired }

// Entretien réservé par ce candidat (retrouvé via l'étudiant qui a le même email)
function CandidateInterview({ application }) {
  const students = useStudents()
  const interviews = useInterviews()
  const rooms = useRooms()

  return (
    <QueriesState queries={[students, interviews, rooms]} loadingRows={1}>
      {([studentList, interviewList, roomList]) => {
        const student = studentList.find((item) => item.email === application.email)
        const interview = student && interviewList.find((item) => item.studentId === student.id && item.associationId === application.associationId && item.status === 'booked')
        if (!interview) return <p className="text-sm text-muted">Aucun créneau réservé pour le moment.</p>
        const room = roomList.find((item) => item.id === interview.roomId)?.name ?? interview.roomId
        return (
          <p className="tabular text-sm text-ink">
            <span className="capitalize">{formatWeekday(interview.date)}</span>, {interview.startTime} – {interview.endTime}
            <br />
            Salle {room}
          </p>
        )
      }}
    </QueriesState>
  )
}

CandidateInterview.propTypes = { application: PropTypes.object.isRequired }

function Answers({ application }) {
  const form = useApplicationForm(application.formId)
  const answers = application.answers ?? []
  if (answers.length === 0) return null

  const content = (fields) => (
    <dl className="flex flex-col gap-4">
      {answers.map((answer) => (
        <div key={answer.name}>
          <dt className="text-sm text-muted">{fields.find((field) => field.name === answer.name)?.label || answer.name}</dt>
          <dd className="whitespace-pre-line text-ink">{displayValue(answer.value)}</dd>
        </div>
      ))}
    </dl>
  )

  return (
    <Card as="section" aria-labelledby="reponses" className="p-6">
      <h2 id="reponses" className="mb-4 text-xl font-semibold text-ink">
        Réponses au formulaire
      </h2>
      {/* Si le formulaire a été supprimé, on affiche les noms techniques des questions */}
      {form.isError ? content([]) : <QueryState query={form}>{(formData) => content(formData.fields)}</QueryState>}
    </Card>
  )
}

Answers.propTypes = { application: PropTypes.object.isRequired }

export default function ApplicationDetailPage() {
  const { id } = useParams()
  const { session } = useSession()
  const application = useApplication(id)
  const candidate = application.data
  useDocumentTitle(
    candidate && candidate.associationId === session.associationId ? `Candidature de ${candidate.firstName} ${candidate.lastName}` : 'Candidature',
  )

  const notFound = (
    <EmptyState
      title="Candidature introuvable"
      description="Cette candidature n'existe pas ou n'a pas été envoyée à votre association."
      action={<Button to="/asso/candidatures">Toutes les candidatures</Button>}
      className="mx-auto max-w-xl"
    />
  )
  if (application.error?.status === 404) return notFound

  return (
    <QueryState query={application} loadingRows={4}>
      {(data) => {
        if (data.associationId !== session.associationId) return notFound
        const status = statusOf(data)

        return (
          <div className="flex flex-col gap-8">
            <Link to="/asso/candidatures" className="self-start text-sm font-medium text-muted hover:text-brand-700">
              <span aria-hidden="true">←</span> Toutes les candidatures
            </Link>

            <header className="flex flex-col gap-3 border-b border-line pb-6 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brand-600">Candidature n°{data.id}</p>
                <h1 className="mt-2 text-4xl font-semibold text-ink">
                  {data.firstName} {data.lastName}
                </h1>
                <p className="tabular mt-1 text-muted">
                  {data.major} · {yearLabel(data.year)} · Reçue le {formatDate(data.createdAt)}
                </p>
              </div>
              <Badge tone={status.tone} className="self-start px-3 py-1 text-sm sm:self-end">
                {status.label}
              </Badge>
            </header>

            <div className="grid gap-8 lg:grid-cols-[1fr_20rem] lg:items-start">
              <div className="flex flex-col gap-6">
                <Card as="section" aria-labelledby="candidature" className="p-6">
                  <h2 id="candidature" className="mb-4 text-xl font-semibold text-ink">
                    Candidature
                  </h2>
                  <dl className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <dt className="text-sm text-muted">Email</dt>
                      <dd>
                        <a href={`mailto:${data.email}`} className="break-all text-brand-600 hover:text-brand-700">
                          {data.email}
                        </a>
                      </dd>
                    </div>
                    <div>
                      <dt className="text-sm text-muted">Poste souhaité</dt>
                      <dd className="text-ink">{displayValue(data.position)}</dd>
                    </div>
                    <div className="sm:col-span-2">
                      <dt className="text-sm text-muted">Disponibilités</dt>
                      <dd className="text-ink">{displayValue(data.availability)}</dd>
                    </div>
                    <div className="sm:col-span-2">
                      <dt className="text-sm text-muted">Motivation</dt>
                      <dd className="whitespace-pre-line text-ink">{data.motivation}</dd>
                    </div>
                  </dl>
                </Card>
                <Answers application={data} />
              </div>

              <aside className="flex flex-col gap-4 lg:sticky lg:top-24">
                <Card className="flex flex-col gap-3 p-5">
                  <h2 className="text-sm font-semibold uppercase tracking-wide text-muted">Entretien</h2>
                  <BoardActions application={data} />
                  <div className="border-t border-line pt-3">
                    <CandidateInterview application={data} />
                  </div>
                </Card>
                <Card className="flex flex-col gap-3 p-5">
                  <h2 className="text-sm font-semibold uppercase tracking-wide text-muted">Décision finale</h2>
                  {isFinal(data) && data.decidedBy && (
                    <p className="text-sm text-ink">
                      {status.label} par <span className="font-medium">{data.decidedBy}</span>
                      {data.decidedAt ? ` le ${formatDate(data.decidedAt)}` : ''}
                    </p>
                  )}
                  <PresidentDecision application={data} />
                </Card>
              </aside>
            </div>
          </div>
        )
      }}
    </QueryState>
  )
}
