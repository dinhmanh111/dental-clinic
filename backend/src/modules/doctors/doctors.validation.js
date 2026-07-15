import { z } from 'zod'
import { emailSchema, phoneSchema, requiredString } from '../../utils/validators.js'

const doctorFields = z.object({
  code: requiredString('Mã bác sĩ là bắt buộc'),
  fullName: requiredString('Họ tên là bắt buộc'),
  specialty: z.string().trim().optional(),
  specialization: z.string().trim().optional(),
  degree: z.string().trim().optional(),
  phone: phoneSchema,
  email: emailSchema.optional(),
  status: z.enum(['ACTIVE', 'INACTIVE']).optional(),
  hireDate: z.coerce.date().optional(),
})

export const createDoctorSchema = doctorFields
  .superRefine((data, context) => {
    if (!data.specialty && !data.specialization) {
      context.addIssue({
        code: 'custom',
        message: 'Chuyên khoa là bắt buộc',
        path: ['specialization'],
      })
    }
  })
  .transform(({ specialization, ...data }) => ({
    ...data,
    specialty: data.specialty || specialization,
  }))

export const updateDoctorSchema = doctorFields.partial().transform(({ specialization, ...data }) => ({
  ...data,
  ...(data.specialty || specialization ? { specialty: data.specialty || specialization } : {}),
}))
