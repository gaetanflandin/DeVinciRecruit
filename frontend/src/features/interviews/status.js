// Statuts d'un créneau d'entretien (backend : available, booked, cancelled)
export const INTERVIEW_STATUS = {
  available: { label: 'Libre', tone: 'success' },
  booked: { label: 'Réservé', tone: 'info' },
  cancelled: { label: 'Annulé', tone: 'neutral' },
}

export const interviewStatusOf = (interview) => INTERVIEW_STATUS[interview.status] ?? INTERVIEW_STATUS.available

export const bySchedule = (a, b) => a.date.localeCompare(b.date) || a.startTime.localeCompare(b.startTime)
