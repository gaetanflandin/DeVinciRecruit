/**
 * Students routes, mounted on /api/students in app.js.
 * Routes only map endpoints to controller functions.
 */
import { Router } from 'express'
import {
  listStudents,
  getStudent,
  createStudent,
  updateStudent,
  deleteStudent
} from '../../controllers/student.controller.js'
import { requireAuth, requireRole } from '../../middleware/auth.js'

const router = Router()

router.get('/', listStudents)
router.get('/:id', getStudent)
// Students sign up through POST /api/auth/register/student
router.post('/', requireRole('admin'), createStudent)
router.put('/:id', requireAuth, updateStudent)
router.delete('/:id', requireAuth, deleteStudent)

export default router
