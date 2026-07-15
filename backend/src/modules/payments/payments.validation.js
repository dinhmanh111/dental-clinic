import { z } from 'zod'
import { decimalSchema, idSchema } from '../../utils/validators.js'

export const createPaymentSchema = z.object({
  invoiceId: idSchema,
  amount: decimalSchema.refine((value) => value > 0, 'Số tiền thanh toán phải lớn hơn 0'),
  paidAt: z.coerce.date().optional(),
  method: z.enum(['CASH', 'CARD', 'BANK_TRANSFER', 'OTHER']).optional(),
  reference: z.string().trim().optional(),
  notes: z.string().trim().optional(),
})

export const updatePaymentSchema = createPaymentSchema.partial()
