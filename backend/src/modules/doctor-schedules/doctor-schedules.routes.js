import { Router } from 'express'
import { requireRole } from '../../middleware/auth.js'
import controller from './doctor-schedules.controller.js'

const router = Router()

router.get('/', requireRole('ADMIN', 'RECEPTIONIST', 'DOCTOR', 'CUSTOMER'), controller.list)
router.get('/:id', requireRole('ADMIN', 'RECEPTIONIST', 'DOCTOR', 'CUSTOMER'), controller.getById)
router.post('/', requireRole('ADMIN', 'DOCTOR'), controller.create)
router.put('/:id', requireRole('ADMIN', 'DOCTOR'), controller.update)
router.delete('/:id', requireRole('ADMIN', 'DOCTOR'), controller.remove)
router.use(requireRole('ADMIN'))
router.post('/:id/patient-difficulties', controller.upsertPatientDifficulty)
router.delete('/:id/patient-difficulties/:difficultyId', controller.removePatientDifficulty)

export default router
