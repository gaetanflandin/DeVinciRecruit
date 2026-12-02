import PropTypes from 'prop-types'
import { useId, useState } from 'react'
import Button from '../../components/ui/Button'
import { cx, formatWeekday } from '../../lib/format'
import { bySchedule } from './status'

/**
 * Choix d'un créneau d'entretien : boutons radio groupés par jour,
 * puis un bouton pour confirmer le créneau choisi.
 */
export default function SlotPicker({ slots, roomName, confirmLabel, loading, onConfirm, onCancel }) {
  const [selectedId, setSelectedId] = useState(null)
  const groupName = useId()

  // Regroupe les créneaux par date
  const days = {}
  for (const slot of [...slots].sort(bySchedule)) (days[slot.date] ??= []).push(slot)

  return (
    <div className="flex flex-col gap-5">
      {Object.entries(days).map(([date, daySlots]) => (
        <fieldset key={date}>
          <legend className="mb-2 text-sm font-semibold capitalize text-ink">{formatWeekday(date)}</legend>
          <div className="flex flex-wrap gap-2">
            {daySlots.map((slot) => {
              const checked = selectedId === slot.id
              return (
                <label
                  key={slot.id}
                  className={cx(
                    'tabular flex cursor-pointer flex-col rounded-lg border px-3 py-2 text-sm transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-brand-600',
                    checked ? 'border-brand-600 bg-brand-600 text-white' : 'border-line-strong bg-surface text-ink hover:border-ink',
                  )}
                >
                  <input type="radio" name={groupName} value={slot.id} checked={checked} onChange={() => setSelectedId(slot.id)} className="sr-only" />
                  <span className="font-semibold">
                    {slot.startTime} – {slot.endTime}
                  </span>
                  <span className={checked ? 'text-white/85' : 'text-muted'}>Salle {roomName(slot.roomId)}</span>
                </label>
              )
            })}
          </div>
        </fieldset>
      ))}

      <div className="flex flex-wrap gap-2">
        <Button disabled={!selectedId} loading={loading} onClick={() => onConfirm(selectedId)}>
          {confirmLabel}
        </Button>
        {onCancel && (
          <Button variant="ghost" onClick={onCancel}>
            Annuler
          </Button>
        )}
      </div>
    </div>
  )
}

SlotPicker.propTypes = {
  slots: PropTypes.arrayOf(
    PropTypes.shape({
      id: PropTypes.number.isRequired,
      date: PropTypes.string.isRequired,
      startTime: PropTypes.string.isRequired,
      endTime: PropTypes.string.isRequired,
      roomId: PropTypes.number.isRequired,
    }),
  ).isRequired,
  roomName: PropTypes.func.isRequired,
  confirmLabel: PropTypes.string.isRequired,
  loading: PropTypes.bool,
  onConfirm: PropTypes.func.isRequired,
  onCancel: PropTypes.func,
}
