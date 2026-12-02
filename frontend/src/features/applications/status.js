// Statuts d'une candidature (backend : pending, interview, accepted, rejected)
export const APPLICATION_STATUS = {
  pending: { label: 'En attente', tone: 'pending' },
  interview: { label: 'Entretien', tone: 'info' },
  accepted: { label: 'Acceptée', tone: 'success' },
  rejected: { label: 'Refusée', tone: 'neutral' },
}

export const statusOf = (application) => APPLICATION_STATUS[application.status] ?? APPLICATION_STATUS.pending

// Une décision finale ne peut plus être modifiée ni annulée par l'étudiant
export const isFinal = (application) => application.status === 'accepted' || application.status === 'rejected'

// L'étudiant ne peut modifier sa candidature que tant qu'elle n'a pas été traitée
export const isEditable = (application) => application.status === 'pending'
