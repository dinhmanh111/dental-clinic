import { prisma } from '../../lib/prisma.js'
import { ApiError } from '../../utils/ApiError.js'
import { asyncHandler } from '../../utils/asyncHandler.js'
import { createDoctorScheduleSchema, updateDoctorScheduleSchema, upsertPatientDifficultySchema } from './doctor-schedules.validation.js'

const include = {
  doctor: true,
  workShift: true,
  difficulties: {
    include: {
      patient: true,
    },
  },
}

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

const combineDateAndTime = (date, time) => {
  const value = new Date(date)
  const [hour, minute] = time.split(':').map(Number)
  value.setHours(hour, minute, 0, 0)
  return value
}

const ensureNoHoliday = async ({ doctorId, workDate }) => {
  const holiday = await prisma.holiday.findFirst({
    where: {
      status: 'ACTIVE',
      date: {
        gte: startOfDay(workDate),
        lte: endOfDay(workDate),
      },
      OR: [{ scope: 'CLINIC' }, { scope: 'DOCTOR', doctorId }],
    },
  })

  if (holiday) {
    throw new ApiError(409, 'Không thể đăng ký lịch trực vào ngày nghỉ')
  }
}

const ensureNoAppointmentsInSchedule = async (schedule) => {
  const shiftStart = combineDateAndTime(schedule.workDate, schedule.workShift.startTime)
  const shiftEnd = combineDateAndTime(schedule.workDate, schedule.workShift.endTime)
  const appointmentCount = await prisma.appointment.count({
    where: {
      doctorId: schedule.doctorId,
      status: { not: 'CANCELLED' },
      scheduledAt: {
        gte: shiftStart,
        lt: shiftEnd,
      },
    },
  })

  if (appointmentCount > 0) {
    throw new ApiError(409, 'Không thể hủy lịch trực đã có lịch hẹn.')
  }
}

export const list = asyncHandler(async (req, res) => {
  const { doctorId, month, year, status } = req.query

  if (req.user.role === 'DOCTOR' && !req.user.doctorId) {
    throw new ApiError(403, 'Tài khoản bác sĩ chưa được liên kết hồ sơ bác sĩ')
  }

  const where = {
    ...(req.user.role === 'DOCTOR' ? { doctorId: req.user.doctorId } : doctorId ? { doctorId: Number(doctorId) } : {}),
    ...(status ? { status } : {}),
  }

  if (month && year) {
    const start = new Date(Number(year), Number(month) - 1, 1)
    const end = new Date(Number(year), Number(month), 0, 23, 59, 59, 999)
    where.workDate = { gte: start, lte: end }
  }

  const data = await prisma.doctorSchedule.findMany({
    where,
    include,
    orderBy: [{ workDate: 'asc' }, { workShift: { startTime: 'asc' } }],
  })

  res.json({ data })
})

export const getById = asyncHandler(async (req, res) => {
  if (req.user.role === 'DOCTOR' && !req.user.doctorId) {
    throw new ApiError(403, 'Tài khoản bác sĩ chưa được liên kết hồ sơ bác sĩ')
  }

  const data = await prisma.doctorSchedule.findFirst({
    where: {
      id: Number(req.params.id),
      ...(req.user.role === 'DOCTOR' ? { doctorId: req.user.doctorId } : {}),
    },
    include,
  })

  if (!data) {
    throw new ApiError(404, 'Không tìm thấy lịch trực')
  }

  res.json({ data })
})

export const create = asyncHandler(async (req, res) => {
  if (req.user.role === 'DOCTOR' && !req.user.doctorId) {
    throw new ApiError(403, 'Tài khoản bác sĩ chưa được liên kết hồ sơ bác sĩ')
  }

  const payload = createDoctorScheduleSchema.parse({
    ...req.body,
    ...(req.user.role === 'DOCTOR' ? { doctorId: req.user.doctorId, status: 'SCHEDULED' } : {}),
  })
  await ensureNoHoliday(payload)

  const data = await prisma.doctorSchedule.create({
    data: payload,
    include,
  })

  res.status(201).json({ data })
})

export const update = asyncHandler(async (req, res) => {
  const id = Number(req.params.id)
  const current = await prisma.doctorSchedule.findFirst({
    where: {
      id,
      ...(req.user.role === 'DOCTOR' ? { doctorId: req.user.doctorId || 0 } : {}),
    },
    include: {
      workShift: true,
    },
  })

  if (!current) {
    throw new ApiError(404, 'Không tìm thấy lịch trực')
  }

  const payload = updateDoctorScheduleSchema.parse({
    ...req.body,
    ...(req.user.role === 'DOCTOR' ? { doctorId: current.doctorId } : {}),
  })
  const next = {
    doctorId: payload.doctorId || current.doctorId,
    workDate: payload.workDate || current.workDate,
  }

  await ensureNoHoliday(next)

  if (payload.status === 'CANCELLED') {
    await ensureNoAppointmentsInSchedule(current)
  }

  const data = await prisma.doctorSchedule.update({
    where: { id },
    data: payload,
    include,
  })

  res.json({ data })
})

export const remove = asyncHandler(async (req, res) => {
  const current = await prisma.doctorSchedule.findFirst({
    where: {
      id: Number(req.params.id),
      ...(req.user.role === 'DOCTOR' ? { doctorId: req.user.doctorId || 0 } : {}),
    },
    include: {
      workShift: true,
    },
  })

  if (!current) {
    throw new ApiError(404, 'Không tìm thấy lịch trực')
  }

  await ensureNoAppointmentsInSchedule(current)

  const data = await prisma.doctorSchedule.update({
    where: { id: current.id },
    data: { status: 'CANCELLED' },
    include,
  })

  res.json({ data })
})

export const upsertPatientDifficulty = asyncHandler(async (req, res) => {
  const doctorScheduleId = Number(req.params.id)
  const schedule = await prisma.doctorSchedule.findUnique({ where: { id: doctorScheduleId } })

  if (!schedule) {
    throw new ApiError(404, 'Không tìm thấy lịch trực')
  }

  const payload = upsertPatientDifficultySchema.parse(req.body)
  const data = await prisma.shiftPatientDifficulty.upsert({
    where: {
      doctorScheduleId_patientId: {
        doctorScheduleId,
        patientId: payload.patientId,
      },
    },
    update: payload,
    create: {
      ...payload,
      doctorScheduleId,
    },
    include: {
      patient: true,
      doctorSchedule: {
        include: {
          doctor: true,
          workShift: true,
        },
      },
    },
  })

  res.status(201).json({ data })
})

export const removePatientDifficulty = asyncHandler(async (req, res) => {
  const data = await prisma.shiftPatientDifficulty.delete({
    where: { id: Number(req.params.difficultyId) },
  })

  res.json({ data })
})

export default {
  list,
  getById,
  create,
  update,
  remove,
  upsertPatientDifficulty,
  removePatientDifficulty,
}
