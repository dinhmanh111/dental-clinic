import { Router } from 'express'
import { requireRole } from '../../middleware/auth.js'
import controller from './payments.controller.js'

const router = Router()

router.use(requireRole('ADMIN', 'RECEPTIONIST', 'ACCOUNTANT'))
router.get('/', controller.list)
router.post('/', controller.create)
router.get('/:id', controller.getById)
router.put('/:id', controller.update)
router.delete('/:id', controller.remove)

export default router
