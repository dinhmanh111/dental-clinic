import { Router } from 'express'
import { requireRole } from '../../middleware/auth.js'
import controller from './reports.controller.js'

const router = Router()

router.get('/summary', requireRole('ADMIN', 'RECEPTIONIST', 'ACCOUNTANT'), controller.summary)

export default router
