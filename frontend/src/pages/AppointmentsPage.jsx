import { useCallback, useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import PageShell from '../layouts/PageShell'
import {
  cancelAppointment,
  checkInAppointment,
  createAppointment,
  createDoctorSchedule,
  deleteAppointment,
  getAppointmentQueueToday,
  getApiErrorMessage,
  getAppointments,
  getDoctors,
  getDoctorSchedules,
  getPatients,
  getWorkShifts,
  updateAppointment,
} from '../services/api'

const initialAppointmentForm = {
  patientId: '',
  doctorId: '',
  appointmentDate: '',
  startTime: '',
  endTime: '',
  reason: '',
  status: 'SCHEDULED',
  notes: '',
}

const initialScheduleForm = {
  workShiftId: '',
  workDate: '',
}

const hours = Array.from({ length: 14 }, (_, index) => index + 8)

const statusOptions = [
  { value: 'all', label: 'Tất cả' },
  { value: 'SCHEDULED', label: 'Chờ xử lý' },
  { value: 'CONFIRMED', label: 'Đã xác nhận' },
  { value: 'COMPLETED', label: 'Hoàn thành' },
  { value: 'CANCELLED', label: 'Đã hủy' },
]

const getWeekStart = (date) => {
  const current = new Date(date)
  const day = current.getDay()
  const diff = day === 0 ? -6 : 1 - day
  current.setDate(current.getDate() + diff)
  current.setHours(0, 0, 0, 0)
  return current
}

const formatDateInput = (date) => date.toISOString().slice(0, 10)

const formatTimeInput = (date) => date.toTimeString().slice(0, 5)

const formatDate = (value) => (value ? new Intl.DateTimeFormat('vi-VN').format(new Date(value)) : '-')

const addMinutes = (date, minutes) => new Date(date.getTime() + minutes * 60000)

const getMonthYearPairsForWeek = (weekStart) => {
  const weekEnd = new Date(weekStart)
  weekEnd.setDate(weekStart.getDate() + 6)

  const pairs = [
    {
      month: String(weekStart.getMonth() + 1),
      year: String(weekStart.getFullYear()),
    },
  ]
  const endPair = {
    month: String(weekEnd.getMonth() + 1),
    year: String(weekEnd.getFullYear()),
  }

  if (pairs[0].month !== endPair.month || pairs[0].year !== endPair.year) {
    pairs.push(endPair)
  }

  return pairs
}

const isSameDate = (left, right) => {
  const leftDate = new Date(left)
  const rightDate = new Date(right)

  return leftDate.getFullYear() === rightDate.getFullYear() && leftDate.getMonth() === rightDate.getMonth() && leftDate.getDate() === rightDate.getDate()
}

const formatWeekLabel = (weekStart) => {
  const weekEnd = new Date(weekStart)
  weekEnd.setDate(weekStart.getDate() + 6)

  return `${new Intl.DateTimeFormat('vi-VN', { day: '2-digit', month: '2-digit' }).format(weekStart)} - ${new Intl.DateTimeFormat('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(weekEnd)}`
}

const formatMonthLabel = (date) => new Intl.DateTimeFormat('vi-VN', { month: '2-digit', year: 'numeric' }).format(date)

const formatHour = (hour) => {
  if (hour < 12) return `${String(hour).padStart(2, '0')}:00 AM`
  if (hour === 12) return '12:00 PM'
  return `${String(hour - 12).padStart(2, '0')}:00 PM`
}

const formatStatus = (status) => {
  if (status === 'CONFIRMED') return 'Đã xác nhận'
  if (status === 'COMPLETED') return 'Hoàn thành'
  if (status === 'CANCELLED') return 'Đã hủy'
  return 'Chờ xử lý'
}

const getStatusClassName = (status) => {
  if (status === 'CONFIRMED') return 'bg-green-50 border-success text-success'
  if (status === 'COMPLETED') return 'bg-primary-light border-primary text-primary'
  if (status === 'CANCELLED') return 'bg-red-50 border-error text-error'
  return 'bg-orange-100 border-warning text-warning'
}

const getWeekEnd = (weekStart) => {
  const weekEnd = new Date(weekStart)
  weekEnd.setDate(weekStart.getDate() + 6)
  weekEnd.setHours(23, 59, 59, 999)
  return weekEnd
}

const getMonthStart = (date) => {
  const value = new Date(date.getFullYear(), date.getMonth(), 1)
  value.setHours(0, 0, 0, 0)
  return value
}

const getMonthEnd = (date) => {
  const value = new Date(date.getFullYear(), date.getMonth() + 1, 0)
  value.setHours(23, 59, 59, 999)
  return value
}

const getMonthGridDays = (monthStart) => {
  const gridStart = getWeekStart(monthStart)

  return Array.from({ length: 42 }, (_, index) => {
    const date = new Date(gridStart)
    date.setDate(gridStart.getDate() + index)
    return date
  })
}

const getAppointmentQueryParams = (rangeStart, rangeEnd, statusFilter) => ({
  fromDate: formatDateInput(rangeStart),
  toDate: formatDateInput(rangeEnd),
  ...(statusFilter !== 'all' ? { status: statusFilter } : {}),
})

const AppointmentsPage = () => {
  const { user } = useAuth()
  const [searchParams, setSearchParams] = useSearchParams()
  const canEditAppointments = ['ADMIN', 'RECEPTIONIST', 'CUSTOMER'].includes(user?.role)
  const canCreateAppointments = ['ADMIN', 'RECEPTIONIST', 'CUSTOMER'].includes(user?.role)
  const canCancelAppointments = ['ADMIN', 'RECEPTIONIST', 'CUSTOMER'].includes(user?.role)
  const canViewQueue = ['ADMIN', 'RECEPTIONIST', 'DOCTOR'].includes(user?.role)
  const canCheckInAppointments = ['ADMIN', 'RECEPTIONIST'].includes(user?.role)
  const canManageOwnSchedule = user?.role === 'DOCTOR'
  const isCustomer = user?.role === 'CUSTOMER'
  const [appointments, setAppointments] = useState([])
  const [queueToday, setQueueToday] = useState([])
  const [patients, setPatients] = useState([])
  const [doctors, setDoctors] = useState([])
  const [doctorSchedules, setDoctorSchedules] = useState([])
  const [workShifts, setWorkShifts] = useState([])
  const [weekStart, setWeekStart] = useState(getWeekStart(new Date()))
  const [calendarMode, setCalendarMode] = useState('week')
  const [searchTerm, setSearchTerm] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [isLoading, setIsLoading] = useState(true)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isScheduleSubmitting, setIsScheduleSubmitting] = useState(false)
  const [isDeleting, setIsDeleting] = useState(false)
  const [error, setError] = useState('')
  const [formError, setFormError] = useState('')
  const [deleteError, setDeleteError] = useState('')
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [modalMode, setModalMode] = useState('create')
  const [selectedAppointment, setSelectedAppointment] = useState(null)
  const [appointmentToDelete, setAppointmentToDelete] = useState(null)
  const [formData, setFormData] = useState(initialAppointmentForm)
  const [scheduleForm, setScheduleForm] = useState(initialScheduleForm)
  const [hasOpenedQueryModal, setHasOpenedQueryModal] = useState(false)

  useEffect(() => {
    let isMounted = true

    const fetchData = async () => {
      try {
        const rangeStart = calendarMode === 'month' ? getMonthStart(weekStart) : weekStart
        const rangeEnd = calendarMode === 'month' ? getMonthEnd(weekStart) : getWeekEnd(weekStart)
        const scheduleRequests =
          calendarMode === 'month'
            ? [getDoctorSchedules({ month: String(rangeStart.getMonth() + 1), year: String(rangeStart.getFullYear()) })]
            : getMonthYearPairsForWeek(weekStart).map((params) => getDoctorSchedules(params))
        const [appointmentData, patientData, doctorData, queueData, scheduleData, shiftData] = await Promise.all([
          getAppointments(getAppointmentQueryParams(rangeStart, rangeEnd, statusFilter)),
          isCustomer ? Promise.resolve([]) : getPatients(),
          getDoctors(),
          canViewQueue ? getAppointmentQueueToday() : Promise.resolve([]),
          Promise.all(scheduleRequests).then((items) => items.flat()),
          canManageOwnSchedule ? getWorkShifts() : Promise.resolve([]),
        ])

        if (isMounted) {
          setAppointments(appointmentData)
          setPatients(patientData)
          setDoctors(doctorData)
          setQueueToday(queueData)
          setDoctorSchedules(scheduleData)
          const activeShiftData = shiftData.filter((shift) => shift.status !== 'INACTIVE')
          setWorkShifts(activeShiftData)
          setScheduleForm((current) => (current.workShiftId || !activeShiftData[0] ? current : { ...current, workShiftId: String(activeShiftData[0].id) }))
        }
      } catch (apiError) {
        if (isMounted) {
          setError(getApiErrorMessage(apiError, 'Không thể tải lịch hẹn.'))
        }
      } finally {
        if (isMounted) {
          setIsLoading(false)
        }
      }
    }

    fetchData()

    return () => {
      isMounted = false
    }
  }, [calendarMode, canManageOwnSchedule, canViewQueue, isCustomer, statusFilter, weekStart])

  const weekDays = useMemo(
    () =>
      Array.from({ length: 7 }, (_, index) => {
        const date = new Date(weekStart)
        date.setDate(weekStart.getDate() + index)
        return date
      }),
    [weekStart],
  )
  const monthStart = useMemo(() => getMonthStart(weekStart), [weekStart])
  const monthDays = useMemo(() => getMonthGridDays(monthStart), [monthStart])
  const activeWorkShifts = useMemo(() => workShifts.filter((shift) => shift.status !== 'INACTIVE'), [workShifts])
  const scheduleCalendarDays = calendarMode === 'month' ? monthDays : weekDays

  const filteredAppointments = useMemo(() => {
    const keyword = searchTerm.trim().toLowerCase()

    return appointments.filter((appointment) => {
      const values = [appointment.patient?.fullName, appointment.patient?.phone, appointment.doctor?.fullName]
      const matchesSearch = !keyword || values.some((value) => value?.toLowerCase().includes(keyword))
      return matchesSearch
    })
  }, [appointments, searchTerm])

  const refreshAppointments = async () => {
    const rangeStart = calendarMode === 'month' ? getMonthStart(weekStart) : weekStart
    const rangeEnd = calendarMode === 'month' ? getMonthEnd(weekStart) : getWeekEnd(weekStart)
    const scheduleRequests =
      calendarMode === 'month'
        ? [getDoctorSchedules({ month: String(rangeStart.getMonth() + 1), year: String(rangeStart.getFullYear()) })]
        : getMonthYearPairsForWeek(weekStart).map((params) => getDoctorSchedules(params))
    const [data, queueData, scheduleData] = await Promise.all([
      getAppointments(getAppointmentQueryParams(rangeStart, rangeEnd, statusFilter)),
      canViewQueue ? getAppointmentQueueToday() : Promise.resolve([]),
      Promise.all(scheduleRequests).then((items) => items.flat()),
    ])
    setAppointments(data)
    setQueueToday(queueData)
    setDoctorSchedules(scheduleData)
  }

  const handleCheckInAppointment = async (appointmentId) => {
    setError('')

    try {
      await checkInAppointment(appointmentId)
      await refreshAppointments()
    } catch (apiError) {
      setError(getApiErrorMessage(apiError, 'Không thể check-in bệnh nhân.'))
    }
  }

  const handleScheduleSubmit = async (event) => {
    event.preventDefault()
    setError('')

    if (!scheduleForm.workShiftId || !scheduleForm.workDate) {
      setError('Vui lòng chọn ca làm và ngày làm việc.')
      return
    }

    setIsScheduleSubmitting(true)

    try {
      await createDoctorSchedule({
        doctorId: user.doctorId,
        workShiftId: Number(scheduleForm.workShiftId),
        workDate: scheduleForm.workDate,
      })
      setScheduleForm((current) => ({ ...current, workDate: '' }))
      await refreshAppointments()
    } catch (apiError) {
      setError(getApiErrorMessage(apiError, 'Không thể đăng ký lịch làm.'))
    } finally {
      setIsScheduleSubmitting(false)
    }
  }

  const openCreateModal = useCallback((defaults = {}) => {
    setModalMode('create')
    setSelectedAppointment(null)
    setFormData({ ...initialAppointmentForm, ...defaults })
    setFormError('')
    setIsModalOpen(true)
  }, [])

  useEffect(() => {
    if (isLoading || hasOpenedQueryModal || !canCreateAppointments || searchParams.get('action') !== 'create') return

    const patientId = searchParams.get('patientId') || ''
    const doctorId = searchParams.get('doctorId') || ''
    const appointmentDate = searchParams.get('date') || ''
    const timeoutId = window.setTimeout(() => {
      openCreateModal({ patientId, doctorId, appointmentDate })
      setHasOpenedQueryModal(true)
      setSearchParams({}, { replace: true })
    }, 0)

    return () => window.clearTimeout(timeoutId)
  }, [canCreateAppointments, hasOpenedQueryModal, isLoading, openCreateModal, searchParams, setSearchParams])

  const openEditModal = (appointment) => {
    const start = new Date(appointment.scheduledAt)
    const end = addMinutes(start, appointment.durationMinutes || 30)

    setModalMode('edit')
    setSelectedAppointment(appointment)
    setFormData({
      patientId: String(appointment.patientId),
      doctorId: String(appointment.doctorId),
      appointmentDate: formatDateInput(start),
      startTime: formatTimeInput(start),
      endTime: formatTimeInput(end),
      reason: appointment.reason || '',
      status: appointment.status || 'SCHEDULED',
      notes: appointment.notes || '',
    })
    setFormError('')
    setIsModalOpen(true)
  }

  const closeAppointmentModal = () => {
    if (isSubmitting) return

    setIsModalOpen(false)
    setFormError('')
  }

  const handleFormChange = (event) => {
    const { name, value } = event.target
    setFormData((current) => ({ ...current, [name]: value }))
  }

  const handleSubmitAppointment = async (event) => {
    event.preventDefault()
    setFormError('')

    if ((!isCustomer && !formData.patientId) || !formData.doctorId || !formData.appointmentDate || !formData.startTime || !formData.endTime) {
      setFormError(isCustomer ? 'Vui lòng nhập đầy đủ bác sĩ, ngày và giờ hẹn.' : 'Vui lòng nhập đầy đủ bệnh nhân, bác sĩ, ngày và giờ hẹn.')
      return
    }

    if (new Date(`${formData.appointmentDate}T${formData.endTime}:00`) <= new Date(`${formData.appointmentDate}T${formData.startTime}:00`)) {
      setFormError('Giờ kết thúc phải sau giờ bắt đầu.')
      return
    }

    setIsSubmitting(true)

    const payload = {
      ...(!isCustomer ? { patientId: Number(formData.patientId) } : {}),
      doctorId: Number(formData.doctorId),
      appointmentDate: formData.appointmentDate,
      startTime: formData.startTime,
      endTime: formData.endTime,
      reason: formData.reason.trim() || undefined,
      status: formData.status,
      notes: formData.notes.trim() || undefined,
    }

    try {
      if (modalMode === 'edit' && selectedAppointment) {
        await updateAppointment(selectedAppointment.id, payload)
      } else {
        await createAppointment(payload)
      }

      await refreshAppointments()
      setIsModalOpen(false)
      setSelectedAppointment(null)
      setFormData(initialAppointmentForm)
    } catch (apiError) {
      setFormError(getApiErrorMessage(apiError, 'Không thể lưu lịch hẹn.'))
    } finally {
      setIsSubmitting(false)
    }
  }

  const openDeleteModal = (appointment) => {
    setAppointmentToDelete(appointment)
    setDeleteError('')
  }

  const closeDeleteModal = () => {
    if (isDeleting) return

    setAppointmentToDelete(null)
    setDeleteError('')
  }

  const handleDeleteAppointment = async () => {
    if (!appointmentToDelete) return

    setDeleteError('')
    setIsDeleting(true)

    try {
      if (isCustomer) {
        await cancelAppointment(appointmentToDelete.id)
      } else {
        await deleteAppointment(appointmentToDelete.id)
      }
      await refreshAppointments()
      setAppointmentToDelete(null)
    } catch (apiError) {
      setDeleteError(getApiErrorMessage(apiError, 'Không thể hủy lịch hẹn.'))
    } finally {
      setIsDeleting(false)
    }
  }

  const getAppointmentsForSlot = (day, hour) =>
    filteredAppointments.filter((appointment) => {
      const date = new Date(appointment.scheduledAt)
      return date.toDateString() === day.toDateString() && date.getHours() === hour
    })

  const getAppointmentsForDay = (day) => filteredAppointments.filter((appointment) => isSameDate(appointment.scheduledAt, day))

  const getSchedulesForDay = (day) => doctorSchedules.filter((schedule) => schedule.status !== 'CANCELLED' && isSameDate(schedule.workDate, day))

  const goToPreviousRange = () => {
    setWeekStart((current) => {
      if (calendarMode === 'month') {
        return new Date(current.getFullYear(), current.getMonth() - 1, 1)
      }

      return new Date(current.getFullYear(), current.getMonth(), current.getDate() - 7)
    })
  }

  const goToNextRange = () => {
    setWeekStart((current) => {
      if (calendarMode === 'month') {
        return new Date(current.getFullYear(), current.getMonth() + 1, 1)
      }

      return new Date(current.getFullYear(), current.getMonth(), current.getDate() + 7)
    })
  }

  return (
    <PageShell>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold">{isCustomer ? 'Lịch hẹn của tôi' : 'Quản lý Lịch hẹn'}</h1>
        {canCreateAppointments && (
          <button className="px-6 py-2.5 bg-primary text-white rounded-xl font-bold shadow-lg hover:bg-primary-hover active:scale-95 transition-all flex items-center gap-2" type="button" onClick={openCreateModal}>
            <span className="material-symbols-outlined">add_circle</span>
            {isCustomer ? 'Đặt lịch hẹn' : 'Đặt lịch mới'}
          </button>
        )}
      </div>

      {canViewQueue && (
        <div className="mb-6 rounded-2xl border border-border-base bg-bg-card shadow-sm overflow-hidden">
          <div className="flex flex-col gap-2 border-b border-border-base px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-lg font-bold text-text-primary">Hàng chờ hôm nay</h2>
              <p className="text-sm text-text-secondary">Danh sách bệnh nhân đã đặt lịch hoặc đã check-in trong ngày.</p>
            </div>
            <span className="w-fit rounded-full bg-primary-light px-3 py-1 text-xs font-bold text-primary">{queueToday.length} lượt</span>
          </div>
          {queueToday.length === 0 ? (
            <div className="px-5 py-5 text-sm text-text-secondary">Chưa có bệnh nhân trong hàng chờ hôm nay.</div>
          ) : (
            <div className="grid grid-cols-1 gap-3 p-4 md:grid-cols-2 xl:grid-cols-3">
              {queueToday.map((appointment) => (
                <div key={appointment.id} className="flex items-center gap-3 rounded-xl border border-border-base bg-surface-container-low p-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary text-sm font-black text-white">
                    {appointment.queueNumber}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-bold text-text-primary">{appointment.patient?.fullName || 'Bệnh nhân'}</p>
                    <p className="truncate text-xs text-text-secondary">
                      {new Intl.DateTimeFormat('vi-VN', { hour: '2-digit', minute: '2-digit' }).format(new Date(appointment.scheduledAt))} • {appointment.doctor?.fullName || 'Bác sĩ'}
                    </p>
                  </div>
                  <span className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-bold ${appointment.status === 'CONFIRMED' ? 'bg-green-100 text-success' : 'bg-orange-100 text-warning'}`}>
                    {appointment.queueStatus}
                  </span>
                  {canCheckInAppointments && appointment.status === 'SCHEDULED' && (
                    <button
                      className="shrink-0 rounded-lg bg-primary px-2.5 py-1 text-[11px] font-bold text-white hover:bg-primary-hover"
                      type="button"
                      onClick={() => handleCheckInAppointment(appointment.id)}
                    >
                      Check-in
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {canManageOwnSchedule && (
        <div className="mb-6 grid grid-cols-1 gap-4 xl:grid-cols-3">
          <form className="rounded-2xl border border-border-base bg-bg-card p-5 shadow-sm xl:col-span-1" onSubmit={handleScheduleSubmit}>
            <h2 className="text-lg font-bold text-text-primary">Đăng ký lịch làm</h2>
            <div className="mt-4 space-y-3">
              <select
                className="h-11 w-full rounded-xl border border-border-input bg-white px-3 text-sm"
                value={scheduleForm.workShiftId}
                onChange={(event) => setScheduleForm((current) => ({ ...current, workShiftId: event.target.value }))}
              >
                <option value="">Chọn ca làm</option>
                {activeWorkShifts.map((shift) => (
                  <option key={shift.id} value={shift.id}>
                    {shift.name} ({shift.startTime} - {shift.endTime})
                  </option>
                ))}
              </select>
              <input
                className="h-11 w-full rounded-xl border border-border-input px-3 text-sm"
                type="date"
                value={scheduleForm.workDate}
                onChange={(event) => setScheduleForm((current) => ({ ...current, workDate: event.target.value }))}
              />
              <button className="w-full rounded-xl bg-primary px-4 py-2.5 font-bold text-white" disabled={isScheduleSubmitting} type="submit">
                {isScheduleSubmitting ? 'Đang lưu...' : 'Đăng ký ca'}
              </button>
            </div>
          </form>
          <div className="rounded-2xl border border-border-base bg-bg-card shadow-sm xl:col-span-2">
            <div className="border-b border-border-base px-5 py-4">
              <h2 className="text-lg font-bold text-text-primary">Lịch làm của tôi</h2>
            </div>
            <div className="grid grid-cols-1 gap-3 p-4 md:grid-cols-2">
              {doctorSchedules.slice(0, 8).map((schedule) => (
                <div key={schedule.id} className="rounded-xl border border-border-base bg-surface-container-low p-3 text-sm">
                  <p className="font-bold text-text-primary">{formatDate(schedule.workDate)}</p>
                  <p className="mt-1 text-text-secondary">
                    {schedule.workShift?.name} • {schedule.workShift?.startTime} - {schedule.workShift?.endTime}
                  </p>
                  <span className="mt-2 inline-flex rounded-full bg-primary-light px-2.5 py-1 text-[11px] font-bold text-primary">
                    {schedule.status === 'CANCELLED' ? 'Đã hủy' : schedule.status === 'COMPLETED' ? 'Hoàn thành' : 'Đã đăng ký'}
                  </span>
                </div>
              ))}
              {doctorSchedules.length === 0 && <div className="text-sm text-text-secondary">Chưa có lịch làm.</div>}
            </div>
          </div>
        </div>
      )}

      <div className="mb-6 overflow-hidden rounded-2xl border border-border-base bg-bg-card shadow-sm">
        <div className="border-b border-border-base bg-surface-container-low px-5 py-4">
          <h2 className="text-lg font-bold text-text-primary">Lịch ca làm bác sĩ</h2>
        </div>
        {isLoading ? (
          <div className="p-6 text-center text-text-secondary">Đang tải lịch ca làm...</div>
        ) : (
          <div className="overflow-x-auto">
            <div className={`grid min-w-[920px] ${calendarMode === 'month' ? 'grid-cols-7' : 'grid-cols-7'} border-b border-border-base bg-surface-container-low`}>
              {(calendarMode === 'month' ? ['Thứ 2', 'Thứ 3', 'Thứ 4', 'Thứ 5', 'Thứ 6', 'Thứ 7', 'CN'] : weekDays.map((day) => new Intl.DateTimeFormat('vi-VN', { weekday: 'short', day: '2-digit', month: '2-digit' }).format(day))).map((label) => (
                <div key={label} className="border-r border-border-base px-3 py-3 text-center text-xs font-bold uppercase text-text-muted last:border-r-0">
                  {label}
                </div>
              ))}
            </div>
            <div className="grid min-w-[920px] grid-cols-7">
              {scheduleCalendarDays.map((day) => {
                const daySchedules = getSchedulesForDay(day)
                const isOutsideMonth = calendarMode === 'month' && day.getMonth() !== monthStart.getMonth()

                return (
                  <div key={day.toISOString()} className={`min-h-[140px] border-b border-r border-border-base p-2 last:border-r-0 ${isOutsideMonth ? 'bg-surface-container-low/60' : 'bg-white'}`}>
                    {calendarMode === 'month' && (
                      <div className="mb-2 flex items-center justify-between">
                        <span className={`text-sm font-black ${isSameDate(day, new Date()) ? 'rounded-full bg-primary px-2 py-0.5 text-white' : 'text-text-primary'}`}>{day.getDate()}</span>
                        {daySchedules.length > 0 && <span className="text-[10px] font-bold text-text-muted">{daySchedules.length} ca</span>}
                      </div>
                    )}
                    <div className="space-y-1">
                      {daySchedules.slice(0, calendarMode === 'month' ? 4 : 6).map((schedule) => (
                        <div key={schedule.id} className="rounded-lg border border-primary/20 bg-primary-light px-2 py-1 text-[10px] leading-tight text-primary">
                          <p className="truncate font-black">{schedule.workShift?.name || 'Ca làm'}</p>
                          <p className="truncate font-bold">{schedule.doctor?.fullName || 'Bác sĩ'}</p>
                          <p className="truncate text-[9px] font-medium text-primary/80">
                            {schedule.workShift?.startTime} - {schedule.workShift?.endTime}
                          </p>
                        </div>
                      ))}
                      {daySchedules.length === 0 && <p className="py-4 text-center text-xs text-text-muted">Không có ca làm</p>}
                      {daySchedules.length > (calendarMode === 'month' ? 4 : 6) && (
                        <div className="text-[10px] font-bold text-primary">+{daySchedules.length - (calendarMode === 'month' ? 4 : 6)} ca khác</div>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        )}
      </div>

      <div className="bg-bg-card rounded-2xl border border-border-base shadow-sm overflow-hidden min-h-[600px] flex flex-col">
        {error && <div className="px-6 py-3 border-b border-border-base bg-red-50 text-error text-sm font-bold">{error}</div>}
        <div className="p-4 border-b border-border-base bg-surface-container-low flex flex-col gap-4">
          <h2 className="text-lg font-bold text-text-primary">Lịch đặt khám</h2>
          <div className="flex justify-between items-center">
            <div className="flex gap-4 items-center">
              <span className="font-bold text-primary">{calendarMode === 'month' ? formatMonthLabel(monthStart) : formatWeekLabel(weekStart)}</span>
              <div className="flex items-center bg-surface-container p-1 rounded-xl">
                <button
                  className={`px-4 py-1 text-sm rounded-lg ${calendarMode === 'week' ? 'font-bold bg-white shadow-sm text-primary' : 'font-medium text-text-secondary'}`}
                  type="button"
                  onClick={() => setCalendarMode('week')}
                >
                  Tuần
                </button>
                <button
                  className={`px-4 py-1 text-sm rounded-lg ${calendarMode === 'month' ? 'font-bold bg-white shadow-sm text-primary' : 'font-medium text-text-secondary'}`}
                  type="button"
                  onClick={() => setCalendarMode('month')}
                >
                  Tháng
                </button>
              </div>
            </div>
            <div className="flex gap-2">
              <button
                className="p-2 hover:bg-surface-container rounded-lg border border-border-base"
                type="button"
                onClick={goToPreviousRange}
              >
                <span className="material-symbols-outlined text-sm">chevron_left</span>
              </button>
              <button
                className="p-2 hover:bg-surface-container rounded-lg border border-border-base"
                type="button"
                onClick={goToNextRange}
              >
                <span className="material-symbols-outlined text-sm">chevron_right</span>
              </button>
            </div>
          </div>
          <div className="flex flex-col lg:flex-row gap-3 lg:items-center justify-between">
            <div className="relative min-w-[280px]">
              <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-text-muted text-[20px]">search</span>
              <input
                className="w-full h-11 pl-10 pr-4 bg-white border border-border-input rounded-xl text-sm"
                placeholder={isCustomer ? 'Tìm theo bác sĩ hoặc nội dung hẹn...' : 'Bệnh nhân, bác sĩ, SĐT...'}
                type="text"
                value={searchTerm}
                onChange={(event) => setSearchTerm(event.target.value)}
              />
            </div>
            <div className="flex items-center gap-2 bg-surface-container p-1 rounded-xl w-fit">
              {statusOptions.map((option) => (
                <button
                  key={option.value}
                  className={`px-4 py-1.5 text-sm rounded-lg ${statusFilter === option.value ? 'font-bold bg-white shadow-sm text-primary' : 'font-medium text-text-secondary'}`}
                  type="button"
                  onClick={() => setStatusFilter(option.value)}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {isLoading && <div className="p-8 text-center text-text-secondary">Đang tải lịch hẹn...</div>}

        {!isLoading && filteredAppointments.length === 0 && (
          <div className="p-8 text-center text-text-secondary border-b border-border-base">Không có lịch hẹn phù hợp.</div>
        )}

        {!isLoading && calendarMode === 'month' && (
          <div className="flex-1 overflow-x-auto">
            <div className="grid min-w-[920px] grid-cols-7 border-b border-border-base bg-surface-container-low">
              {['Thứ 2', 'Thứ 3', 'Thứ 4', 'Thứ 5', 'Thứ 6', 'Thứ 7', 'CN'].map((label) => (
                <div key={label} className="border-r border-border-base px-3 py-3 text-center text-xs font-bold uppercase text-text-muted last:border-r-0">
                  {label}
                </div>
              ))}
            </div>
            <div className="grid min-w-[920px] grid-cols-7">
              {monthDays.map((day) => {
                const dayAppointments = getAppointmentsForDay(day)
                const isOutsideMonth = day.getMonth() !== monthStart.getMonth()

                return (
                  <div
                    key={day.toISOString()}
                    className={`min-h-[150px] border-b border-r border-border-base p-2 last:border-r-0 ${isOutsideMonth ? 'bg-surface-container-low/60 text-text-muted' : 'bg-white'}`}
                    role={canCreateAppointments ? 'button' : undefined}
                    tabIndex={canCreateAppointments ? 0 : undefined}
                    onClick={() => {
                      if (canCreateAppointments) {
                        openCreateModal({ appointmentDate: formatDateInput(day) })
                      }
                    }}
                    onKeyDown={(event) => {
                      if (canCreateAppointments && (event.key === 'Enter' || event.key === ' ')) {
                        event.preventDefault()
                        openCreateModal({ appointmentDate: formatDateInput(day) })
                      }
                    }}
                  >
                    <div className="mb-2 flex items-center justify-between">
                      <span className={`text-sm font-black ${isSameDate(day, new Date()) ? 'rounded-full bg-primary px-2 py-0.5 text-white' : 'text-text-primary'}`}>{day.getDate()}</span>
                      {dayAppointments.length > 0 && (
                        <span className="text-[10px] font-bold text-text-muted">{dayAppointments.length} hẹn</span>
                      )}
                    </div>
                    <div className="space-y-1">
                      {dayAppointments.slice(0, 3).map((appointment) => (
                        <button
                          key={appointment.id}
                          className={`w-full rounded-lg border-l-4 px-2 py-1 text-left text-[10px] shadow-sm ${getStatusClassName(appointment.status)}`}
                          type="button"
                          onClick={(event) => {
                            event.stopPropagation()
                            if (canEditAppointments && appointment.status !== 'COMPLETED' && appointment.status !== 'CANCELLED') {
                              openEditModal(appointment)
                            }
                          }}
                        >
                          <p className="truncate font-bold">{new Intl.DateTimeFormat('vi-VN', { hour: '2-digit', minute: '2-digit' }).format(new Date(appointment.scheduledAt))} • {appointment.patient?.fullName || 'Bệnh nhân'}</p>
                          <p className="truncate">{appointment.doctor?.fullName || 'Bác sĩ'}</p>
                        </button>
                      ))}
                      {dayAppointments.length > 3 && <div className="text-[10px] font-bold text-text-secondary">+{dayAppointments.length - 3} lịch hẹn khác</div>}
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        )}

        {!isLoading && calendarMode === 'week' && (
          <div className="flex-1 grid grid-cols-8 divide-x divide-border-base overflow-x-auto">
            <div className="col-span-1 bg-surface-container-low/50 min-w-[96px]">
              <div className="h-12 border-b border-border-base p-2 text-center text-[10px] font-bold text-text-muted">Giờ</div>
              {hours.map((hour) => (
                <div key={hour} className="h-24 border-b border-border-base p-2 text-center text-[10px] font-bold text-text-muted">
                  {formatHour(hour)}
                </div>
              ))}
            </div>
            {weekDays.map((day) => (
              <div key={day.toISOString()} className="col-span-1 relative divide-y divide-border-base min-w-[140px]">
                <div className="h-12 p-2 text-center">
                  <p className="text-[10px] font-bold text-text-muted uppercase">{new Intl.DateTimeFormat('vi-VN', { weekday: 'short' }).format(day)}</p>
                  <p className="text-sm font-bold text-text-primary">{new Intl.DateTimeFormat('vi-VN', { day: '2-digit', month: '2-digit' }).format(day)}</p>
                </div>
                {hours.map((hour) => {
                  const slotAppointments = getAppointmentsForSlot(day, hour)

                  return (
                    <div key={`${day.toISOString()}-${hour}`} className="h-24 overflow-hidden p-2 relative">
                      {slotAppointments.map((appointment, index) => (
                        <div
                          key={appointment.id}
                          className={`absolute inset-x-1 p-2 rounded-lg border-l-4 shadow-sm text-[10px] z-10 cursor-pointer ${getStatusClassName(appointment.status)}`}
                          style={{ top: `${8 + index * 42}px` }}
                          onClick={() => {
                            if (canEditAppointments && appointment.status !== 'COMPLETED' && appointment.status !== 'CANCELLED') {
                              openEditModal(appointment)
                            }
                          }}
                        >
                          <div className="flex items-start justify-between gap-1">
                            <div className="min-w-0">
                              <p className="font-bold truncate">{appointment.patient?.fullName || 'Bệnh nhân'}</p>
                              <p className="truncate">{appointment.doctor?.fullName || 'Bác sĩ'}</p>
                              <p className="truncate">{formatStatus(appointment.status)}</p>
                            </div>
                            {canCancelAppointments && appointment.status !== 'COMPLETED' && appointment.status !== 'CANCELLED' && (
                              <button
                                className="text-text-muted hover:text-error"
                                type="button"
                                onClick={(event) => {
                                  event.stopPropagation()
                                  openDeleteModal(appointment)
                                }}
                              >
                                <span className="material-symbols-outlined text-[16px]">close</span>
                              </button>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )
                })}
              </div>
            ))}
          </div>
        )}
      </div>

      {isModalOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/40 p-6">
          <div className="w-full max-w-2xl bg-bg-card rounded-2xl border border-border-base shadow-2xl overflow-hidden animate-fade-in">
            <div className="px-6 py-4 border-b border-border-base flex items-center justify-between">
              <div>
                <h3 className="text-xl font-bold text-text-primary">{modalMode === 'edit' ? 'Chỉnh sửa lịch hẹn' : 'Đặt lịch mới'}</h3>
                <p className="text-sm text-text-secondary mt-1">{isCustomer ? 'Chọn bác sĩ và thời gian hẹn phù hợp.' : 'Chọn bệnh nhân, bác sĩ và thời gian hẹn.'}</p>
              </div>
              <button className="p-2 text-text-muted hover:text-primary transition-colors" type="button" onClick={closeAppointmentModal}>
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>

            <form className="p-6 space-y-6" onSubmit={handleSubmitAppointment}>
              {formError && <div className="px-4 py-3 rounded-xl bg-red-50 text-error text-sm font-bold">{formError}</div>}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {!isCustomer && (
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-text-secondary uppercase" htmlFor="patientId">
                      Bệnh nhân
                    </label>
                    <select id="patientId" name="patientId" className="w-full h-11 rounded-xl border border-border-input px-4 text-sm focus:ring-primary/20 bg-white" value={formData.patientId} onChange={handleFormChange} required>
                      <option value="">Chọn bệnh nhân</option>
                      {patients.map((patient) => (
                        <option key={patient.id} value={patient.id}>
                          {patient.fullName} - {patient.phone}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
                <div className="space-y-2">
                  <label className="text-xs font-bold text-text-secondary uppercase" htmlFor="doctorId">
                    Bác sĩ
                  </label>
                  <select id="doctorId" name="doctorId" className="w-full h-11 rounded-xl border border-border-input px-4 text-sm focus:ring-primary/20 bg-white" value={formData.doctorId} onChange={handleFormChange} required>
                    <option value="">Chọn bác sĩ</option>
                    {doctors.map((doctor) => (
                      <option key={doctor.id} value={doctor.id}>
                        {doctor.fullName} - {doctor.specialty}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-bold text-text-secondary uppercase" htmlFor="appointmentDate">
                    Ngày hẹn
                  </label>
                  <input id="appointmentDate" name="appointmentDate" className="w-full h-11 rounded-xl border border-border-input px-4 text-sm focus:ring-primary/20" type="date" value={formData.appointmentDate} onChange={handleFormChange} required />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-text-secondary uppercase" htmlFor="startTime">
                      Bắt đầu
                    </label>
                    <input id="startTime" name="startTime" className="w-full h-11 rounded-xl border border-border-input px-4 text-sm focus:ring-primary/20" type="time" value={formData.startTime} onChange={handleFormChange} required />
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-text-secondary uppercase" htmlFor="endTime">
                      Kết thúc
                    </label>
                    <input id="endTime" name="endTime" className="w-full h-11 rounded-xl border border-border-input px-4 text-sm focus:ring-primary/20" type="time" value={formData.endTime} onChange={handleFormChange} required />
                  </div>
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-bold text-text-secondary uppercase" htmlFor="reason">
                    Lý do
                  </label>
                  <input id="reason" name="reason" className="w-full h-11 rounded-xl border border-border-input px-4 text-sm focus:ring-primary/20" value={formData.reason} onChange={handleFormChange} />
                </div>
                {!isCustomer && (
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-text-secondary uppercase" htmlFor="status">
                      Trạng thái
                    </label>
                    <select id="status" name="status" className="w-full h-11 rounded-xl border border-border-input px-4 text-sm focus:ring-primary/20 bg-white" value={formData.status} onChange={handleFormChange}>
                      <option value="SCHEDULED">Chờ xử lý</option>
                      <option value="CONFIRMED">Đã xác nhận</option>
                      <option value="COMPLETED">Hoàn thành</option>
                      <option value="CANCELLED">Đã hủy</option>
                    </select>
                  </div>
                )}
                <div className="md:col-span-2 space-y-2">
                  <label className="text-xs font-bold text-text-secondary uppercase" htmlFor="notes">
                    Ghi chú
                  </label>
                  <textarea id="notes" name="notes" className="w-full min-h-24 rounded-xl border border-border-input px-4 py-3 text-sm focus:ring-primary/20" value={formData.notes} onChange={handleFormChange}></textarea>
                </div>
              </div>
              <div className="flex items-center justify-end gap-3 pt-2">
                <button className="px-5 py-2.5 rounded-xl border border-border-base text-text-secondary font-bold hover:bg-surface-container transition-colors" type="button" onClick={closeAppointmentModal} disabled={isSubmitting}>
                  Hủy
                </button>
                <button className="px-6 py-2.5 bg-primary text-white rounded-xl font-bold shadow-lg hover:bg-primary-hover active:scale-95 transition-all" type="submit" disabled={isSubmitting}>
                  {isSubmitting ? 'Đang lưu...' : 'Lưu lịch hẹn'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {appointmentToDelete && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/40 p-6">
          <div className="w-full max-w-md bg-bg-card rounded-2xl border border-border-base shadow-2xl overflow-hidden animate-fade-in">
            <div className="px-6 py-4 border-b border-border-base">
              <h3 className="text-xl font-bold text-text-primary">Hủy lịch hẹn</h3>
              <p className="text-sm text-text-secondary mt-1">{isCustomer ? 'Bạn có chắc chắn muốn hủy lịch hẹn này?' : 'Bạn có chắc chắn muốn hủy/xóa lịch hẹn này?'}</p>
            </div>
            <div className="p-6 space-y-5">
              {deleteError && <div className="px-4 py-3 rounded-xl bg-red-50 text-error text-sm font-bold">{deleteError}</div>}
              <div className="rounded-xl bg-surface-container-low p-4">
                <p className="font-bold text-text-primary">{appointmentToDelete.patient?.fullName || 'Bệnh nhân'}</p>
                <p className="text-sm text-text-secondary mt-1">{appointmentToDelete.doctor?.fullName || 'Bác sĩ'} • {formatStatus(appointmentToDelete.status)}</p>
              </div>
              <div className="flex items-center justify-end gap-3">
                <button className="px-5 py-2.5 rounded-xl border border-border-base text-text-secondary font-bold hover:bg-surface-container transition-colors" type="button" onClick={closeDeleteModal} disabled={isDeleting}>
                  Hủy
                </button>
                <button className="px-6 py-2.5 bg-error text-white rounded-xl font-bold shadow-lg active:scale-95 transition-all" type="button" onClick={handleDeleteAppointment} disabled={isDeleting}>
                  {isDeleting ? 'Đang xử lý...' : isCustomer ? 'Hủy lịch' : 'Xóa'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </PageShell>
  )
}

export default AppointmentsPage
