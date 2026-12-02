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

const router = Router()

router.get('/api/associations', listAssociations)
router.get('/api/associations/:id', getAssociation)
router.post('/api/associations', createAssociation)
router.put('/api/associations/:id', updateAssociation)
router.delete('/api/associations/:id', deleteAssociation)

export default router
