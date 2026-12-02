import { describe, expect, it } from 'vitest'
import { summarizeStudent } from './dashboard'

const today = '2026-10-15'
const application = (id, associationId, status, createdAt = `2026-10-0${id}`) => ({ id, associationId, associationName: `Asso ${associationId}`, status, createdAt })
const interview = (id, associationId, date, status, studentId = null) => ({ id, associationId, date, startTime: '10:00', endTime: '10:30', roomId: 1, status, studentId })
const form = (id, associationId, openDate, closeDate) => ({ id, associationId, title: `Form ${id}`, openDate, closeDate, fields: [] })

describe('summarizeStudent', () => {
  const summary = summarizeStudent({
    studentId: 7,
    today,
    applications: [application(1, 1, 'interview'), application(2, 2, 'interview'), application(3, 3, 'pending'), application(4, 4, 'accepted')],
    interviews: [
      interview(10, 1, '2026-10-20', 'booked', 7), // à venir
      interview(11, 1, '2026-10-01', 'booked', 7), // passé
      interview(12, 2, '2026-10-21', 'available'), // libre
      interview(13, 5, '2026-10-22', 'booked', 8), // autre étudiant
    ],
    forms: [form(20, 3, '2026-10-01', '2026-10-31'), form(21, 5, '2026-10-01', '2026-10-25'), form(22, 6, '2026-11-01', '2026-11-30'), form(23, 7, '2026-10-01', '2026-10-20')],
  })

  it('compte les candidatures par statut', () => {
    expect(summary.counts).toEqual({ total: 4, pending: 1, interview: 2, accepted: 1 })
  })

  it("ne garde que les entretiens réservés à venir de l'étudiant", () => {
    expect(summary.upcomingInterviews.map((item) => item.id)).toEqual([10])
  })

  it('liste les invitations sans créneau réservé', () => {
    expect(summary.invitations.map((item) => item.associationId)).toEqual([2])
  })

  it("propose les campagnes ouvertes des associations où l'étudiant n'a pas candidaté, par date de clôture", () => {
    expect(summary.openForms.map((item) => item.id)).toEqual([23, 21])
  })

  it('trie les candidatures récentes de la plus récente à la plus ancienne', () => {
    expect(summary.recentApplications.map((item) => item.id)).toEqual([4, 3, 2, 1])
  })
})
