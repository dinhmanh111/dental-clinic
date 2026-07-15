import { z } from 'zod'
import { emailSchema, phoneSchema, requiredString } from '../../utils/validators.js'

export const createPatientSchema = z.object({
  code: requiredString('Mã bệnh nhân là bắt buộc'),
  fullName: requiredString('Họ tên là bắt buộc'),
  gender: z.enum(['MALE', 'FEMALE', 'OTHER']),
  dateOfBirth: z.coerce.date().optional(),
  phone: phoneSchema,
  email: emailSchema.optional(),
  address: z.string().trim().optional(),
  status: z.enum(['NEW', 'ACTIVE', 'INACTIVE']).optional(),
  notes: z.string().trim().optional(),
})

export const updatePatientSchema = createPatientSchema.partial()
