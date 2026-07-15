import cors from 'cors'
import express from 'express'
import { env } from './config/env.js'
import { requireAuth } from './middleware/auth.js'
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js'
import { sanitizeInput } from './middleware/sanitizeInput.js'
import authRoutes from './modules/auth/auth.routes.js'
import appointmentRoutes from './modules/appointments/appointments.routes.js'
import dashboardRoutes from './modules/dashboard/dashboard.routes.js'
import doctorRoutes from './modules/doctors/doctors.routes.js'
import doctorScheduleRoutes from './modules/doctor-schedules/doctor-schedules.routes.js'
import holidayRoutes from './modules/holidays/holidays.routes.js'
import invoiceRoutes from './modules/invoices/invoices.routes.js'
import patientRoutes from './modules/patients/patients.routes.js'
import paymentRoutes from './modules/payments/payments.routes.js'
import payrollRoutes from './modules/payroll/payroll.routes.js'
import reportRoutes from './modules/reports/reports.routes.js'
import serviceRoutes from './modules/services/services.routes.js'
import treatmentRoutes from './modules/treatments/treatments.routes.js'
import userRoutes from './modules/users/users.routes.js'
import workShiftRoutes from './modules/work-shifts/work-shifts.routes.js'

const app = express()
const isLocalDevOrigin = (origin) => /^http:\/\/(localhost|127\.0\.0\.1):\d+$/.test(origin)

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || env.clientOrigins.includes(origin) || isLocalDevOrigin(origin)) {
        callback(null, true)
        return
      }

      callback(new Error('CORS origin không được phép'))
    },
    credentials: true,
  }),
)
app.use(express.json({ limit: '1mb' }))
app.use(sanitizeInput)

app.get('/health', (req, res) => {
  res.json({ status: 'ok', service: 'dentalpro-api' })
})

app.use('/api/auth', authRoutes)
app.use('/api/dashboard', requireAuth, dashboardRoutes)
app.use('/api/users', requireAuth, userRoutes)
app.use('/api/patients', requireAuth, patientRoutes)
app.use('/api/doctors', requireAuth, doctorRoutes)
app.use('/api/appointments', requireAuth, appointmentRoutes)
app.use('/api/treatments', requireAuth, treatmentRoutes)
app.use('/api/invoices', requireAuth, invoiceRoutes)
app.use('/api/payments', requireAuth, paymentRoutes)
app.use('/api/payroll', requireAuth, payrollRoutes)
app.use('/api/reports', requireAuth, reportRoutes)
app.use('/api/services', requireAuth, serviceRoutes)
app.use('/api/holidays', requireAuth, holidayRoutes)
app.use('/api/work-shifts', requireAuth, workShiftRoutes)
app.use('/api/doctor-schedules', requireAuth, doctorScheduleRoutes)

app.use(notFoundHandler)
app.use(errorHandler)

export default app
