import bcrypt from 'bcrypt'
import jwt from 'jsonwebtoken'
import { env } from '../../config/env.js'
import { prisma } from '../../lib/prisma.js'
import { ApiError } from '../../utils/ApiError.js'
import { asyncHandler } from '../../utils/asyncHandler.js'
import { loginSchema, registerSchema } from './auth.validation.js'

const publicUserSelect = {
  id: true,
  name: true,
  email: true,
  role: true,
  doctorId: true,
  patientId: true,
  isActive: true,
  createdAt: true,
}

const signToken = (user) =>
  jwt.sign(
    {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      doctorId: user.doctorId,
      patientId: user.patientId,
    },
    env.jwtSecret,
    {
      subject: String(user.id),
      expiresIn: env.jwtExpiresIn,
    },
  )

export const register = asyncHandler(async (req, res) => {
  const payload = registerSchema.parse(req.body)
  const passwordHash = await bcrypt.hash(payload.password, env.bcryptSaltRounds)
  const existingPatient = await prisma.patient.findFirst({
    where: {
      OR: [{ email: payload.email }, { phone: payload.phone }],
    },
  })

  if (existingPatient) {
    throw new ApiError(409, 'Email hoặc số điện thoại đã được đăng ký')
  }

  const user = await prisma.$transaction(async (tx) => {
    const patient = await tx.patient.create({
      data: {
        code: `BN-${String(Date.now()).slice(-6)}`,
        fullName: payload.name,
        gender: 'OTHER',
        phone: payload.phone,
        email: payload.email,
        status: 'NEW',
        notes: 'Tài khoản bệnh nhân tự đăng ký.',
      },
    })

    return tx.user.create({
      data: {
        name: payload.name,
        email: payload.email,
        passwordHash,
        role: 'CUSTOMER',
        patientId: patient.id,
      },
      select: publicUserSelect,
    })
  })

  res.status(201).json({
    data: {
      user,
      token: signToken(user),
    },
  })
})

export const login = asyncHandler(async (req, res) => {
  const payload = loginSchema.parse(req.body)
  const user = await prisma.user.findUnique({ where: { email: payload.email } })

  if (!user || !user.isActive) {
    throw new ApiError(401, 'Email hoặc mật khẩu không đúng')
  }

  const isValid = await bcrypt.compare(payload.password, user.passwordHash)

  if (!isValid) {
    throw new ApiError(401, 'Email hoặc mật khẩu không đúng')
  }

  const safeUser = {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    doctorId: user.doctorId,
    patientId: user.patientId,
    isActive: user.isActive,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  }

  res.json({
    data: {
      user: safeUser,
      token: signToken(user),
    },
  })
})

export const me = asyncHandler(async (req, res) => {
  res.json({ data: { user: req.user } })
})
