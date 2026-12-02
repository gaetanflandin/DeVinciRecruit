import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { formsApi } from '../../api/endpoints'

export const formKeys = {
  all: ['forms'],
  detail: (id) => ['forms', Number(id)],
}

// Le backend n'a pas de filtre : on charge tous les formulaires et on filtre côté client.
export const useForms = () => useQuery({ queryKey: formKeys.all, queryFn: formsApi.list })

export const useAssociationForms = (associationId) =>
  useQuery({
    queryKey: formKeys.all,
    queryFn: formsApi.list,
    select: (forms) => forms.filter((form) => form.associationId === Number(associationId)),
  })

export const useApplicationForm = (id) =>
  useQuery({ queryKey: formKeys.detail(id), queryFn: () => formsApi.get(id), enabled: Boolean(id) })

function useInvalidateForms() {
  const queryClient = useQueryClient()
  return () => queryClient.invalidateQueries({ queryKey: formKeys.all })
}

export function useCreateForm() {
  const invalidate = useInvalidateForms()
  return useMutation({ mutationFn: formsApi.create, onSuccess: invalidate })
}

export function useUpdateForm(id) {
  const invalidate = useInvalidateForms()
  return useMutation({ mutationFn: (form) => formsApi.update(id, form), onSuccess: invalidate })
}

export function useDeleteForm() {
  const invalidate = useInvalidateForms()
  return useMutation({ mutationFn: formsApi.remove, onSuccess: invalidate })
}
