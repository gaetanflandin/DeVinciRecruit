import { Router } from 'express'
import { listApplications, getApplication, createApplication, updateApplication, decideApplication, deleteApplication } from '../../controllers/application.controller.js'

const router = Router()
const wrap = fn => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next)
const base = '/api/applications'
router.get(base, wrap(listApplications))
router.get(`${base}/:id`, wrap(getApplication))
router.post(base, wrap(createApplication))
router.put(`${base}/:id`, wrap(updateApplication))
router.patch(`${base}/:id/decision`, wrap(decideApplication))
router.delete(`${base}/:id`, wrap(deleteApplication))
export default router
