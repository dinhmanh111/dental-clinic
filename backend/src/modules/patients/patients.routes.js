import { Router } from 'express'
import { requireRole } from '../../middleware/auth.js'
import controller from './patients.controller.js'

const router = Router()

router.get('/', requireRole('ADMIN', 'RECEPTIONIST', 'ACCOUNTANT', 'DOCTOR'), controller.list)
router.get('/:id', requireRole('ADMIN', 'RECEPTIONIST', 'ACCOUNTANT', 'DOCTOR'), controller.getById)
router.post('/', requireRole('ADMIN', 'RECEPTIONIST'), controller.create)
router.put('/:id', requireRole('ADMIN', 'RECEPTIONIST'), controller.update)
router.delete('/:id', requireRole('ADMIN', 'RECEPTIONIST'), controller.remove)

export default router
