import { z } from 'zod'
import { decimalSchema, idSchema, requiredString } from '../../utils/validators.js'

const statusSchema = z.enum(['ACTIVE', 'INACTIVE'])

const toDateKey = (date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`

const isBeforeToday = (date) => toDateKey(date) < toDateKey(new Date())

export const createServiceSchema = z.object({
  code: requiredString('Mã dịch vụ là bắt buộc'),
  name: requiredString('Tên dịch vụ là bắt buộc'),
  description: z.string().trim().optional(),
  status: statusSchema.optional(),
})

export const updateServiceSchema = createServiceSchema.partial()

const servicePriceFields = z.object({
  serviceId: idSchema.optional(),
  price: decimalSchema.refine((value) => value > 0, 'Giá dịch vụ phải lớn hơn 0'),
  startDate: z.coerce.date({ message: 'Ngày bắt đầu là bắt buộc' }),
  endDate: z.coerce.date().optional(),
  note: z.string().trim().optional(),
})

const ensureValidPriceDates = (data, context) => {
  if (data.startDate && isBeforeToday(data.startDate)) {
    context.addIssue({
      code: 'custom',
      message: 'Ngày bắt đầu áp dụng không được trước ngày hiện tại',
      path: ['startDate'],
    })
  }

  if (data.startDate && data.endDate && data.startDate > data.endDate) {
    context.addIssue({
      code: 'custom',
      message: 'Ngày kết thúc phải lớn hơn hoặc bằng ngày bắt đầu',
      path: ['endDate'],
    })
  }
}

export const createServicePriceSchema = servicePriceFields
  .superRefine((data, context) => {
    ensureValidPriceDates(data, context)
  })

export const updateServicePriceSchema = servicePriceFields.partial().superRefine((data, context) => {
  ensureValidPriceDates(data, context)
})
