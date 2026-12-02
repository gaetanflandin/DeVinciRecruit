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

const router = Router()

router.get('/', listStudents)
router.get('/:id', getStudent)
router.post('/', createStudent)
router.put('/:id', updateStudent)
router.delete('/:id', deleteStudent)

export default router
