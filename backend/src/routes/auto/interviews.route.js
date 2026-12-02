import { Router } from 'express'
import { listRooms, listAvailableRooms, listInterviews, listAvailableInterviews, getInterview, createInterview, bookInterview, updateInterview, deleteInterview } from '../../controllers/interview.controller.js'

const router = Router()
const wrap = fn => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next)
router.get('/rooms', wrap(listRooms))
router.get('/rooms/available', wrap(listAvailableRooms))
router.get('/', wrap(listInterviews))
router.get('/available', wrap(listAvailableInterviews))
router.get('/:id', wrap(getInterview))
router.post('/', wrap(createInterview))
router.post('/:id/book', wrap(bookInterview))
router.put('/:id', wrap(updateInterview))
router.delete('/:id', wrap(deleteInterview))
export default router
