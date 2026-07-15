import { Router } from 'express'
import { requireRole } from '../../middleware/auth.js'
import controller from './dashboard.controller.js'

const router = Router()

router.get('/summary', requireRole('ADMIN', 'RECEPTIONIST', 'ACCOUNTANT', 'DOCTOR'), controller.summary)

export default router
