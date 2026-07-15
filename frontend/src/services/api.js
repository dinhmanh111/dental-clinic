import axios from 'axios'

const TOKEN_KEY = 'dentalpro_token'
const USER_KEY = 'dentalpro_user'

const api = axios.create({
  baseURL: 'http://127.0.0.1:4000/api',
})

api.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY)

  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }

  return config
})

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem(TOKEN_KEY)
    }

    return Promise.reject(error)
  },
)

export const getToken = () => localStorage.getItem(TOKEN_KEY)

export const getStoredUser = () => {
  const value = localStorage.getItem(USER_KEY)

  if (!value) return null

  try {
    return JSON.parse(value)
  } catch {
    return null
  }
}

export const setToken = (token) => {
  localStorage.setItem(TOKEN_KEY, token)
}

export const setStoredUser = (user) => {
  localStorage.setItem(USER_KEY, JSON.stringify(user))
}

export const setAuthSession = ({ token, user }) => {
  setToken(token)
  setStoredUser(user)
}

export const clearToken = () => {
  localStorage.removeItem(TOKEN_KEY)
  localStorage.removeItem(USER_KEY)
}

export const login = async (credentials) => {
  const response = await api.post('/auth/login', credentials)
  return response.data.data
}

export const register = async (payload) => {
  const response = await api.post('/auth/register', payload)
  return response.data.data
}

export const getCurrentUser = async () => {
  const response = await api.get('/auth/me')
  return response.data.data.user
}

export const getPatients = async () => {
  const response = await api.get('/patients')
  return response.data.data
}

export const getDashboardSummary = async () => {
  const response = await api.get('/dashboard/summary')
  return response.data.data
}

export const getReportsSummary = async (params) => {
  const response = await api.get('/reports/summary', { params })
  return response.data.data
}

export const getPatient = async (id) => {
  const response = await api.get(`/patients/${id}`)
  return response.data.data
}

export const createPatient = async (patient) => {
  const response = await api.post('/patients', patient)
  return response.data.data
}

export const updatePatient = async (id, patient) => {
  const response = await api.put(`/patients/${id}`, patient)
  return response.data.data
}

export const deletePatient = async (id) => {
  await api.delete(`/patients/${id}`)
}

export const getDoctors = async () => {
  const response = await api.get('/doctors')
  return response.data.data
}

export const getDoctor = async (id) => {
  const response = await api.get(`/doctors/${id}`)
  return response.data.data
}

export const createDoctor = async (doctor) => {
  const response = await api.post('/doctors', doctor)
  return response.data.data
}

export const updateDoctor = async (id, doctor) => {
  const response = await api.put(`/doctors/${id}`, doctor)
  return response.data.data
}

export const deleteDoctor = async (id) => {
  const response = await api.delete(`/doctors/${id}`)
  return response.data.data
}

export const getAppointments = async (params) => {
  const response = await api.get('/appointments', { params })
  return response.data.data
}

export const getAppointmentQueueToday = async () => {
  const response = await api.get('/appointments/queue/today')
  return response.data.data
}

export const createAppointment = async (appointment) => {
  const response = await api.post('/appointments', appointment)
  return response.data.data
}

export const updateAppointment = async (id, appointment) => {
  const response = await api.put(`/appointments/${id}`, appointment)
  return response.data.data
}

export const deleteAppointment = async (id) => {
  const response = await api.delete(`/appointments/${id}`)
  return response.data.data
}

export const cancelAppointment = async (id) => {
  const response = await api.patch(`/appointments/${id}/cancel`)
  return response.data.data
}

export const checkInAppointment = async (id) => {
  const response = await api.patch(`/appointments/${id}/check-in`)
  return response.data.data
}

export const getTreatments = async () => {
  const response = await api.get('/treatments')
  return response.data.data
}

export const getTreatment = async (id) => {
  const response = await api.get(`/treatments/${id}`)
  return response.data.data
}

export const createTreatment = async (treatment) => {
  const response = await api.post('/treatments', treatment)
  return response.data.data
}

export const updateTreatment = async (id, treatment) => {
  const response = await api.put(`/treatments/${id}`, treatment)
  return response.data.data
}

export const deleteTreatment = async (id) => {
  const response = await api.delete(`/treatments/${id}`)
  return response.data.data
}

export const getInvoices = async () => {
  const response = await api.get('/invoices')
  return response.data.data
}

export const getInvoice = async (id) => {
  const response = await api.get(`/invoices/${id}`)
  return response.data.data
}

export const createInvoice = async (invoice) => {
  const response = await api.post('/invoices', invoice)
  return response.data.data
}

export const updateInvoice = async (id, invoice) => {
  const response = await api.put(`/invoices/${id}`, invoice)
  return response.data.data
}

export const deleteInvoice = async (id) => {
  const response = await api.delete(`/invoices/${id}`)
  return response.data.data
}

export const getInvoicePayments = async (id) => {
  const response = await api.get(`/invoices/${id}/payments`)
  return response.data.data
}

export const createPayment = async (payment) => {
  const response = await api.post('/payments', payment)
  return response.data.data
}

export const getUsers = async () => {
  const response = await api.get('/users')
  return response.data.data
}

export const createUser = async (user) => {
  const response = await api.post('/users', user)
  return response.data.data
}

export const updateUser = async (id, user) => {
  const response = await api.put(`/users/${id}`, user)
  return response.data.data
}

export const updateUserStatus = async (id, isActive) => {
  const response = await api.patch(`/users/${id}/status`, { isActive })
  return response.data.data
}

export const getServices = async () => {
  const response = await api.get('/services')
  return response.data.data
}

export const createService = async (service) => {
  const response = await api.post('/services', service)
  return response.data.data
}

export const updateService = async (id, service) => {
  const response = await api.put(`/services/${id}`, service)
  return response.data.data
}

export const createServicePrice = async (id, price) => {
  const response = await api.post(`/services/${id}/prices`, price)
  return response.data.data
}

export const getHolidays = async () => {
  const response = await api.get('/holidays')
  return response.data.data
}

export const createHoliday = async (holiday) => {
  const response = await api.post('/holidays', holiday)
  return response.data.data
}

export const updateHoliday = async (id, holiday) => {
  const response = await api.put(`/holidays/${id}`, holiday)
  return response.data.data
}

export const deleteHoliday = async (id) => {
  const response = await api.delete(`/holidays/${id}`)
  return response.data.data
}

export const getWorkShifts = async () => {
  const response = await api.get('/work-shifts')
  return response.data.data
}

export const createWorkShift = async (shift) => {
  const response = await api.post('/work-shifts', shift)
  return response.data.data
}

export const updateWorkShift = async (id, shift) => {
  const response = await api.put(`/work-shifts/${id}`, shift)
  return response.data.data
}

export const getDoctorSchedules = async (params) => {
  const response = await api.get('/doctor-schedules', { params })
  return response.data.data
}

export const createDoctorSchedule = async (schedule) => {
  const response = await api.post('/doctor-schedules', schedule)
  return response.data.data
}

export const updateDoctorSchedule = async (id, schedule) => {
  const response = await api.put(`/doctor-schedules/${id}`, schedule)
  return response.data.data
}

export const upsertPatientDifficulty = async (scheduleId, difficulty) => {
  const response = await api.post(`/doctor-schedules/${scheduleId}/patient-difficulties`, difficulty)
  return response.data.data
}

export const getPayrolls = async (params) => {
  const response = await api.get('/payroll', { params })
  return response.data.data
}

export const getPayrollSettings = async () => {
  const response = await api.get('/payroll/settings')
  return response.data.data
}

export const updatePayrollSettings = async (settings) => {
  const response = await api.put('/payroll/settings', settings)
  return response.data.data
}

export const getPayrollMonthly = async (params) => {
  const response = await api.get('/payroll/monthly', { params })
  return response.data.data
}

export const getPayrollYearly = async (params) => {
  const response = await api.get('/payroll/yearly', { params })
  return response.data.data
}

export const getDoctorPayrollYearly = async (doctorId, params) => {
  const response = await api.get(`/payroll/doctors/${doctorId}/yearly`, { params })
  return response.data.data
}

export const getBaseHourlyRates = async () => {
  const response = await api.get('/payroll/base-hourly-rates')
  return response.data.data
}

export const createBaseHourlyRate = async (rate) => {
  const response = await api.post('/payroll/base-hourly-rates', rate)
  return response.data.data
}

export const getDoctorCoefficients = async () => {
  const response = await api.get('/payroll/doctor-coefficients')
  return response.data.data
}

export const createDoctorCoefficient = async (coefficient) => {
  const response = await api.post('/payroll/doctor-coefficients', coefficient)
  return response.data.data
}

export const updateDoctorCoefficient = async (id, coefficient) => {
  const response = await api.put(`/payroll/doctor-coefficients/${id}`, coefficient)
  return response.data.data
}

export const generatePayroll = async (payload) => {
  const response = await api.post('/payroll/generate', payload)
  return response.data.data
}

export const updatePayroll = async (id, payroll) => {
  const response = await api.put(`/payroll/${id}`, payroll)
  return response.data.data
}

export const confirmPayroll = async (id) => {
  const response = await api.patch(`/payroll/${id}/confirm`)
  return response.data.data
}

export const cancelPayroll = async (id) => {
  const response = await api.patch(`/payroll/${id}/cancel`)
  return response.data.data
}

export const getPayrollMonthlyReport = async (params) => {
  const response = await api.get('/payroll/reports/monthly', { params })
  return response.data.data
}

export const getDoctorYearlyPayrollReport = async (params) => {
  const response = await api.get('/payroll/reports/doctor-yearly', { params })
  return response.data.data
}

export const getPayrollYearlyReport = async (params) => {
  const response = await api.get('/payroll/reports/yearly', { params })
  return response.data.data
}

export const getApiErrorMessage = (error, fallback = 'Đã xảy ra lỗi. Vui lòng thử lại.') => {
  const details = error.response?.data?.details
  const firstIssue = Array.isArray(details) ? details[0] : null

  if (firstIssue?.message) {
    const field = Array.isArray(firstIssue.path) && firstIssue.path.length > 0 ? `${firstIssue.path.join('.')}: ` : ''
    return `${field}${firstIssue.message}`
  }

  return error.response?.data?.message || error.message || fallback
}

export default api
