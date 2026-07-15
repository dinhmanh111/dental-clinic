import { prisma } from '../../lib/prisma.js'
import { ApiError } from '../../utils/ApiError.js'
import { asyncHandler } from '../../utils/asyncHandler.js'
import { createAppointmentSchema, updateAppointmentSchema } from './appointments.validation.js'

const startOfDay = (date) => {
  const value = new Date(date)
  value.setHours(0, 0, 0, 0)
  return value
}

const endOfDay = (date) => {
  const value = new Date(date)
  value.setHours(23, 59, 59, 999)
  return value
}

const isSameDay = (left, right) => {
  const leftDate = new Date(left)
  const rightDate = new Date(right)

  return leftDate.getFullYear() === rightDate.getFullYear() && leftDate.getMonth() === rightDate.getMonth() && leftDate.getDate() === rightDate.getDate()
}

const toMinutes = (date) => date.getHours() * 60 + date.getMinutes()

const timeStringToMinutes = (value) => {
  const [hour, minute] = value.split(':').map(Number)
  return hour * 60 + minute
}

const minutesToTimeString = (minutes) => {
  const hour = Math.floor(minutes / 60)
  const minute = minutes % 60
  return `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`
}

const formatInterval = ({ start, end }) => `${minutesToTimeString(start)}-${minutesToTimeString(end)}`

const ensureNoHoliday = async ({ doctorId, scheduledAt }) => {
  if (!doctorId || !scheduledAt) return

  const holiday = await prisma.holiday.findFirst({
    where: {
      status: 'ACTIVE',
      date: {
        gte: startOfDay(scheduledAt),
        lte: endOfDay(scheduledAt),
      },
      OR: [{ scope: 'CLINIC' }, { scope: 'DOCTOR', doctorId }],
    },
  })

  if (holiday) {
    throw new ApiError(409, 'Không thể đặt lịch vào ngày nghỉ')
  }
}

const findMatchingDoctorSchedule = async ({ doctorId, scheduledAt, durationMinutes }) => {
  if (!doctorId || !scheduledAt || !durationMinutes) return null

  const appointmentStart = toMinutes(new Date(scheduledAt))
  const appointmentEnd = appointmentStart + Number(durationMinutes)
  const schedules = await prisma.doctorSchedule.findMany({
    where: {
      doctorId,
      workDate: {
        gte: startOfDay(scheduledAt),
        lte: endOfDay(scheduledAt),
      },
      status: { not: 'CANCELLED' },
    },
    include: { workShift: true },
  })

  return schedules.find((schedule) => {
    const shiftStart = timeStringToMinutes(schedule.workShift.startTime)
    const shiftEnd = timeStringToMinutes(schedule.workShift.endTime)
    return appointmentStart >= shiftStart && appointmentEnd <= shiftEnd
  })
}

const ensureDoctorHasWorkingShift = async ({ doctorId, scheduledAt, durationMinutes }) => {
  const matchedSchedule = await findMatchingDoctorSchedule({ doctorId, scheduledAt, durationMinutes })
  if (!matchedSchedule) {
    throw new ApiError(409, 'Bác sĩ chưa có ca làm phù hợp với thời gian hẹn này')
  }

  return matchedSchedule
}

const getAvailableIntervals = ({ shiftStart, shiftEnd, bookedIntervals, durationMinutes }) => {
  const freeIntervals = []
  let cursor = shiftStart

  bookedIntervals.forEach((interval) => {
    if (interval.start > cursor) {
      freeIntervals.push({ start: cursor, end: interval.start })
    }

    cursor = Math.max(cursor, interval.end)
  })

  if (cursor < shiftEnd) {
    freeIntervals.push({ start: cursor, end: shiftEnd })
  }

  return freeIntervals.filter((interval) => interval.end - interval.start >= Number(durationMinutes))
}

const buildOverlapMessage = ({ overlappingIntervals, availableIntervals, schedule }) => {
  const bookedText = overlappingIntervals.map(formatInterval).join(', ')
  const availableText = availableIntervals.map(formatInterval).join(', ')
  const shiftName = schedule.workShift?.name || 'ca này'

  if (availableIntervals.length === 0) {
    return `Bác sĩ đã có lịch từ ${bookedText}. ${shiftName} không còn khung giờ trống phù hợp.`
  }

  return `Bác sĩ đã có lịch từ ${bookedText}. Trong ${shiftName}, chỉ còn trống: ${availableText}.`
}

const ensureNoDoctorAppointmentOverlap = async ({ appointmentId, doctorId, scheduledAt, durationMinutes }) => {
  if (!doctorId || !scheduledAt || !durationMinutes) return
  const matchedSchedule = await ensureDoctorHasWorkingShift({ doctorId, scheduledAt, durationMinutes })

  const appointmentStart = new Date(scheduledAt)
  const appointmentEnd = new Date(appointmentStart.getTime() + Number(durationMinutes) * 60000)
  const appointmentStartMinutes = toMinutes(appointmentStart)
  const appointmentEndMinutes = toMinutes(appointmentEnd)
  const shiftStart = timeStringToMinutes(matchedSchedule.workShift.startTime)
  const shiftEnd = timeStringToMinutes(matchedSchedule.workShift.endTime)
  const appointments = await prisma.appointment.findMany({
    where: {
      ...(appointmentId ? { id: { not: appointmentId } } : {}),
      doctorId,
      scheduledAt: {
        gte: startOfDay(scheduledAt),
        lte: endOfDay(scheduledAt),
      },
      status: { notIn: ['CANCELLED'] },
    },
    include: { patient: true },
    orderBy: { scheduledAt: 'asc' },
  })

  const bookedIntervals = appointments
    .map((appointment) => {
      const currentStart = toMinutes(new Date(appointment.scheduledAt))
      const currentEnd = currentStart + Number(appointment.durationMinutes || 30)

      return {
        start: Math.max(currentStart, shiftStart),
        end: Math.min(currentEnd, shiftEnd),
      }
    })
    .filter((interval) => interval.start < interval.end)

  const overlappingIntervals = appointments
    .filter((appointment) => {
      const currentStart = new Date(appointment.scheduledAt)
      const currentEnd = new Date(currentStart.getTime() + Number(appointment.durationMinutes || 30) * 60000)
      return appointmentStart < currentEnd && appointmentEnd > currentStart
    })
    .map((appointment) => {
      const currentStart = toMinutes(new Date(appointment.scheduledAt))
      return {
        start: currentStart,
        end: currentStart + Number(appointment.durationMinutes || 30),
      }
    })

  const exactDuplicate = appointments.some((appointment) => {
    const currentStart = new Date(appointment.scheduledAt)
    return currentStart.getTime() === appointmentStart.getTime() && Number(appointment.durationMinutes || 30) === Number(durationMinutes)
  })

  if (overlappingIntervals.length > 0) {
    const availableIntervals = getAvailableIntervals({
      shiftStart,
      shiftEnd,
      bookedIntervals,
      durationMinutes,
    })

    if (exactDuplicate) {
      throw new ApiError(409, `Khung giờ ${minutesToTimeString(appointmentStartMinutes)}-${minutesToTimeString(appointmentEndMinutes)} đã có lịch đặt. ${buildOverlapMessage({ overlappingIntervals, availableIntervals, schedule: matchedSchedule })}`)
    }

    throw new ApiError(409, buildOverlapMessage({ overlappingIntervals, availableIntervals, schedule: matchedSchedule }))
  }
}

const ensureAppointmentSlot = async ({ appointmentId, doctorId, scheduledAt, durationMinutes }) => {
  await ensureNoHoliday({ doctorId, scheduledAt })
  await ensureNoDoctorAppointmentOverlap({ appointmentId, doctorId, scheduledAt, durationMinutes })
}

const include = {
  patient: true,
  doctor: true,
}

const assertDoctorProfile = (req) => {
  if (req.user.role === 'DOCTOR' && !req.user.doctorId) {
    throw new ApiError(403, 'Tài khoản bác sĩ chưa được liên kết hồ sơ bác sĩ')
  }
}

const assertCustomerProfile = (req) => {
  if (req.user.role === 'CUSTOMER' && !req.user.patientId) {
    throw new ApiError(403, 'Tài khoản bệnh nhân chưa được liên kết hồ sơ bệnh nhân')
  }
}

const appointmentScopeWhere = (req) => {
  if (req.user.role === 'DOCTOR') return { doctorId: req.user.doctorId }
  if (req.user.role === 'CUSTOMER') return { patientId: req.user.patientId }
  return {}
}

export default {
  list: asyncHandler(async (req, res) => {
    assertDoctorProfile(req)
    assertCustomerProfile(req)
    const { doctorId, patientId, status, date, fromDate, toDate } = req.query
    const scheduledAt = {}

    if (date) {
      scheduledAt.gte = startOfDay(date)
      scheduledAt.lte = endOfDay(date)
    } else {
      if (fromDate) scheduledAt.gte = startOfDay(fromDate)
      if (toDate) scheduledAt.lte = endOfDay(toDate)
    }

    const data = await prisma.appointment.findMany({
      where: {
        ...appointmentScopeWhere(req),
        ...(doctorId && ['ADMIN', 'RECEPTIONIST'].includes(req.user.role) ? { doctorId: Number(doctorId) } : {}),
        ...(patientId && ['ADMIN', 'RECEPTIONIST'].includes(req.user.role) ? { patientId: Number(patientId) } : {}),
        ...(status ? { status } : {}),
        ...(Object.keys(scheduledAt).length > 0 ? { scheduledAt } : {}),
      },
      include,
      orderBy: { scheduledAt: 'asc' },
    })

    res.json({ data })
  }),
  getById: asyncHandler(async (req, res) => {
    assertDoctorProfile(req)
    assertCustomerProfile(req)

    const data = await prisma.appointment.findFirst({
      where: {
        id: Number(req.params.id),
        ...appointmentScopeWhere(req),
      },
      include,
    })

    if (!data) {
      throw new ApiError(404, 'Không tìm thấy lịch hẹn')
    }

    res.json({ data })
  }),
  queueToday: asyncHandler(async (req, res) => {
    assertDoctorProfile(req)

    const today = new Date()
    const appointments = await prisma.appointment.findMany({
      where: {
        ...appointmentScopeWhere(req),
        scheduledAt: {
          gte: startOfDay(today),
          lte: endOfDay(today),
        },
        status: { in: ['SCHEDULED', 'CONFIRMED'] },
      },
      include,
      orderBy: { scheduledAt: 'asc' },
    })

    const data = appointments.map((appointment, index) => ({
      ...appointment,
      queueNumber: index + 1,
      queueStatus: appointment.status === 'CONFIRMED' ? 'Đang chờ khám' : 'Chưa check-in',
    }))

    res.json({ data })
  }),
  create: asyncHandler(async (req, res) => {
    assertCustomerProfile(req)

    const payload = createAppointmentSchema.parse({
      ...req.body,
      ...(req.user.role === 'CUSTOMER' ? { patientId: req.user.patientId, status: 'SCHEDULED' } : {}),
    })
    await ensureAppointmentSlot(payload)

    const data = await prisma.appointment.create({
      data: payload,
      include,
    })

    res.status(201).json({ data })
  }),
  update: asyncHandler(async (req, res) => {
    const id = Number(req.params.id)
    assertCustomerProfile(req)

    const current = await prisma.appointment.findFirst({
      where: {
        id,
        ...appointmentScopeWhere(req),
      },
    })

    if (!current) {
      throw new ApiError(404, 'Không tìm thấy lịch hẹn')
    }

    const payload = updateAppointmentSchema.parse({
      ...req.body,
      ...(req.user.role === 'CUSTOMER' ? { patientId: current.patientId, status: current.status } : {}),
    })

    if (req.user.role === 'CUSTOMER' && ['COMPLETED', 'CANCELLED'].includes(current.status)) {
      throw new ApiError(409, 'Không thể đổi lịch hẹn đã hoàn thành hoặc đã hủy')
    }

    await ensureAppointmentSlot({
      appointmentId: id,
      doctorId: payload.doctorId || current.doctorId,
      scheduledAt: payload.scheduledAt || current.scheduledAt,
      durationMinutes: payload.durationMinutes || current.durationMinutes,
    })

    const data = await prisma.appointment.update({
      where: { id },
      data: payload,
      include,
    })

    res.json({ data })
  }),
  cancel: asyncHandler(async (req, res) => {
    assertCustomerProfile(req)

    const appointment = await prisma.appointment.findFirst({
      where: {
        id: Number(req.params.id),
        ...appointmentScopeWhere(req),
      },
    })

    if (!appointment) {
      throw new ApiError(404, 'Không tìm thấy lịch hẹn')
    }

    if (appointment.status === 'COMPLETED') {
      throw new ApiError(409, 'Không thể hủy lịch hẹn đã hoàn thành')
    }

    if (appointment.status === 'CANCELLED') {
      throw new ApiError(409, 'Lịch hẹn đã được hủy trước đó')
    }

    const data = await prisma.appointment.update({
      where: { id: Number(req.params.id) },
      data: { status: 'CANCELLED' },
      include,
    })

    res.json({ data })
  }),
  checkIn: asyncHandler(async (req, res) => {
    const appointment = await prisma.appointment.findUnique({
      where: { id: Number(req.params.id) },
      include: { patient: true, doctor: true },
    })

    if (!appointment) {
      throw new ApiError(404, 'Không tìm thấy lịch hẹn')
    }

    if (appointment.status === 'CANCELLED') {
      throw new ApiError(409, 'Không thể check-in lịch hẹn đã hủy')
    }

    if (['CONFIRMED', 'COMPLETED'].includes(appointment.status)) {
      throw new ApiError(409, 'Lịch hẹn đã được check-in trước đó')
    }

    if (!isSameDay(appointment.scheduledAt, new Date())) {
      throw new ApiError(409, 'Chỉ được check-in lịch hẹn trong ngày hôm nay.')
    }

    const duplicate = await prisma.appointment.findFirst({
      where: {
        id: { not: appointment.id },
        patientId: appointment.patientId,
        scheduledAt: {
          gte: startOfDay(appointment.scheduledAt),
          lte: endOfDay(appointment.scheduledAt),
        },
        status: { in: ['CONFIRMED', 'COMPLETED'] },
      },
    })

    if (duplicate) {
      throw new ApiError(409, 'Bệnh nhân đã check-in trong ngày')
    }

    const data = await prisma.appointment.update({
      where: { id: appointment.id },
      data: { status: 'CONFIRMED' },
      include,
    })

    res.json({ data })
  }),
  remove: asyncHandler(async (req, res) => {
    const data = await prisma.appointment.delete({
      where: { id: Number(req.params.id) },
      include,
    })

    res.json({ data })
  }),
}
