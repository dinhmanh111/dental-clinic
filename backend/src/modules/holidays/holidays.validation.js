import { z } from 'zod'
import { idSchema, requiredString } from '../../utils/validators.js'

const statusSchema = z.enum(['ACTIVE', 'INACTIVE'])
const scopeSchema = z.enum(['CLINIC', 'DOCTOR'])

const holidayFields = z.object({
    date: z.coerce.date({ message: 'Ngày nghỉ là bắt buộc' }),
    reason: requiredString('Lý do nghỉ là bắt buộc'),
    scope: scopeSchema.default('CLINIC'),
    doctorId: idSchema.optional(),
    status: statusSchema.optional(),
  })

const normalizeHoliday = (schema) =>
  schema
  .superRefine((data, context) => {
    if (data.scope === 'DOCTOR' && !data.doctorId) {
      context.addIssue({
        code: 'custom',
        message: 'Vui lòng chọn bác sĩ',
        path: ['doctorId'],
      })
    }
  })
  .transform((data) => ({
    ...data,
    doctorId: data.scope === 'CLINIC' ? null : data.doctorId,
  }))

export const createHolidaySchema = normalizeHoliday(holidayFields)

export const updateHolidaySchema = normalizeHoliday(holidayFields.partial())
