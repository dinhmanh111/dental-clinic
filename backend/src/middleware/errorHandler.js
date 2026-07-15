import { Prisma } from '@prisma/client'
import { ZodError } from 'zod'
import { ApiError } from '../utils/ApiError.js'

export const notFoundHandler = (req, res, next) => {
  next(new ApiError(404, `Không tìm thấy API ${req.method} ${req.originalUrl}`))
}

export const errorHandler = (error, req, res, next) => {
  if (res.headersSent) {
    next(error)
    return
  }

  if (error instanceof ZodError) {
    res.status(400).json({
      message: 'Dữ liệu không hợp lệ',
      details: error.issues,
    })
    return
  }

  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    if (error.code === 'P2002') {
      res.status(409).json({ message: 'Dữ liệu đã tồn tại', details: error.meta })
      return
    }

    if (error.code === 'P2025') {
      res.status(404).json({ message: 'Không tìm thấy dữ liệu' })
      return
    }
  }

  const statusCode = error instanceof ApiError ? error.statusCode : 500
  const isServerError = statusCode >= 500

  if (isServerError) {
    console.error('[DentalPro API Error]', {
      method: req.method,
      path: req.originalUrl,
      message: error.message,
      stack: error.stack,
      details: error.details,
    })
  }

  res.status(statusCode).json({
    message: isServerError ? 'Đã xảy ra lỗi hệ thống. Vui lòng thử lại sau.' : error.message || 'Lỗi máy chủ',
    details: isServerError ? undefined : error.details,
  })
}
