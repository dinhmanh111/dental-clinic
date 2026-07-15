import { prisma } from '../../lib/prisma.js'
import { ApiError } from '../../utils/ApiError.js'
import { asyncHandler } from '../../utils/asyncHandler.js'
import { createPatientSchema, updatePatientSchema } from './patients.validation.js'

const include = {
  appointments: {
    include: {
      doctor: true,
    },
  },
  treatments: {
    include: {
      doctor: true,
    },
  },
  invoices: {
    include: {
      payments: true,
    },
  },
}

const doctorPatientWhere = (doctorId) => ({
  OR: [{ appointments: { some: { doctorId } } }, { treatments: { some: { doctorId } } }],
})

const assertDoctorProfile = (req) => {
  if (req.user.role === 'DOCTOR' && !req.user.doctorId) {
    throw new ApiError(403, 'Tài khoản bác sĩ chưa được liên kết hồ sơ bác sĩ')
  }
}

export const list = asyncHandler(async (req, res) => {
  assertDoctorProfile(req)

  const data = await prisma.patient.findMany({
    where: req.user.role === 'DOCTOR' ? doctorPatientWhere(req.user.doctorId) : undefined,
    include,
    orderBy: { createdAt: 'desc' },
  })

  res.json({ data })
})

export const getById = asyncHandler(async (req, res) => {
  assertDoctorProfile(req)

  const data = await prisma.patient.findFirst({
    where: {
      id: Number(req.params.id),
      ...(req.user.role === 'DOCTOR' ? doctorPatientWhere(req.user.doctorId) : {}),
    },
    include,
  })

  if (!data) {
    throw new ApiError(404, 'Không tìm thấy bệnh nhân')
  }

  res.json({ data })
})

export const create = asyncHandler(async (req, res) => {
  const payload = createPatientSchema.parse(req.body)
  const data = await prisma.patient.create({ data: payload, include })

  res.status(201).json({ data })
})

export const update = asyncHandler(async (req, res) => {
  const payload = updatePatientSchema.parse(req.body)
  const data = await prisma.patient.update({
    where: { id: Number(req.params.id) },
    data: payload,
    include,
  })

  res.json({ data })
})

export const remove = asyncHandler(async (req, res) => {
  const data = await prisma.patient.delete({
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
