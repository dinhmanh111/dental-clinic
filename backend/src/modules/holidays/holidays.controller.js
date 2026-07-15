import { prisma } from '../../lib/prisma.js'
import { ApiError } from '../../utils/ApiError.js'
import { asyncHandler } from '../../utils/asyncHandler.js'
import { createHolidaySchema, updateHolidaySchema } from './holidays.validation.js'

const include = {
  doctor: true,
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

const ensureNotDuplicate = async ({ date, scope, doctorId }, currentId) => {
  const existing = await prisma.holiday.findFirst({
    where: {
      id: currentId ? { not: currentId } : undefined,
      date: {
        gte: startOfDay(date),
        lte: endOfDay(date),
      },
      scope,
      doctorId: doctorId || null,
    },
  })

  if (existing) {
    throw new ApiError(409, 'Ngày nghỉ đã tồn tại')
  }
}

const ensureNoAppointmentsOnHoliday = async ({ date, scope, doctorId }) => {
  const appointments = await prisma.appointment.count({
    where: {
      scheduledAt: {
        gte: startOfDay(date),
        lte: endOfDay(date),
      },
      status: { not: 'CANCELLED' },
      ...(scope === 'DOCTOR' ? { doctorId } : {}),
    },
  })

  if (appointments > 0) {
    throw new ApiError(409, 'Không thể thiết lập hoặc xóa ngày nghỉ vì đã có lịch hẹn trong ngày')
  }
}

export const list = asyncHandler(async (req, res) => {
  const data = await prisma.holiday.findMany({
    include,
    orderBy: { date: 'asc' },
  })

  res.json({ data })
})

export const getById = asyncHandler(async (req, res) => {
  const data = await prisma.holiday.findUnique({
    where: { id: Number(req.params.id) },
    include,
  })

  if (!data) {
    throw new ApiError(404, 'Không tìm thấy ngày nghỉ')
  }

  res.json({ data })
})

export const create = asyncHandler(async (req, res) => {
  const payload = createHolidaySchema.parse(req.body)
  await ensureNotDuplicate(payload)
  await ensureNoAppointmentsOnHoliday(payload)

  const data = await prisma.holiday.create({
    data: payload,
    include,
  })

  res.status(201).json({ data })
})

export const update = asyncHandler(async (req, res) => {
  const id = Number(req.params.id)
  const current = await prisma.holiday.findUnique({ where: { id } })

  if (!current) {
    throw new ApiError(404, 'Không tìm thấy ngày nghỉ')
  }

  const payload = updateHolidaySchema.parse(req.body)
  const next = {
    date: payload.date || current.date,
    scope: payload.scope || current.scope,
    doctorId: payload.doctorId === undefined ? current.doctorId : payload.doctorId,
  }

  await ensureNotDuplicate(next, id)
  await ensureNoAppointmentsOnHoliday(next)

  const data = await prisma.holiday.update({
    where: { id },
    data: payload,
    include,
  })

  res.json({ data })
})

export const remove = asyncHandler(async (req, res) => {
  const id = Number(req.params.id)
  const holiday = await prisma.holiday.findUnique({ where: { id } })

  if (!holiday) {
    throw new ApiError(404, 'Không tìm thấy ngày nghỉ')
  }

  const schedules = await prisma.doctorSchedule.count({
    where: {
      workDate: {
        gte: startOfDay(holiday.date),
        lte: endOfDay(holiday.date),
      },
      ...(holiday.scope === 'DOCTOR' ? { doctorId: holiday.doctorId } : {}),
    },
  })

  if (schedules > 0) {
    throw new ApiError(409, 'Không thể xóa ngày nghỉ đang được dùng trong lịch trực')
  }

  await ensureNoAppointmentsOnHoliday(holiday)

  const data = await prisma.holiday.update({
    where: { id },
    data: { status: 'INACTIVE' },
    include,
  })

  res.json({ data })
})

export default {
  list,
  getById,
  create,
  update,
  remove,
}
