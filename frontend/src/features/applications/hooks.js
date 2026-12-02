import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { applicationsApi } from '../../api/endpoints'

export const applicationKeys = {
  all: ['applications'],
  list: (associationId) => ['applications', 'list', associationId ?? 'all'],
  detail: (id) => ['applications', 'detail', Number(id)],
}

export const useApplications = (associationId) =>
  useQuery({ queryKey: applicationKeys.list(associationId), queryFn: () => applicationsApi.list(associationId) })

/**
 * Candidatures d'un étudiant. Le backend ne les relie pas à un id d'étudiant :
 * on les retrouve par email (stocké en minuscules par le backend).
 */
export const useMyApplications = (email) =>
  useQuery({
    queryKey: applicationKeys.list(),
    queryFn: () => applicationsApi.list(),
    enabled: Boolean(email),
    select: (list) =>
      list
        .filter((application) => application.email === email?.toLowerCase())
        .sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt))),
  })

export const useApplication = (id) =>
  useQuery({ queryKey: applicationKeys.detail(id), queryFn: () => applicationsApi.get(id), enabled: Boolean(id) })

// Après une modification, toutes les listes de candidatures sont rechargées
function useInvalidateApplications() {
  const queryClient = useQueryClient()
  return () => queryClient.invalidateQueries({ queryKey: applicationKeys.all })
}

export function useCreateApplication() {
  const invalidate = useInvalidateApplications()
  return useMutation({ mutationFn: applicationsApi.create, onSuccess: invalidate })
}

export function useUpdateApplication(id) {
  const invalidate = useInvalidateApplications()
  return useMutation({ mutationFn: (changes) => applicationsApi.update(id, changes), onSuccess: invalidate })
}

/** Décision finale du président (accepted, rejected ou pending). */
export function useDecideApplication(id) {
  const invalidate = useInvalidateApplications()
  return useMutation({
    mutationFn: ({ decision }) => applicationsApi.decide(id, decision),
    onSuccess: invalidate,
  })
}

export function useDeleteApplication() {
  const invalidate = useInvalidateApplications()
  return useMutation({ mutationFn: applicationsApi.remove, onSuccess: invalidate })
}
