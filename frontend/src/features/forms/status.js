// Statut d'un formulaire selon ses dates d'ouverture et de clôture.
// Le backend ne vérifie pas ces dates : l'interface s'en charge.
import { todayIso } from '../../lib/format'

/**
 * @param {{ openDate: string, closeDate: string }} form dates ISO (AAAA-MM-JJ…)
 * @returns {'open'|'upcoming'|'closed'}
 */
export function formStatus(form, now = todayIso()) {
  if (now < form.openDate.slice(0, 10)) return 'upcoming'
  if (now > form.closeDate.slice(0, 10)) return 'closed'
  return 'open'
}

export const FORM_STATUS = {
  open: { label: 'Candidatures ouvertes', tone: 'success' },
  upcoming: { label: 'Bientôt ouvert', tone: 'pending' },
  closed: { label: 'Clôturé', tone: 'neutral' },
}

// Ordre d'affichage : ouverts d'abord, puis à venir, puis clôturés
const ORDER = { open: 0, upcoming: 1, closed: 2 }
export const byStatus = (a, b) => ORDER[formStatus(a)] - ORDER[formStatus(b)] || a.closeDate.localeCompare(b.closeDate)
