import PropTypes from 'prop-types'
import { useState } from 'react'
import Badge from '../../components/ui/Badge'
import Button from '../../components/ui/Button'
import Card from '../../components/ui/Card'
import ConfirmButton from '../../components/ui/ConfirmButton'
import { SelectField, TextField } from '../../components/ui/Fields'
import PageHeader from '../../components/ui/PageHeader'
import { Alert, EmptyState, QueriesState } from '../../components/ui/States'
import { useCreateInterview, useDeleteInterview, useInterviews, useRooms, useUpdateInterview, useAvailableRooms } from '../../features/interviews/hooks'
import { bySchedule, interviewStatusOf } from '../../features/interviews/status'
import useSession from '../../features/session/useSession'
import { useStudents } from '../../features/students/hooks'
import { errorMessage } from '../../lib/errors'
import { formatWeekday, fullName, todayIso } from '../../lib/format'

const TIME = /^([01]\d|2[0-3]):[0-5]\d$/

// Mêmes règles que le backend (interview.controller.js), plus : pas de créneau dans le passé
function validateSlot({ date, startTime, endTime, roomId }) {
  const errors = {}
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) errors.date = 'Choisissez une date.'
  else if (date < todayIso()) errors.date = 'La date est déjà passée.'
  if (!TIME.test(startTime)) errors.startTime = 'Heure de début invalide.'
  if (!TIME.test(endTime)) errors.endTime = 'Heure de fin invalide.'
  else if (TIME.test(startTime) && startTime >= endTime) errors.endTime = 'La fin doit être après le début.'
  if (!roomId) errors.roomId = 'Choisissez une salle.'
  return errors
}

function NewSlotForm() {
  const { session } = useSession()
  const createInterview = useCreateInterview()
  const [values, setValues] = useState({ date: '', startTime: '', endTime: '', roomId: '' })
  const [errors, setErrors] = useState({})
  const [message, setMessage] = useState(null)

  const timesValid = /^\d{4}-\d{2}-\d{2}$/.test(values.date) && TIME.test(values.startTime) && TIME.test(values.endTime) && values.startTime < values.endTime
  const availableRooms = useAvailableRooms(values, timesValid)

  const setValue = (name) => (event) => {
    const value = event.target.value
    // Changer l'horaire invalide la salle choisie (elle peut ne plus être libre)
    setValues((previous) => ({ ...previous, [name]: value, ...(name !== 'roomId' ? { roomId: '' } : {}) }))
  }

  async function handleSubmit(event) {
    event.preventDefault()
    const nextErrors = validateSlot(values)
    setErrors(nextErrors)
    setMessage(null)
    if (Object.keys(nextErrors).length > 0) return

    try {
      await createInterview.mutateAsync({ ...values, associationId: session.associationId, roomId: Number(values.roomId) })
      setMessage({ tone: 'success', text: `Créneau du ${formatWeekday(values.date)} à ${values.startTime} publié.` })
      // On garde la date et on enchaîne sur le créneau suivant
      setValues((previous) => ({ date: previous.date, startTime: previous.endTime, endTime: '', roomId: '' }))
    } catch (error) {
      setMessage({ tone: 'error', text: errorMessage(error, { 409: 'Cette salle vient d’être occupée sur ce créneau. Choisissez-en une autre.' }) })
    }
  }

  let roomHint = 'Renseignez la date et les horaires pour voir les salles libres.'
  if (timesValid && availableRooms.isPending) roomHint = 'Recherche des salles libres…'
  if (timesValid && availableRooms.isSuccess) roomHint = availableRooms.data.length === 0 ? 'Aucune salle libre sur ce créneau.' : `${availableRooms.data.length} salle(s) libre(s).`

  return (
    <Card as="form" onSubmit={handleSubmit} noValidate className="flex flex-col gap-5 p-6 lg:sticky lg:top-24">
      <h2 className="text-xl font-semibold text-ink">Publier un créneau</h2>
      {message && <Alert tone={message.tone}>{message.text}</Alert>}
      <TextField label="Date" type="date" required min={todayIso()} value={values.date} onChange={setValue('date')} error={errors.date} />
      <div className="grid grid-cols-2 gap-3">
        <TextField label="Début" type="time" required value={values.startTime} onChange={setValue('startTime')} error={errors.startTime} />
        <TextField label="Fin" type="time" required value={values.endTime} onChange={setValue('endTime')} error={errors.endTime} />
      </div>
      <SelectField
        label="Salle"
        required
        placeholder={availableRooms.data?.length ? 'Choisir une salle…' : '—'}
        disabled={!availableRooms.data?.length}
        options={(availableRooms.data ?? []).map((room) => ({ value: room.id, label: `${room.name} · ${room.capacity} places` }))}
        hint={roomHint}
        value={values.roomId}
        onChange={setValue('roomId')}
        error={errors.roomId ?? (availableRooms.isError ? errorMessage(availableRooms.error) : undefined)}
      />
      <Button type="submit" loading={createInterview.isPending}>
        Publier le créneau
      </Button>
    </Card>
  )
}

function SlotRow({ slot, roomName, candidateName, past }) {
  const updateInterview = useUpdateInterview()
  const deleteInterview = useDeleteInterview()
  const [error, setError] = useState(null)
  const status = interviewStatusOf(slot)

  const run = async (action) => {
    setError(null)
    try {
      await action()
    } catch (err) {
      setError(errorMessage(err, { 409: 'La salle est déjà occupée sur ce créneau.' }))
    }
  }

  return (
    <li className="px-5 py-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-4">
          <p className="tabular w-28 shrink-0 font-semibold text-ink">
            {slot.startTime} – {slot.endTime}
          </p>
          <div className="min-w-0">
            <p className="text-sm text-ink">Salle {roomName}</p>
            <p className="truncate text-sm text-muted">{slot.status === 'booked' ? candidateName : status.label}</p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone={past ? 'neutral' : status.tone}>{past ? 'Passé' : status.label}</Badge>
          {!past && slot.status === 'booked' && (
            <ConfirmButton
              variant="secondary"
              size="sm"
              title="Libérer ce créneau ?"
              description={`${candidateName} perdra sa réservation et devra choisir un autre créneau.`}
              confirmLabel="Libérer"
              loading={updateInterview.isPending}
              onConfirm={() => run(() => updateInterview.mutateAsync({ id: slot.id, changes: { studentId: null, status: 'available' } }))}
            >
              Libérer
            </ConfirmButton>
          )}
          {!past && slot.status !== 'cancelled' && (
            <ConfirmButton
              variant="secondary"
              size="sm"
              title="Annuler ce créneau ?"
              description="Il ne sera plus proposé aux candidats et la salle sera libérée."
              confirmLabel="Annuler le créneau"
              loading={updateInterview.isPending}
              onConfirm={() => run(() => updateInterview.mutateAsync({ id: slot.id, changes: { status: 'cancelled' } }))}
            >
              Annuler
            </ConfirmButton>
          )}
          {slot.status !== 'booked' && (
            <ConfirmButton
              variant="danger"
              size="sm"
              title="Supprimer ce créneau ?"
              description="Il sera définitivement supprimé."
              confirmLabel="Supprimer"
              loading={deleteInterview.isPending}
              onConfirm={() => run(() => deleteInterview.mutateAsync(slot.id))}
            >
              Supprimer
            </ConfirmButton>
          )}
        </div>
      </div>
      {error && (
        <div className="mt-3">
          <Alert>{error}</Alert>
        </div>
      )}
    </li>
  )
}

SlotRow.propTypes = {
  slot: PropTypes.object.isRequired,
  roomName: PropTypes.string.isRequired,
  candidateName: PropTypes.string,
  past: PropTypes.bool,
}

export default function InterviewsPage() {
  const { session } = useSession()
  const interviews = useInterviews()
  const rooms = useRooms()
  const students = useStudents()
  const [showPast, setShowPast] = useState(false)

  return (
    <div>
      <PageHeader
        eyebrow={session.associationName}
        title="Créneaux d'entretien"
        description="Publiez vos disponibilités : les candidats invités en entretien choisissent eux-mêmes leur créneau."
      />

      <div className="grid gap-8 lg:grid-cols-[1fr_22rem] lg:items-start">
        <section aria-label="Créneaux publiés">
          <QueriesState queries={[interviews, rooms, students]} loadingRows={4}>
            {([interviewList, roomList, studentList]) => {
              const today = todayIso()
              const mine = interviewList.filter((slot) => slot.associationId === session.associationId).sort(bySchedule)
              const visible = showPast ? mine : mine.filter((slot) => slot.date >= today)
              const pastCount = mine.length - mine.filter((slot) => slot.date >= today).length
              const roomName = (id) => roomList.find((room) => room.id === id)?.name ?? String(id)
              const candidateName = (id) => {
                const student = studentList.find((item) => item.id === id)
                return student ? fullName(student) : 'Candidat'
              }

              const days = {}
              for (const slot of visible) (days[slot.date] ??= []).push(slot)

              return (
                <div className="flex flex-col gap-6">
                  {pastCount > 0 && (
                    <Button variant="ghost" size="sm" className="self-start" onClick={() => setShowPast((value) => !value)} aria-pressed={showPast}>
                      {showPast ? 'Masquer' : 'Afficher'} les créneaux passés ({pastCount})
                    </Button>
                  )}
                  {visible.length === 0 ? (
                    <EmptyState title="Aucun créneau à venir" description="Publiez vos premiers créneaux avec le formulaire. Les candidats invités pourront les réserver." />
                  ) : (
                    Object.entries(days).map(([date, slots]) => (
                      <div key={date}>
                        <h2 className="mb-2 text-lg font-semibold capitalize text-ink">{formatWeekday(date)}</h2>
                        <Card as="ul" className="divide-y divide-line">
                          {slots.map((slot) => (
                            <SlotRow key={slot.id} slot={slot} roomName={roomName(slot.roomId)} candidateName={candidateName(slot.studentId)} past={date < today} />
                          ))}
                        </Card>
                      </div>
                    ))
                  )}
                </div>
              )
            }}
          </QueriesState>
        </section>

        <NewSlotForm />
      </div>
    </div>
  )
}
