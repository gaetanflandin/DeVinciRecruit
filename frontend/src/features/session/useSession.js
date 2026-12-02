import { useContext } from 'react'
import { SessionContext } from './SessionContext'

/**
 * @returns {{ session: import('./SessionContext').Session, notice: string|null,
 *   signIn: (response: import('../../api/endpoints').AuthResponse) => void,
 *   signOut: (reason?: 'expired') => void, updateSession: (changes: object) => void }}
 */
export default function useSession() {
  const context = useContext(SessionContext)
  if (!context) throw new Error('useSession doit être utilisé dans <SessionProvider>')
  return context
}
