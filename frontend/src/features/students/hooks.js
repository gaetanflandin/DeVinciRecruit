import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { studentsApi } from '../../api/endpoints'

export const studentKeys = {
  all: ['students'],
  detail: (id) => ['students', id],
}

export const useStudents = () => useQuery({ queryKey: studentKeys.all, queryFn: studentsApi.list })

export const useStudent = (id) =>
  useQuery({ queryKey: studentKeys.detail(id), queryFn: () => studentsApi.get(id), enabled: Boolean(id) })

export function useCreateStudent() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: studentsApi.create,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: studentKeys.all }),
  })
}

export function useUpdateStudent(id) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (changes) => studentsApi.update(id, changes),
    onSuccess: (student) => {
      queryClient.setQueryData(studentKeys.detail(id), student)
      queryClient.invalidateQueries({ queryKey: studentKeys.all, exact: true })
    },
  })
}

export function useDeleteStudent() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: studentsApi.remove,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: studentKeys.all }),
  })
}
