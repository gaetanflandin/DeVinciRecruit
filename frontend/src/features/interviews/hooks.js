import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { interviewsApi } from '../../api/endpoints'

export const interviewKeys = {
  all: ['interviews'],
  list: ['interviews', 'list'],
  available: ['interviews', 'available'],
  rooms: ['interviews', 'rooms'],
}

export const useInterviews = () => useQuery({ queryKey: interviewKeys.list, queryFn: interviewsApi.list })

export const useAvailableInterviews = () => useQuery({ queryKey: interviewKeys.available, queryFn: interviewsApi.available })

// La liste des salles est fixe côté backend : on la garde longtemps en cache
export const useRooms = () => useQuery({ queryKey: interviewKeys.rooms, queryFn: interviewsApi.rooms, staleTime: Infinity })

/** Salles libres sur un créneau donné ; la requête ne part que si le créneau est complet. */
export const useAvailableRooms = ({ date, startTime, endTime }, enabled) =>
  useQuery({
    queryKey: ['interviews', 'rooms', 'available', date, startTime, endTime],
    queryFn: () => interviewsApi.availableRooms({ date, startTime, endTime }),
    enabled,
  })

function useInvalidateInterviews() {
  const queryClient = useQueryClient()
  return () => queryClient.invalidateQueries({ queryKey: interviewKeys.all })
}

export function useCreateInterview() {
  const invalidate = useInvalidateInterviews()
  return useMutation({ mutationFn: interviewsApi.create, onSuccess: invalidate })
}

export function useUpdateInterview() {
  const invalidate = useInvalidateInterviews()
  return useMutation({ mutationFn: ({ id, changes }) => interviewsApi.update(id, changes), onSettled: invalidate })
}

export function useDeleteInterview() {
  const invalidate = useInvalidateInterviews()
  return useMutation({ mutationFn: interviewsApi.remove, onSettled: invalidate })
}

export function useBookInterview() {
  const invalidate = useInvalidateInterviews()
  return useMutation({
    mutationFn: ({ interviewId, studentId }) => interviewsApi.book(interviewId, studentId),
    onSettled: invalidate,
  })
}

/**
 * Annule une réservation. Le backend n'a pas d'endpoint dédié :
 * on remet le créneau libre avec le PUT générique.
 */
export function useCancelBooking() {
  const invalidate = useInvalidateInterviews()
  return useMutation({
    mutationFn: (interviewId) => interviewsApi.update(interviewId, { studentId: null, status: 'available' }),
    onSettled: invalidate,
  })
}

/**
 * Change de créneau : réserve d'abord le nouveau (s'il vient d'être pris,
 * l'ancien est conservé), puis libère l'ancien.
 */
export function useChangeBooking() {
  const invalidate = useInvalidateInterviews()
  return useMutation({
    mutationFn: async ({ fromId, toId, studentId }) => {
      await interviewsApi.book(toId, studentId)
      await interviewsApi.update(fromId, { studentId: null, status: 'available' })
    },
    onSettled: invalidate,
  })
}
