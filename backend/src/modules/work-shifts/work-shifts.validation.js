import { z } from 'zod'
import { decimalSchema, requiredString } from '../../utils/validators.js'

const statusSchema = z.enum(['ACTIVE', 'INACTIVE'])
const timeSchema = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Giờ phải có định dạng HH:mm')

const toMinutes = (value) => {
  const [hour, minute] = value.split(':').map(Number)
  return hour * 60 + minute
}

const workShiftFields = z.object({
    code: requiredString('Mã ca là bắt buộc'),
    name: requiredString('Tên ca là bắt buộc'),
    startTime: timeSchema,
    endTime: timeSchema,
    coefficient: decimalSchema.refine((value) => value >= 1 && value <= 1.5, 'Hệ số ca phải từ 1.0 đến 1.5').optional(),
    status: statusSchema.optional(),
  })

const ensureValidTimeRange = (data, context) => {
  if (data.startTime && data.endTime && toMinutes(data.endTime) <= toMinutes(data.startTime)) {
    context.addIssue({
      code: 'custom',
      message: 'Giờ kết thúc phải lớn hơn giờ bắt đầu',
      path: ['endTime'],
    })
  }
}

export const createWorkShiftSchema = workShiftFields
  .superRefine((data, context) => {
    ensureValidTimeRange(data, context)
  })

export const updateWorkShiftSchema = workShiftFields.partial().superRefine((data, context) => {
  ensureValidTimeRange(data, context)
})
