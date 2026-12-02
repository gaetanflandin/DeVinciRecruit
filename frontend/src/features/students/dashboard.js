// Calculs du tableau de bord étudiant (fonctions pures, testées dans dashboard.test.js).
import { bySchedule } from '../interviews/status'
import { formStatus } from '../forms/status'

/**
 * @param {{
 *   studentId: number,
 *   applications: import('../../api/endpoints').Application[],  candidatures de l'étudiant
 *   interviews: import('../../api/endpoints').Interview[],      tous les créneaux
 *   forms: import('../../api/endpoints').ApplicationForm[],     tous les formulaires
 *   today: string,                                              AAAA-MM-JJ
 * }} data
 */
export function summarizeStudent({ studentId, applications, interviews, forms, today }) {
  const upcomingInterviews = interviews
    .filter((interview) => interview.studentId === studentId && interview.status === 'booked' && interview.date >= today)
    .sort(bySchedule)

  // Invitations sans créneau réservé (même règle que la page « Mes entretiens »)
  const bookedAssociations = new Set(
    interviews.filter((interview) => interview.studentId === studentId && interview.status === 'booked').map((interview) => interview.associationId),
  )
  const invitations = applications.filter((application) => application.status === 'interview' && !bookedAssociations.has(application.associationId))

  // Le backend n'accepte qu'une candidature par association et par email :
  // on propose les campagnes ouvertes des associations où l'étudiant n'a pas encore candidaté.
  const appliedAssociations = new Set(applications.map((application) => application.associationId))
  const openForms = forms
    .filter((form) => formStatus(form, today) === 'open' && !appliedAssociations.has(form.associationId))
    .sort((a, b) => a.closeDate.localeCompare(b.closeDate))

  const count = (status) => applications.filter((application) => application.status === status).length

  return {
    counts: { total: applications.length, pending: count('pending'), interview: count('interview'), accepted: count('accepted') },
    upcomingInterviews,
    invitations,
    openForms,
    recentApplications: [...applications].sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt))).slice(0, 5),
  }
}
