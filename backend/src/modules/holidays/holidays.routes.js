import { Router } from 'express'
import { requireRole } from '../../middleware/auth.js'
import controller from './holidays.controller.js'

const router = Router()

router.use(requireRole('ADMIN'))
router.get('/', controller.list)
router.post('/', controller.create)
router.get('/:id', controller.getById)
router.put('/:id', controller.update)
router.delete('/:id', controller.remove)

export default router
