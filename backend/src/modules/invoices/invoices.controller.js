import { prisma } from '../../lib/prisma.js'
import { ApiError } from '../../utils/ApiError.js'
import { asyncHandler } from '../../utils/asyncHandler.js'
import { createInvoiceSchema, updateInvoiceSchema } from './invoices.validation.js'

const include = {
  patient: true,
  payments: true,
}

const parseInvoiceMeta = (notes) => {
  if (!notes) return { note: '', items: [], treatmentRecordIds: [] }

  try {
    return JSON.parse(notes)
  } catch {
    return { note: notes, items: [], treatmentRecordIds: [] }
  }
}

const calculatePaymentTotal = (payments) => payments.reduce((sum, payment) => sum + Number(payment.amount || 0), 0)

const calculateInvoiceBalance = (invoice) => {
  const paidAmount = calculatePaymentTotal(invoice.payments || [])
  const total = Number(invoice.total || 0)

  return {
    paidAmount,
    remainingBalance: Math.max(total - paidAmount, 0),
  }
}

const getStatusFromPayments = (invoice) => {
  if (invoice.status === 'VOID') return 'VOID'
  if (invoice.status === 'DRAFT') return 'DRAFT'

  const { paidAmount } = calculateInvoiceBalance(invoice)
  const total = Number(invoice.total || 0)

  if (paidAmount <= 0) return 'UNPAID'
  if (paidAmount >= total) return 'PAID'
  return 'PARTIALLY_PAID'
}

const assertCustomerProfile = (req) => {
  if (req.user.role === 'CUSTOMER' && !req.user.patientId) {
    throw new ApiError(403, 'Tài khoản bệnh nhân chưa được liên kết hồ sơ bệnh nhân')
  }
}

const invoiceWhere = (req) => {
  if (req.user.role === 'CUSTOMER') return { patientId: req.user.patientId }
  return {}
}

const enrichInvoice = async (invoice) => {
  const meta = parseInvoiceMeta(invoice.notes)
  const balance = calculateInvoiceBalance(invoice)
  const treatmentRecords =
    meta.treatmentRecordIds?.length > 0
      ? await prisma.treatment.findMany({
          where: { id: { in: meta.treatmentRecordIds.map(Number) } },
          include: { patient: true, doctor: true },
        })
      : []

  return {
    ...invoice,
    note: meta.note || '',
    items: meta.items || [],
    treatmentRecordIds: meta.treatmentRecordIds || [],
    treatmentRecords,
    paidAmount: balance.paidAmount,
    remainingBalance: balance.remainingBalance,
  }
}

export const syncInvoiceStatus = async (invoiceId) => {
  const invoice = await prisma.invoice.findUnique({
    where: { id: Number(invoiceId) },
    include: { payments: true },
  })

  if (!invoice || invoice.status === 'VOID') return invoice

  const status = getStatusFromPayments(invoice)

  return prisma.invoice.update({
    where: { id: invoice.id },
    data: { status },
    include,
  })
}

export const list = asyncHandler(async (req, res) => {
  assertCustomerProfile(req)

  const invoices = await prisma.invoice.findMany({
    where: invoiceWhere(req),
    include,
    orderBy: { createdAt: 'desc' },
  })

  res.json({ data: await Promise.all(invoices.map(enrichInvoice)) })
})

export const getById = asyncHandler(async (req, res) => {
  assertCustomerProfile(req)

  const invoice = await prisma.invoice.findFirst({
    where: {
      id: Number(req.params.id),
      ...invoiceWhere(req),
    },
    include,
  })

  if (!invoice) {
    throw new ApiError(404, 'Không tìm thấy hóa đơn')
  }

  res.json({ data: await enrichInvoice(invoice) })
})

export const create = asyncHandler(async (req, res) => {
  const payload = createInvoiceSchema.parse(req.body)
  const invoice = await prisma.invoice.create({
    data: {
      ...payload,
      status: payload.status === 'VOID' || payload.status === 'DRAFT' ? payload.status : 'UNPAID',
    },
    include,
  })

  res.status(201).json({ data: await enrichInvoice(invoice) })
})

export const update = asyncHandler(async (req, res) => {
  const payload = updateInvoiceSchema.parse(req.body)
  const current = await prisma.invoice.findUnique({
    where: { id: Number(req.params.id) },
    include,
  })

  if (!current) {
    throw new ApiError(404, 'Không tìm thấy hóa đơn')
  }

  const data = { ...payload }
  delete data.invoiceDate
  delete data.note
  delete data.treatmentRecordIds
  delete data.items
  const nextTotal = data.total === undefined ? Number(current.total || 0) : Number(data.total || 0)
  const paidAmount = calculatePaymentTotal(current.payments)

  if (paidAmount > nextTotal) {
    throw new ApiError(409, 'Tổng tiền hóa đơn không được nhỏ hơn số tiền đã thanh toán')
  }

  if (data.status && !['VOID', 'DRAFT'].includes(data.status)) {
    delete data.status
  }

  const invoice = await prisma.invoice.update({
    where: { id: Number(req.params.id) },
    data,
    include,
  })

  await syncInvoiceStatus(invoice.id)
  const updated = await prisma.invoice.findUnique({ where: { id: invoice.id }, include })

  res.json({ data: await enrichInvoice(updated) })
})

export const remove = asyncHandler(async (req, res) => {
  const invoice = await prisma.invoice.update({
    where: { id: Number(req.params.id) },
    data: { status: 'VOID' },
    include,
  })

  res.json({ data: await enrichInvoice(invoice) })
})

export const getPayments = asyncHandler(async (req, res) => {
  assertCustomerProfile(req)

  const invoice = await prisma.invoice.findFirst({
    where: {
      id: Number(req.params.id),
      ...invoiceWhere(req),
    },
  })

  if (!invoice) {
    throw new ApiError(404, 'Không tìm thấy hóa đơn')
  }

  const payments = await prisma.payment.findMany({
    where: { invoiceId: Number(req.params.id) },
    include: { invoice: true },
    orderBy: { paidAt: 'desc' },
  })

  res.json({ data: payments })
})

export default {
  list,
  getById,
  create,
  update,
  remove,
  getPayments,
}
