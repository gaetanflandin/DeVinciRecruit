/**
 * Application forms API (SDD §4-5): the forms associations publish for recruitment.
 * Routes only map endpoints to controller functions.
 */
import { Router } from 'express'
import {
  listForms,
  listOpenFormsOfAssociation,
  getForm,
  createForm,
  updateForm,
  deleteForm
} from '../../controllers/applicationForm.controller.js'

const router = Router()

router.get('/api/forms', listForms)
router.get('/api/forms/:id', getForm)
router.post('/api/forms', createForm)
router.put('/api/forms/:id', updateForm)
router.delete('/api/forms/:id', deleteForm)

// Open forms of one association (students see these before applying)
router.get('/api/associations/:id/forms', listOpenFormsOfAssociation)

export default router
