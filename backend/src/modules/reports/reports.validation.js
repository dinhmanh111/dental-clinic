import { z } from 'zod'

export const reportSummarySchema = z
  .object({
    year: z.coerce.number().int().min(2000).optional(),
    startDate: z.coerce.date().optional(),
    endDate: z.coerce.date().optional(),
  })
  .superRefine((data, context) => {
    if (data.startDate && data.endDate && data.startDate > data.endDate) {
      context.addIssue({
        code: 'custom',
        message: 'Khoảng thời gian không hợp lệ',
        path: ['endDate'],
      })
    }
  })
