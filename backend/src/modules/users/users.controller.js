import bcrypt from 'bcrypt'
import { env } from '../../config/env.js'
import { prisma } from '../../lib/prisma.js'
import { ApiError } from '../../utils/ApiError.js'
import { asyncHandler } from '../../utils/asyncHandler.js'
import { createUserSchema, updateUserSchema, updateUserStatusSchema } from './users.validation.js'

const publicUserSelect = {
  id: true,
  name: true,
  email: true,
  role: true,
  doctorId: true,
  patientId: true,
  isActive: true,
  createdAt: true,
  updatedAt: true,
}

const normalizeProfileLink = (payload, currentUser = {}) => {
  const role = payload.role || currentUser.role || 'RECEPTIONIST'

  if (role === 'DOCTOR') {
    return {
      doctorId: payload.doctorId === undefined ? currentUser.doctorId || null : payload.doctorId || null,
      patientId: null,
    }
  }

  if (role === 'CUSTOMER') {
    return {
      doctorId: null,
      patientId: payload.patientId === undefined ? currentUser.patientId || null : payload.patientId || null,
    }
  }

  return {
    doctorId: null,
    patientId: null,
  }
}

const ensureProfileLinkAvailable = async ({ userId, role, doctorId, patientId }) => {
  if (role === 'DOCTOR' && doctorId) {
    const [doctor, existingUser] = await Promise.all([
      prisma.doctor.findUnique({ where: { id: doctorId } }),
      prisma.user.findFirst({
        where: {
          doctorId,
          ...(userId ? { id: { not: userId } } : {}),
        },
      }),
    ])

    if (!doctor) throw new ApiError(404, 'Không tìm thấy hồ sơ bác sĩ để liên kết')
    if (existingUser) throw new ApiError(409, 'Hồ sơ bác sĩ này đã được liên kết với tài khoản khác')
  }

  if (role === 'CUSTOMER' && patientId) {
    const [patient, existingUser] = await Promise.all([
      prisma.patient.findUnique({ where: { id: patientId } }),
      prisma.user.findFirst({
        where: {
          patientId,
          ...(userId ? { id: { not: userId } } : {}),
        },
      }),
    ])

    if (!patient) throw new ApiError(404, 'Không tìm thấy hồ sơ bệnh nhân để liên kết')
    if (existingUser) throw new ApiError(409, 'Hồ sơ bệnh nhân này đã được liên kết với tài khoản khác')
  }
}

export const list = asyncHandler(async (req, res) => {
  const data = await prisma.user.findMany({
    select: publicUserSelect,
    orderBy: { createdAt: 'desc' },
  })

  res.json({ data })
})

export const getById = asyncHandler(async (req, res) => {
  const data = await prisma.user.findUnique({
    where: { id: Number(req.params.id) },
    select: publicUserSelect,
  })

  if (!data) {
    throw new ApiError(404, 'Không tìm thấy tài khoản')
  }

  res.json({ data })
})

export const create = asyncHandler(async (req, res) => {
  const payload = createUserSchema.parse(req.body)
  const passwordHash = await bcrypt.hash(payload.password, env.bcryptSaltRounds)
  const profileLink = normalizeProfileLink(payload)

  await ensureProfileLinkAvailable({
    role: payload.role,
    ...profileLink,
  })

  const data = await prisma.user.create({
    data: {
      name: payload.name,
      email: payload.email,
      passwordHash,
      role: payload.role,
      ...profileLink,
      isActive: payload.isActive ?? true,
    },
    select: publicUserSelect,
  })

  res.status(201).json({ data })
})

export const update = asyncHandler(async (req, res) => {
  const payload = updateUserSchema.parse(req.body)
  const currentUser = await prisma.user.findUnique({ where: { id: Number(req.params.id) } })

  if (!currentUser) {
    throw new ApiError(404, 'Không tìm thấy tài khoản')
  }

  const data = { ...payload }
  const shouldUpdateProfileLink = payload.role !== undefined || payload.doctorId !== undefined || payload.patientId !== undefined
  const profileLink = shouldUpdateProfileLink ? normalizeProfileLink(payload, currentUser) : {}

  if (payload.password) {
    data.passwordHash = await bcrypt.hash(payload.password, env.bcryptSaltRounds)
    delete data.password
  }

  if (shouldUpdateProfileLink) {
    await ensureProfileLinkAvailable({
      userId: currentUser.id,
      role: payload.role || currentUser.role,
      ...profileLink,
    })
    Object.assign(data, profileLink)
  }

  const user = await prisma.user.update({
    where: { id: Number(req.params.id) },
    data,
    select: publicUserSelect,
  })

  res.json({ data: user })
})

export const updateStatus = asyncHandler(async (req, res) => {
  const payload = updateUserStatusSchema.parse(req.body)
  const data = await prisma.user.update({
    where: { id: Number(req.params.id) },
    data: payload,
    select: publicUserSelect,
  })

  res.json({ data })
})

export default {
  list,
  getById,
  create,
  update,
  updateStatus,
}
