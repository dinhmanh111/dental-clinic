import { z } from 'zod'
import { emailSchema, idSchema, requiredString } from '../../utils/validators.js'

const roleSchema = z.enum(['ADMIN', 'DOCTOR', 'RECEPTIONIST', 'ACCOUNTANT', 'CUSTOMER'])

export const createUserSchema = z.object({
  name: requiredString('Tên là bắt buộc'),
  email: emailSchema,
  password: z.string().min(8, 'Mật khẩu phải có ít nhất 8 ký tự'),
  role: roleSchema.default('RECEPTIONIST'),
  doctorId: idSchema.optional(),
  patientId: idSchema.optional(),
  isActive: z.coerce.boolean().optional(),
})

export const updateUserSchema = z.object({
  name: requiredString('Tên là bắt buộc').optional(),
  email: emailSchema.optional(),
  password: z.string().min(8, 'Mật khẩu phải có ít nhất 8 ký tự').optional(),
  role: roleSchema.optional(),
  doctorId: idSchema.nullish(),
  patientId: idSchema.nullish(),
  isActive: z.coerce.boolean().optional(),
})

export const updateUserStatusSchema = z.object({
  isActive: z.coerce.boolean(),
})
