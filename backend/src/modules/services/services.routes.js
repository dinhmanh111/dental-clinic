import { Router } from 'express'
import { requireRole } from '../../middleware/auth.js'
import controller from './services.controller.js'

const router = Router()

router.get('/', requireRole('ADMIN', 'RECEPTIONIST', 'ACCOUNTANT', 'DOCTOR', 'CUSTOMER'), controller.list)
router.get('/:id', requireRole('ADMIN', 'RECEPTIONIST', 'ACCOUNTANT', 'DOCTOR', 'CUSTOMER'), controller.getById)
router.use(requireRole('ADMIN'))
router.post('/', controller.create)
router.put('/:id', controller.update)
router.delete('/:id', controller.remove)
router.post('/:id/prices', controller.createPrice)

export default router
