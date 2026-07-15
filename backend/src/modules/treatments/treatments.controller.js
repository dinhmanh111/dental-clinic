import { prisma } from '../../lib/prisma.js'
import { ApiError } from '../../utils/ApiError.js'
import { asyncHandler } from '../../utils/asyncHandler.js'
import { createTreatmentSchema, updateTreatmentSchema } from './treatments.validation.js'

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

const treatmentWhere = (req) => {
  if (req.user.role === 'DOCTOR') return { doctorId: req.user.doctorId }
  if (req.user.role === 'CUSTOMER') return { patientId: req.user.patientId }
  return {}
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

const getCurrentServicePrice = (prices) => {
  const now = new Date()
  return prices.find((price) => price.startDate <= now && (!price.endDate || price.endDate >= now)) || null
}

const fillCostFromService = async (payload) => {
  if (payload.estimatedCost !== undefined || !payload.name) return payload

  const service = await prisma.service.findFirst({
    where: {
      name: payload.name,
      status: 'ACTIVE',
    },
    include: {
      prices: {
        orderBy: { startDate: 'desc' },
      },
    },
  })
  const currentPrice = getCurrentServicePrice(service?.prices || [])

  return {
    ...payload,
    ...(currentPrice ? { estimatedCost: currentPrice.price } : {}),
  }
}

const ensureCheckedInAppointment = async ({ patientId, doctorId, startDate, status }) => {
  if (!patientId || !doctorId || !startDate || status === 'PLANNED') return

  const appointment = await prisma.appointment.findFirst({
    where: {
      patientId,
      doctorId,
      scheduledAt: {
        gte: startOfDay(startDate),
        lte: endOfDay(startDate),
      },
      status: { in: ['CONFIRMED', 'COMPLETED'] },
    },
  })

  if (!appointment) {
    throw new ApiError(409, 'Cần check-in lịch hẹn của bệnh nhân trước khi tạo hồ sơ điều trị')
  }
}

export const list = asyncHandler(async (req, res) => {
  assertDoctorProfile(req)
  assertCustomerProfile(req)

  const data = await prisma.treatment.findMany({
    where: treatmentWhere(req),
    include,
    orderBy: { createdAt: 'desc' },
  })

  res.json({ data })
})

export const getById = asyncHandler(async (req, res) => {
  assertDoctorProfile(req)
  assertCustomerProfile(req)

  const data = await prisma.treatment.findFirst({
    where: {
      id: Number(req.params.id),
      ...treatmentWhere(req),
    },
    include,
  })

  if (!data) {
    throw new ApiError(404, 'Không tìm thấy hồ sơ điều trị')
  }

  res.json({ data })
})

export const create = asyncHandler(async (req, res) => {
  assertDoctorProfile(req)

  const parsedPayload = createTreatmentSchema.parse(req.body)
  const payload = await fillCostFromService({
    ...parsedPayload,
    ...(req.user.role === 'DOCTOR' ? { doctorId: req.user.doctorId } : {}),
  })
  await ensureCheckedInAppointment(payload)

  const data = await prisma.treatment.create({
    data: payload,
    include,
  })

  res.status(201).json({ data })
})

export const update = asyncHandler(async (req, res) => {
  assertDoctorProfile(req)

  const id = Number(req.params.id)
  const current = await prisma.treatment.findFirst({
    where: {
      id,
      ...treatmentWhere(req),
    },
  })

  if (!current) {
    throw new ApiError(404, 'Không tìm thấy hồ sơ điều trị')
  }

  const parsedPayload = updateTreatmentSchema.parse(req.body)
  const payload = await fillCostFromService({
    ...parsedPayload,
    ...(req.user.role === 'DOCTOR' ? { doctorId: req.user.doctorId } : {}),
  })
  await ensureCheckedInAppointment({
    patientId: payload.patientId || current.patientId,
    doctorId: payload.doctorId || current.doctorId,
    startDate: payload.startDate || current.startDate,
    status: payload.status || current.status,
  })

  const data = await prisma.treatment.update({
    where: { id },
    data: payload,
    include,
  })

  res.json({ data })
})

export const remove = asyncHandler(async (req, res) => {
  const data = await prisma.treatment.delete({
    where: { id: Number(req.params.id) },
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
