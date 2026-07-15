import { prisma } from '../../lib/prisma.js'
import { ApiError } from '../../utils/ApiError.js'
import { asyncHandler } from '../../utils/asyncHandler.js'
import { createServicePriceSchema, createServiceSchema, updateServiceSchema } from './services.validation.js'

const include = {
  prices: {
    orderBy: { startDate: 'desc' },
  },
}

const getCurrentPrice = (prices) => {
  const now = new Date()
  return prices.find((price) => price.startDate <= now && (!price.endDate || price.endDate >= now)) || null
}

const enrichService = (service) => ({
  ...service,
  currentPrice: getCurrentPrice(service.prices || []),
})

export const list = asyncHandler(async (req, res) => {
  const services = await prisma.service.findMany({
    include,
    orderBy: { createdAt: 'desc' },
  })

  res.json({ data: services.map(enrichService) })
})

export const getById = asyncHandler(async (req, res) => {
  const service = await prisma.service.findUnique({
    where: { id: Number(req.params.id) },
    include,
  })

  if (!service) {
    throw new ApiError(404, 'Không tìm thấy dịch vụ')
  }

  res.json({ data: enrichService(service) })
})

export const create = asyncHandler(async (req, res) => {
  const payload = createServiceSchema.parse(req.body)
  const data = await prisma.service.create({
    data: payload,
    include,
  })

  res.status(201).json({ data: enrichService(data) })
})

export const update = asyncHandler(async (req, res) => {
  const payload = updateServiceSchema.parse(req.body)
  const data = await prisma.service.update({
    where: { id: Number(req.params.id) },
    data: payload,
    include,
  })

  res.json({ data: enrichService(data) })
})

export const remove = asyncHandler(async (req, res) => {
  const data = await prisma.service.update({
    where: { id: Number(req.params.id) },
    data: { status: 'INACTIVE' },
    include,
  })

  res.json({ data: enrichService(data) })
})

export const createPrice = asyncHandler(async (req, res) => {
  const serviceId = Number(req.params.id)
  const payload = createServicePriceSchema.parse({ ...req.body, serviceId })
  const service = await prisma.service.findUnique({ where: { id: serviceId } })

  if (!service) {
    throw new ApiError(404, 'Không tìm thấy dịch vụ')
  }

  const overlappingPrice = await prisma.servicePrice.findFirst({
    where: {
      serviceId,
      startDate: { lte: payload.endDate || new Date('9999-12-31') },
      OR: [{ endDate: null }, { endDate: { gte: payload.startDate } }],
    },
    orderBy: { startDate: 'desc' },
  })

  if (overlappingPrice) {
    if (overlappingPrice.startDate >= payload.startDate) {
      throw new ApiError(409, 'Khoảng thời gian giá mới bị trùng với lịch sử giá hiện có')
    }

    const endDate = new Date(payload.startDate)
    endDate.setMilliseconds(endDate.getMilliseconds() - 1)

    if (overlappingPrice.endDate && overlappingPrice.endDate < endDate) {
      throw new ApiError(409, 'Khoảng thời gian giá mới bị trùng với lịch sử giá hiện có')
    }

    await prisma.servicePrice.update({
      where: { id: overlappingPrice.id },
      data: { endDate },
    })
  }

  const data = await prisma.servicePrice.create({
    data: payload,
    include: { service: true },
  })

  res.status(201).json({ data })
})

export default {
  list,
  getById,
  create,
  update,
  remove,
  createPrice,
}
