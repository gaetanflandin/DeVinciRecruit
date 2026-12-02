import PropTypes from 'prop-types'
import { useState } from 'react'
import Badge from '../components/ui/Badge'
import Button from '../components/ui/Button'
import Card from '../components/ui/Card'
import ConfirmButton from '../components/ui/ConfirmButton'
import PageHeader from '../components/ui/PageHeader'
import { Alert, EmptyState, QueriesState } from '../components/ui/States'
import { useMyApplications } from '../features/applications/hooks'
import { useAssociations } from '../features/associations/hooks'
import DateBadge from '../features/interviews/DateBadge'
import SlotPicker from '../features/interviews/SlotPicker'
import { useBookInterview, useCancelBooking, useChangeBooking, useInterviews, useRooms } from '../features/interviews/hooks'
import useSession from '../features/session/useSession'
import { useStudent } from '../features/students/hooks'
import { errorMessage } from '../lib/errors'
import { formatWeekday, todayIso } from '../lib/format'

const BOOKING_MESSAGES = {
  404: 'Ce créneau ou votre profil est introuvable.',
  409: "Ce créneau vient d'être réservé par quelqu'un d'autre. Choisissez-en un autre.",
}

// Un entretien réservé, avec les actions « Changer » et « Annuler »
function BookedInterview({ interview, associationName, roomName, freeSlots, studentId, past }) {
  const [changing, setChanging] = useState(false)
  const [error, setError] = useState(null)
  const cancelBooking = useCancelBooking()
  const changeBooking = useChangeBooking()

  async function handleCancel() {
    setError(null)
    try {
      await cancelBooking.mutateAsync(interview.id)
    } catch (err) {
      setError(errorMessage(err))
    }
  }

  async function handleChange(toId) {
    setError(null)
    try {
      await changeBooking.mutateAsync({ fromId: interview.id, toId, studentId })
      setChanging(false)
    } catch (err) {
      setError(errorMessage(err, BOOKING_MESSAGES))
    }
  }

  return (
    <Card as="li" className="p-5">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
        <DateBadge date={interview.date} muted={past} />
        <div className="flex-1">
          <p className="font-display text-lg font-semibold text-ink">{associationName(interview.associationId)}</p>
          <p className="tabular text-sm text-muted">
            <span className="capitalize">{formatWeekday(interview.date)}</span> · {interview.startTime} – {interview.endTime} · Salle {roomName(interview.roomId)}
          </p>
        </div>
        {past ? (
          <Badge>Passé</Badge>
        ) : (
          <div className="flex gap-2">
            {freeSlots.length > 0 && (
              <Button variant="secondary" size="sm" onClick={() => setChanging((value) => !value)} aria-expanded={changing}>
                Changer
              </Button>
            )}
            <ConfirmButton
              variant="danger"
              size="sm"
              title="Annuler cet entretien ?"
              description="Le créneau sera libéré et proposé à d'autres candidats."
              confirmLabel="Annuler l'entretien"
              loading={cancelBooking.isPending}
              onConfirm={handleCancel}
            >
              Annuler
            </ConfirmButton>
          </div>
        )}
      </div>

      {error && (
        <div className="mt-4">
          <Alert>{error}</Alert>
        </div>
      )}

      {changing && (
        <div className="mt-5 border-t border-line pt-5">
          <p className="mb-3 text-sm font-medium text-ink">Choisissez un nouveau créneau</p>
          <SlotPicker slots={freeSlots} roomName={roomName} confirmLabel="Confirmer le changement" loading={changeBooking.isPending} onConfirm={handleChange} onCancel={() => setChanging(false)} />
        </div>
      )}
    </Card>
  )
}

BookedInterview.propTypes = {
  interview: PropTypes.object.isRequired,
  associationName: PropTypes.func.isRequired,
  roomName: PropTypes.func.isRequired,
  freeSlots: PropTypes.array.isRequired,
  studentId: PropTypes.number.isRequired,
  past: PropTypes.bool,
}

// Une association qui a invité l'étudiant en entretien, avec ses créneaux libres
function SlotsToBook({ associationName, slots, roomName, studentId }) {
  const bookInterview = useBookInterview()
  const [error, setError] = useState(null)

  async function handleBook(interviewId) {
    setError(null)
    try {
      await bookInterview.mutateAsync({ interviewId, studentId })
    } catch (err) {
      setError(errorMessage(err, BOOKING_MESSAGES))
    }
  }

  return (
    <Card as="li" className="p-5 sm:p-6">
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <h3 className="font-display text-lg font-semibold text-ink">{associationName}</h3>
        <Badge tone="info">Invitation à un entretien</Badge>
      </div>
      {error && (
        <div className="mb-4">
          <Alert>{error}</Alert>
        </div>
      )}
      {slots.length === 0 ? (
        <p className="text-sm text-muted">L&apos;association n&apos;a pas encore publié de créneau libre. Revenez un peu plus tard.</p>
      ) : (
        <SlotPicker slots={slots} roomName={roomName} confirmLabel="Réserver ce créneau" loading={bookInterview.isPending} onConfirm={handleBook} />
      )}
    </Card>
  )
}

SlotsToBook.propTypes = {
  associationName: PropTypes.string.isRequired,
  slots: PropTypes.array.isRequired,
  roomName: PropTypes.func.isRequired,
  studentId: PropTypes.number.isRequired,
}

export default function MyInterviewsPage() {
  const { session } = useSession()
  const student = useStudent(session.studentId)
  const applications = useMyApplications(student.data?.email)
  const interviews = useInterviews()
  const rooms = useRooms()
  const associations = useAssociations()

  return (
    <div>
      <PageHeader
        eyebrow="Espace étudiant"
        title="Mes entretiens"
        description="Réservez un créneau quand une association vous invite, puis retrouvez ici la date, l'heure et la salle."
      />

      <QueriesState queries={[student, applications, interviews, rooms, associations]} loadingRows={3}>
        {([, myApplications, allInterviews, roomList, associationList]) => {
          const today = todayIso()
          const roomName = (id) => roomList.find((room) => room.id === id)?.name ?? `n°${id}`
          const associationName = (id) => associationList.find((association) => association.id === id)?.name ?? 'Association'
          const freeSlotsOf = (associationId) =>
            allInterviews.filter((slot) => slot.status === 'available' && slot.associationId === associationId && slot.date >= today)

          const mine = allInterviews
            .filter((interview) => interview.studentId === session.studentId && interview.status === 'booked')
            .sort((a, b) => a.date.localeCompare(b.date) || a.startTime.localeCompare(b.startTime))
          const upcoming = mine.filter((interview) => interview.date >= today)
          const past = mine.filter((interview) => interview.date < today)

          // Invitations (candidature au statut « entretien ») sans créneau réservé
          const bookedAssociations = new Set(mine.map((interview) => interview.associationId))
          const invitations = myApplications.filter((application) => application.status === 'interview' && !bookedAssociations.has(application.associationId))

          if (mine.length === 0 && invitations.length === 0) {
            return (
              <EmptyState
                title="Aucun entretien pour le moment"
                description="Quand une association retiendra votre candidature, vous pourrez réserver un créneau ici."
                action={<Button to="/etudiant/candidatures">Voir mes candidatures</Button>}
              />
            )
          }

          return (
            <div className="flex flex-col gap-10">
              {invitations.length > 0 && (
                <section aria-labelledby="a-reserver">
                  <h2 id="a-reserver" className="mb-4 text-2xl font-semibold text-ink">
                    À réserver
                  </h2>
                  <ul className="flex flex-col gap-4">
                    {invitations.map((application) => (
                      <SlotsToBook
                        key={application.id}
                        associationName={application.associationName}
                        slots={freeSlotsOf(application.associationId)}
                        roomName={roomName}
                        studentId={session.studentId}
                      />
                    ))}
                  </ul>
                </section>
              )}

              <section aria-labelledby="a-venir">
                <h2 id="a-venir" className="mb-4 text-2xl font-semibold text-ink">
                  À venir
                </h2>
                {upcoming.length === 0 ? (
                  <p className="text-sm text-muted">Aucun entretien réservé pour l&apos;instant.</p>
                ) : (
                  <ul className="flex flex-col gap-3">
                    {upcoming.map((interview) => (
                      <BookedInterview
                        key={interview.id}
                        interview={interview}
                        associationName={associationName}
                        roomName={roomName}
                        freeSlots={freeSlotsOf(interview.associationId)}
                        studentId={session.studentId}
                      />
                    ))}
                  </ul>
                )}
              </section>

              {past.length > 0 && (
                <section aria-labelledby="passes">
                  <h2 id="passes" className="mb-4 text-2xl font-semibold text-ink">
                    Passés
                  </h2>
                  <ul className="flex flex-col gap-3">
                    {past.map((interview) => (
                      <BookedInterview
                        key={interview.id}
                        interview={interview}
                        associationName={associationName}
                        roomName={roomName}
                        freeSlots={[]}
                        studentId={session.studentId}
                        past
                      />
                    ))}
                  </ul>
                </section>
              )}
            </div>
          )
        }}
      </QueriesState>
    </div>
  )
}
