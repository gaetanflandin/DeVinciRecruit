import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { associationsApi, membersApi } from '../../api/endpoints'

export const associationKeys = {
  all: ['associations'],
  detail: (id) => ['associations', Number(id)],
  members: (id) => ['associations', Number(id), 'members'],
}

// Les anciens documents créés avant le modèle actuel n'ont pas d'id numérique :
// on les ignore pour ne pas afficher de fiche cassée.
const isValidAssociation = (association) => Number.isInteger(association?.id) && Boolean(association.name)

export const useAssociations = () =>
  useQuery({
    queryKey: associationKeys.all,
    queryFn: associationsApi.list,
    select: (list) => list.filter(isValidAssociation),
  })

export const useAssociation = (id) =>
  useQuery({ queryKey: associationKeys.detail(id), queryFn: () => associationsApi.get(id), enabled: Boolean(id) })

export function useCreateAssociation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: associationsApi.create,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: associationKeys.all }),
  })
}

export function useDeleteAssociation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: associationsApi.remove,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: associationKeys.all }),
  })
}

export function useUpdateAssociation(id) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (association) => associationsApi.update(id, association),
    onSuccess: (updated) => {
      queryClient.setQueryData(associationKeys.detail(id), updated)
      queryClient.invalidateQueries({ queryKey: associationKeys.all, exact: true })
    },
  })
}

// --- Bureau (comptes des membres) -------------------------------------------

export const useMembers = (associationId) =>
  useQuery({ queryKey: associationKeys.members(associationId), queryFn: () => membersApi.list(associationId), enabled: Boolean(associationId) })

export function useAddMember(associationId) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (member) => membersApi.add(associationId, member),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: associationKeys.members(associationId) }),
  })
}

export function useRemoveMember(associationId) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (accountId) => membersApi.remove(associationId, accountId),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: associationKeys.members(associationId) }),
  })
}
