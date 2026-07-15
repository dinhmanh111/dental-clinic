import { Router } from 'express'
import { requireRole } from '../../middleware/auth.js'
import controller from './work-shifts.controller.js'

const router = Router()

router.get('/', requireRole('ADMIN', 'DOCTOR'), controller.list)
router.get('/:id', requireRole('ADMIN', 'DOCTOR'), controller.getById)
router.use(requireRole('ADMIN'))
router.post('/', controller.create)
router.put('/:id', controller.update)
router.delete('/:id', controller.remove)

export default router
