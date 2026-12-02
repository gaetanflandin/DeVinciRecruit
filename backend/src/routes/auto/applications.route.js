import { Router } from 'express'
import { requireAuth, requireRole } from '../../middleware/auth.js'
import { listApplications, getApplication, createApplication, updateApplication, decideApplication, deleteApplication } from '../../controllers/application.controller.js'

const router = Router()
const wrap = fn => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next)
const base = '/api/applications'
router.get(base, wrap(listApplications))
router.get(`${base}/:id`, wrap(getApplication))
router.post(base, requireRole('student', 'admin'), wrap(createApplication))
router.put(`${base}/:id`, requireAuth, wrap(updateApplication))
router.patch(`${base}/:id/decision`, requireAuth, wrap(decideApplication))
router.delete(`${base}/:id`, requireAuth, wrap(deleteApplication))
export default router
