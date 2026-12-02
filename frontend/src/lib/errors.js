// Traduit une erreur d'API en message français pour l'utilisateur.

const BY_STATUS = {
  0: 'Impossible de joindre le serveur. Vérifiez que le backend est lancé.',
  400: 'Certaines informations sont invalides.',
  403: "Vous n'avez pas les droits pour cette action.",
  404: "L'élément demandé est introuvable.",
  409: 'Cette action entre en conflit avec des données existantes.',
  500: 'Le serveur a rencontré une erreur. Réessayez dans un instant.',
}

/**
 * @param {unknown} error
 * @param {Record<number, string>} [overrides] messages propres à un écran, par code HTTP
 */
export function errorMessage(error, overrides = {}) {
  const status = error?.status
  if (status !== undefined && overrides[status]) return overrides[status]
  if (status !== undefined && BY_STATUS[status]) return BY_STATUS[status]
  return 'Une erreur inattendue est survenue.'
}
