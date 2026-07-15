import { prisma } from '../../lib/prisma.js'
import { ApiError } from '../../utils/ApiError.js'
import { asyncHandler } from '../../utils/asyncHandler.js'
import { createPaymentSchema, updatePaymentSchema } from './payments.validation.js'
import { syncInvoiceStatus } from '../invoices/invoices.controller.js'

const include = {
  invoice: {
    include: {
      patient: true,
      payments: true,
    },
  },
}

const getRemainingBalance = (invoice) => {
  const paid = invoice.payments.reduce((sum, payment) => sum + Number(payment.amount || 0), 0)
  return Math.max(Number(invoice.total || 0) - paid, 0)
}

const getRemainingBalanceForUpdate = (invoice, paymentId) => {
  const paidByOtherPayments = invoice.payments
    .filter((payment) => payment.id !== paymentId)
    .reduce((sum, payment) => sum + Number(payment.amount || 0), 0)

  return Math.max(Number(invoice.total || 0) - paidByOtherPayments, 0)
}

export const list = asyncHandler(async (req, res) => {
  const data = await prisma.payment.findMany({
    include,
    orderBy: { paidAt: 'desc' },
  })

  res.json({ data })
})

export const getById = asyncHandler(async (req, res) => {
  const data = await prisma.payment.findUnique({
    where: { id: Number(req.params.id) },
    include,
  })

  if (!data) {
    throw new ApiError(404, 'Không tìm thấy thanh toán')
  }

  res.json({ data })
})

export const create = asyncHandler(async (req, res) => {
  const payload = createPaymentSchema.parse(req.body)
  const invoice = await prisma.invoice.findUnique({
    where: { id: payload.invoiceId },
    include: { payments: true },
  })

  if (!invoice) {
    throw new ApiError(404, 'Không tìm thấy hóa đơn')
  }

  if (invoice.status === 'VOID') {
    throw new ApiError(409, 'Không thể thanh toán hóa đơn đã hủy')
  }

  const remainingBalance = getRemainingBalance(invoice)

  if (remainingBalance <= 0) {
    throw new ApiError(409, 'Hóa đơn đã được thanh toán đủ')
  }

  if (payload.amount > remainingBalance) {
    throw new ApiError(400, 'Số tiền thanh toán vượt quá số dư còn lại')
  }

  const data = await prisma.payment.create({
    data: {
      ...payload,
      paidAt: payload.paidAt || new Date(),
    },
    include,
  })

  await syncInvoiceStatus(payload.invoiceId)

  res.status(201).json({ data })
})

export const update = asyncHandler(async (req, res) => {
  const payload = updatePaymentSchema.parse(req.body)
  const currentPayment = await prisma.payment.findUnique({
    where: { id: Number(req.params.id) },
    include: {
      invoice: {
        include: {
          payments: true,
        },
      },
    },
  })

  if (!currentPayment) {
    throw new ApiError(404, 'Không tìm thấy thanh toán')
  }

  if (currentPayment.invoice.status === 'VOID') {
    throw new ApiError(409, 'Không thể sửa thanh toán của hóa đơn đã hủy')
  }

  const nextAmount = payload.amount === undefined ? Number(currentPayment.amount || 0) : Number(payload.amount || 0)
  const remainingBalance = getRemainingBalanceForUpdate(currentPayment.invoice, currentPayment.id)

  if (nextAmount > remainingBalance) {
    throw new ApiError(400, 'Số tiền thanh toán vượt quá số dư còn lại')
  }

  const data = await prisma.payment.update({
    where: { id: Number(req.params.id) },
    data: payload,
    include,
  })

  await syncInvoiceStatus(data.invoiceId)
  res.json({ data })
})

export const remove = asyncHandler(async (req, res) => {
  const data = await prisma.payment.delete({
    where: { id: Number(req.params.id) },
    include,
  })

  await syncInvoiceStatus(data.invoiceId)
  res.json({ data })
})

export default {
  list,
  getById,
  create,
  update,
  remove,
}
