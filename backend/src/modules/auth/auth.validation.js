import { z } from 'zod'
import { emailSchema, phoneSchema, requiredString } from '../../utils/validators.js'

export const registerSchema = z.object({
  name: requiredString('Tên là bắt buộc'),
  email: emailSchema,
  phone: phoneSchema,
  password: z.string().min(8, 'Mật khẩu phải có ít nhất 8 ký tự'),
})

export const loginSchema = z.object({
  email: emailSchema,
  password: requiredString('Mật khẩu là bắt buộc'),
})
