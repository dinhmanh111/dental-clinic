import { z } from 'zod'
import { decimalSchema, idSchema } from '../../utils/validators.js'

const invoiceStatusSchema = z.enum(['DRAFT', 'UNPAID', 'PARTIALLY_PAID', 'PAID', 'VOID'])

const invoiceItemSchema = z.object({
  description: z.string().trim().min(1, 'Mô tả là bắt buộc'),
  quantity: z.coerce.number().positive('Số lượng phải lớn hơn 0'),
  unitPrice: decimalSchema,
})

const invoiceFields = z.object({
  patientId: idSchema,
  treatmentRecordIds: z.array(idSchema).optional(),
  invoiceNo: z.string().trim().optional(),
  invoiceDate: z.coerce.date().optional(),
  issueDate: z.coerce.date().optional(),
  dueDate: z.coerce.date().optional(),
  items: z.array(invoiceItemSchema).min(1, 'Cần ít nhất một dòng hóa đơn'),
  discount: decimalSchema.optional(),
  tax: decimalSchema.optional(),
  note: z.string().trim().optional(),
  status: invoiceStatusSchema.optional(),
})

const invoicePayloadSchema = invoiceFields
  .superRefine((data, context) => {
    const issueDate = data.invoiceDate || data.issueDate

    if (issueDate && data.dueDate && data.dueDate < issueDate) {
      context.addIssue({
        code: 'custom',
        message: 'Hạn thanh toán không được trước ngày hóa đơn',
        path: ['dueDate'],
      })
    }
  })
  .transform(({ invoiceDate, issueDate, items, note, treatmentRecordIds, discount = 0, tax = 0, ...data }) => {
    const normalizedItems = items.map((item) => ({
      description: item.description,
      quantity: item.quantity,
      unitPrice: item.unitPrice,
      total: item.quantity * item.unitPrice,
    }))
    const subtotal = normalizedItems.reduce((sum, item) => sum + item.total, 0)
    const total = Math.max(subtotal - discount + tax, 0)

    return {
      ...data,
      invoiceNo: data.invoiceNo || `INV-${Date.now()}`,
      issueDate: invoiceDate || issueDate || new Date(),
      subtotal,
      discount,
      tax,
      total,
      status: data.status || 'UNPAID',
      notes: JSON.stringify({
        note: note || '',
        treatmentRecordIds: treatmentRecordIds || [],
        items: normalizedItems,
      }),
    }
  })

export const createInvoiceSchema = invoicePayloadSchema

export const updateInvoiceSchema = invoiceFields.partial()
  .superRefine((data, context) => {
    const issueDate = data.invoiceDate || data.issueDate

    if (issueDate && data.dueDate && data.dueDate < issueDate) {
      context.addIssue({
        code: 'custom',
        message: 'Hạn thanh toán không được trước ngày hóa đơn',
        path: ['dueDate'],
      })
    }
  })
  .transform((data) => {
  if (!data.items) return data

  const items = data.items.map((item) => ({
    description: item.description,
    quantity: item.quantity,
    unitPrice: item.unitPrice,
    total: item.quantity * item.unitPrice,
  }))
  const subtotal = items.reduce((sum, item) => sum + item.total, 0)
  const discount = data.discount || 0
  const tax = data.tax || 0

  return {
    ...data,
    issueDate: data.invoiceDate || data.issueDate,
    subtotal,
    discount,
    tax,
    total: Math.max(subtotal - discount + tax, 0),
    notes: JSON.stringify({
      note: data.note || '',
      treatmentRecordIds: data.treatmentRecordIds || [],
      items,
    }),
  }
})
