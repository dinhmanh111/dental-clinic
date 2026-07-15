import { Router } from 'express'
import { requireRole } from '../../middleware/auth.js'
import controller from './doctors.controller.js'

const router = Router()

router.get('/', requireRole('ADMIN', 'RECEPTIONIST', 'ACCOUNTANT', 'DOCTOR', 'CUSTOMER'), controller.list)
router.get('/:id', requireRole('ADMIN', 'RECEPTIONIST', 'ACCOUNTANT', 'DOCTOR', 'CUSTOMER'), controller.getById)
router.post('/', requireRole('ADMIN'), controller.create)
router.put('/:id', requireRole('ADMIN'), controller.update)
router.delete('/:id', requireRole('ADMIN'), controller.remove)

export default router
