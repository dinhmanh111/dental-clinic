import jwt from 'jsonwebtoken'
import { env } from '../config/env.js'
import { prisma } from '../lib/prisma.js'
import { asyncHandler } from '../utils/asyncHandler.js'
import { ApiError } from '../utils/ApiError.js'

export const requireAuth = asyncHandler(async (req, res, next) => {
  const header = req.headers.authorization

  if (!header?.startsWith('Bearer ')) {
    throw new ApiError(401, 'Vui lòng đăng nhập')
  }

  const token = header.slice('Bearer '.length)

  try {
    const payload = jwt.verify(token, env.jwtSecret)
    const subjectId = Number(payload.sub)
    const payloadId = Number(payload.id)

    if (!subjectId || (payload.id && payloadId !== subjectId)) {
      throw new ApiError(401, 'Token không hợp lệ hoặc đã hết hạn')
    }

    const user = await prisma.user.findUnique({
      where: { id: subjectId },
      select: { id: true, name: true, email: true, role: true, doctorId: true, patientId: true, isActive: true },
    })

    if (!user || !user.isActive) {
      throw new ApiError(401, 'Tài khoản không hợp lệ')
    }

    req.user = user
    next()
  } catch (error) {
    if (error instanceof ApiError) {
      throw error
    }

    throw new ApiError(401, 'Token không hợp lệ hoặc đã hết hạn')
  }
})

export const requireRole = (...roles) =>
  asyncHandler(async (req, res, next) => {
    if (!req.user) {
      throw new ApiError(401, 'Vui lòng đăng nhập')
    }

    if (!roles.includes(req.user.role)) {
      throw new ApiError(403, 'Bạn không có quyền thực hiện thao tác này')
    }

    next()
  })
