import { Router } from 'express'
import { requireRole } from '../../middleware/auth.js'
import controller from './invoices.controller.js'

const router = Router()

router.get('/', requireRole('ADMIN', 'RECEPTIONIST', 'ACCOUNTANT', 'CUSTOMER'), controller.list)
router.post('/', requireRole('ADMIN', 'RECEPTIONIST', 'ACCOUNTANT'), controller.create)
router.get('/:id', requireRole('ADMIN', 'RECEPTIONIST', 'ACCOUNTANT', 'CUSTOMER'), controller.getById)
router.put('/:id', requireRole('ADMIN', 'RECEPTIONIST', 'ACCOUNTANT'), controller.update)
router.delete('/:id', requireRole('ADMIN', 'RECEPTIONIST', 'ACCOUNTANT'), controller.remove)
router.get('/:id/payments', requireRole('ADMIN', 'RECEPTIONIST', 'ACCOUNTANT', 'CUSTOMER'), controller.getPayments)

export default router
