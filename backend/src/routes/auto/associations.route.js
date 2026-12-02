/**
 * Association profiles CRUD API, stored in MongoDB.
 * Routes only map endpoints to controller functions.
 */
import { Router } from 'express'
import {
  listAssociations,
  getAssociation,
  createAssociation,
  updateAssociation,
  deleteAssociation
} from '../../controllers/association.controller.js'
import { requireAuth, requireRole } from '../../middleware/auth.js'

const router = Router()

router.get('/api/associations', listAssociations)
router.get('/api/associations/:id', getAssociation)
router.post('/api/associations', requireRole('admin'), createAssociation)
router.put('/api/associations/:id', requireAuth, updateAssociation)
router.delete('/api/associations/:id', requireRole('admin'), deleteAssociation)

export default router
