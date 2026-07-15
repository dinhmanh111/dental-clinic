import { Router } from 'express'
import { requireRole } from '../../middleware/auth.js'
import controller from './payroll.controller.js'

const router = Router()

router.use(requireRole('ADMIN', 'ACCOUNTANT'))

router.get('/base-hourly-rates', controller.listBaseHourlyRates)
router.post('/base-hourly-rates', requireRole('ADMIN'), controller.createBaseHourlyRate)
router.get('/doctor-coefficients', controller.listDoctorCoefficients)
router.post('/doctor-coefficients', requireRole('ADMIN'), controller.createDoctorCoefficient)
router.put('/doctor-coefficients/:id', requireRole('ADMIN'), controller.updateDoctorCoefficient)
router.get('/treatment-coefficients', controller.listTreatmentCoefficients)
router.get('/settings', controller.getSettings)
router.put('/settings', requireRole('ADMIN'), controller.updateSettings)
router.get('/monthly', controller.monthly)
router.post('/generate', controller.generate)
router.get('/yearly', controller.yearly)
router.get('/doctors/:doctorId/yearly', controller.doctorYearly)
router.get('/reports/monthly', controller.monthlyReport)
router.get('/reports/doctor-yearly', controller.doctorYearlyReport)
router.get('/reports/yearly', controller.yearlyReport)
router.get('/', controller.list)
router.post('/', requireRole('ADMIN'), controller.create)
router.get('/:id', controller.getById)
router.put('/:id', requireRole('ADMIN', 'ACCOUNTANT'), controller.update)
router.delete('/:id', requireRole('ADMIN', 'ACCOUNTANT'), controller.remove)
router.patch('/:id/confirm', requireRole('ADMIN', 'ACCOUNTANT'), controller.confirm)
router.patch('/:id/cancel', requireRole('ADMIN', 'ACCOUNTANT'), controller.cancel)

export default router
