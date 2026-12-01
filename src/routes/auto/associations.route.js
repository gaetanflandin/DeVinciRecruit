/**
 * GET  /api/associations lists associations stored in MongoDB.
 * POST /api/associations creates an association in MongoDB.
 */
import { Router } from 'express'
import { listAssociations, createAssociation } from '../../controllers/association.controller.js'

const router = Router()

router.get('/api/associations', listAssociations)
router.post('/api/associations', createAssociation)

export default router
