import { createContext } from 'react'

/**
 * Session de l'utilisateur connecté (déduite du compte renvoyé par /api/auth, voir auth.js).
 * Tous les rôles ont aussi `accountId` et `email`.
 *
 * @typedef {{ role: 'student', studentId: number, name: string }} StudentSession
 * @typedef {{ role: 'association', associationId: number, associationName: string,
 *             boardRole: 'member'|'president', memberName: string }} AssociationSession
 * @typedef {{ role: 'admin', name: string }} AdminSession  administration du campus (SRS 2.3)
 * @typedef {StudentSession | AssociationSession | AdminSession | null} Session
 */
export const SessionContext = createContext(null)
