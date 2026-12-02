import { useEffect } from 'react'

export const APP_NAME = 'DeVinci Recruit'

/**
 * Met à jour le titre de l'onglet : « <titre> · DeVinci Recruit ».
 * Sans titre (ou pendant un chargement), on affiche simplement le nom du site.
 * @param {string} [title]
 */
export default function useDocumentTitle(title) {
  useEffect(() => {
    document.title = title ? `${title} · ${APP_NAME}` : APP_NAME
    return () => {
      document.title = APP_NAME
    }
  }, [title])
}
