import { prisma } from '../../lib/prisma.js'
import { ApiError } from '../../utils/ApiError.js'
import { asyncHandler } from '../../utils/asyncHandler.js'
import { createWorkShiftSchema, updateWorkShiftSchema } from './work-shifts.validation.js'

const toMinutes = (value) => {
  const [hour, minute] = value.split(':').map(Number)
  return hour * 60 + minute
}

const hasOverlap = ({ startTime, endTime }, shifts) => {
  const start = toMinutes(startTime)
  const end = toMinutes(endTime)

  return shifts.some((shift) => start < toMinutes(shift.endTime) && end > toMinutes(shift.startTime))
}

const ensureNoOverlap = async ({ startTime, endTime }, currentId) => {
  const shifts = await prisma.workShift.findMany({
    where: {
      status: 'ACTIVE',
      id: currentId ? { not: currentId } : undefined,
    },
  })

  if (hasOverlap({ startTime, endTime }, shifts)) {
    throw new ApiError(409, 'Ca làm việc bị trùng thời gian với ca khác')
  }
}

export const list = asyncHandler(async (req, res) => {
  const data = await prisma.workShift.findMany({
    where: { status: 'ACTIVE' },
    orderBy: { startTime: 'asc' },
  })

  res.json({ data })
})

export const getById = asyncHandler(async (req, res) => {
  const data = await prisma.workShift.findUnique({
    where: { id: Number(req.params.id) },
    include: { schedules: true },
  })

  if (!data) {
    throw new ApiError(404, 'Không tìm thấy ca làm việc')
  }

  res.json({ data })
})

export const create = asyncHandler(async (req, res) => {
  const payload = createWorkShiftSchema.parse(req.body)
  await ensureNoOverlap(payload)

  const data = await prisma.workShift.create({ data: payload })
  res.status(201).json({ data })
})

export const update = asyncHandler(async (req, res) => {
  const id = Number(req.params.id)
  const current = await prisma.workShift.findUnique({ where: { id } })

  if (!current) {
    throw new ApiError(404, 'Không tìm thấy ca làm việc')
  }

  const payload = updateWorkShiftSchema.parse(req.body)
  const next = {
    startTime: payload.startTime || current.startTime,
    endTime: payload.endTime || current.endTime,
  }

  await ensureNoOverlap(next, id)

  const data = await prisma.workShift.update({
    where: { id },
    data: payload,
  })

  res.json({ data })
})

export const remove = asyncHandler(async (req, res) => {
  const id = Number(req.params.id)
  const schedules = await prisma.doctorSchedule.count({ where: { workShiftId: id } })

  if (schedules > 0) {
    throw new ApiError(409, 'Không thể xóa ca làm việc đã có lịch trực')
  }

  const data = await prisma.workShift.update({
    where: { id },
    data: { status: 'INACTIVE' },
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
