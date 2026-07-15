import { Router } from 'express'
import { requireRole } from '../../middleware/auth.js'
import controller from './appointments.controller.js'

const router = Router()

router.get('/', requireRole('ADMIN', 'RECEPTIONIST', 'DOCTOR', 'CUSTOMER'), controller.list)
router.get('/queue/today', requireRole('ADMIN', 'RECEPTIONIST', 'DOCTOR'), controller.queueToday)
router.get('/:id', requireRole('ADMIN', 'RECEPTIONIST', 'DOCTOR', 'CUSTOMER'), controller.getById)
router.post('/', requireRole('ADMIN', 'RECEPTIONIST', 'CUSTOMER'), controller.create)
router.put('/:id', requireRole('ADMIN', 'RECEPTIONIST', 'CUSTOMER'), controller.update)
router.delete('/:id', requireRole('ADMIN', 'RECEPTIONIST'), controller.remove)
router.patch('/:id/cancel', requireRole('ADMIN', 'RECEPTIONIST', 'CUSTOMER'), controller.cancel)
router.patch('/:id/check-in', requireRole('ADMIN', 'RECEPTIONIST'), controller.checkIn)

export default router
