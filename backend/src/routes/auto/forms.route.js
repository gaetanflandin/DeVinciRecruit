import { Router } from 'express'
import { requireAuth } from '../../middleware/auth.js'
import { resolveForm, listForms, getForm, createForm, updateForm, deleteForm } from '../../controllers/form.controller.js'

const router = Router()
const wrap = fn => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next)
router.param('id', resolveForm)
router.get('/api/forms', wrap(listForms))
router.get('/api/forms/:id', wrap(getForm))
router.post('/api/forms', requireAuth, wrap(createForm))
router.put('/api/forms/:id', requireAuth, wrap(updateForm))
router.delete('/api/forms/:id', requireAuth, wrap(deleteForm))
export default router
