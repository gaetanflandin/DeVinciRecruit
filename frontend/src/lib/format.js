// Formatage des dates et des noms pour l'affichage (en français).

const dateFormatter = new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })

/** "2026-11-15" ou une date ISO complète → "15 novembre 2026" */
export function formatDate(value) {
  if (!value) return ''
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? String(value) : dateFormatter.format(date)
}

const weekdayFormatter = new Intl.DateTimeFormat('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })
const shortMonthFormatter = new Intl.DateTimeFormat('fr-FR', { month: 'short' })

// "2026-11-15" est lu comme une date locale (et non UTC) pour éviter un décalage d'un jour
const localDate = (isoDay) => {
  const [year, month, day] = isoDay.slice(0, 10).split('-').map(Number)
  return new Date(year, month - 1, day)
}

/** "2026-11-15" → "dimanche 15 novembre" */
export const formatWeekday = (isoDay) => weekdayFormatter.format(localDate(isoDay))

/** "2026-11-15" → { day: "15", month: "nov." } pour les pastilles de date */
export const dateParts = (isoDay) => {
  const date = localDate(isoDay)
  return { day: String(date.getDate()), month: shortMonthFormatter.format(date) }
}

/** Date du jour au format AAAA-MM-JJ (heure locale) */
export function todayIso() {
  const now = new Date()
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`
}

export const fullName = (person) => `${person.firstName} ${person.lastName}`

/** Initiales pour les avatars : "Alice Martin" → "AM" */
export function initials(text) {
  return text
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0].toUpperCase())
    .join('')
}

/** "1re année", "2e année"… */
export const yearLabel = (year) => `${year}${Number(year) === 1 ? 're' : 'e'} année`

/** Assemble des classes CSS en ignorant les valeurs vides. */
export const cx = (...classes) => classes.filter(Boolean).join(' ')
