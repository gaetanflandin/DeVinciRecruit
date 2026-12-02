import { Router } from 'express'
import { requireAuth } from '../../middleware/auth.js'
import { listRooms, listAvailableRooms, listInterviews, listAvailableInterviews, getInterview, createInterview, bookInterview, updateInterview, deleteInterview } from '../../controllers/interview.controller.js'

const router = Router()
const wrap = fn => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next)
router.get('/rooms', wrap(listRooms))
router.get('/rooms/available', wrap(listAvailableRooms))
router.get('/', wrap(listInterviews))
router.get('/available', wrap(listAvailableInterviews))
router.get('/:id', wrap(getInterview))
router.post('/', requireAuth, wrap(createInterview))
router.post('/:id/book', requireAuth, wrap(bookInterview))
router.put('/:id', requireAuth, wrap(updateInterview))
router.delete('/:id', requireAuth, wrap(deleteInterview))
export default router
