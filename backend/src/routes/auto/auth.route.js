import { Router } from 'express'
import { addMember, changePassword, listMembers, login, me, registerAssociation, registerStudent, removeMember } from '../../controllers/auth.controller.js'
import { requireAuth } from '../../middleware/auth.js'

const router = Router()
const wrap = fn => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next)

router.post('/api/auth/register/student', wrap(registerStudent))
router.post('/api/auth/register/association', wrap(registerAssociation))
router.post('/api/auth/login', wrap(login))
router.get('/api/auth/me', requireAuth, wrap(me))
router.put('/api/auth/password', requireAuth, wrap(changePassword))

// Board of an association (ownership checked in the controller)
router.get('/api/associations/:id/members', requireAuth, wrap(listMembers))
router.post('/api/associations/:id/members', requireAuth, wrap(addMember))
router.delete('/api/associations/:id/members/:accountId', requireAuth, wrap(removeMember))

export default router
