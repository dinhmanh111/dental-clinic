import { z } from 'zod'
import { decimalSchema, idSchema } from '../../utils/validators.js'

export const createPayrollSchema = z.object({
  doctorId: idSchema,
  periodMonth: z.coerce.number().int().min(1).max(12),
  periodYear: z.coerce.number().int().min(2000),
  baseSalary: decimalSchema,
  bonus: decimalSchema.optional(),
  deductions: decimalSchema.optional(),
  netSalary: decimalSchema,
  status: z.enum(['PENDING', 'PAID', 'CANCELLED']).optional(),
  paidAt: z.coerce.date().optional(),
})

export const updatePayrollSchema = createPayrollSchema.partial()

export const createBaseHourlyRateSchema = z
  .object({
    amount: decimalSchema.refine((value) => value > 0, 'Số tiền một giờ phải lớn hơn 0'),
    startDate: z.coerce.date({ message: 'Ngày bắt đầu là bắt buộc' }),
    endDate: z.coerce.date().optional(),
    note: z.string().trim().optional(),
  })
  .superRefine((data, context) => {
    if (data.endDate && data.startDate > data.endDate) {
      context.addIssue({
        code: 'custom',
        message: 'Ngày kết thúc phải lớn hơn hoặc bằng ngày bắt đầu',
        path: ['endDate'],
      })
    }
  })

export const createDoctorCoefficientSchema = z.object({
  degree: z.string().trim().min(1, 'Bằng cấp/học hàm là bắt buộc'),
  coefficient: decimalSchema.refine((value) => value > 0, 'Hệ số bác sĩ phải lớn hơn 0'),
  status: z.enum(['ACTIVE', 'INACTIVE']).optional(),
})

export const updateDoctorCoefficientSchema = createDoctorCoefficientSchema.partial()

export const generatePayrollSchema = z.object({
  doctorId: idSchema,
  periodMonth: z.coerce.number().int().min(1).max(12).optional(),
  periodYear: z.coerce.number().int().min(2000).optional(),
  month: z.coerce.number().int().min(1).max(12).optional(),
  year: z.coerce.number().int().min(2000).optional(),
  bonus: decimalSchema.optional(),
  deductions: decimalSchema.optional(),
}).transform((data) => ({
  doctorId: data.doctorId,
  periodMonth: data.periodMonth || data.month,
  periodYear: data.periodYear || data.year,
  bonus: data.bonus,
  deductions: data.deductions,
})).superRefine((data, context) => {
  if (!data.periodMonth) {
    context.addIssue({ code: 'custom', message: 'Tháng lập lương là bắt buộc', path: ['month'] })
  }

  if (!data.periodYear) {
    context.addIssue({ code: 'custom', message: 'Năm lập lương là bắt buộc', path: ['year'] })
  }
})

export const monthlyReportSchema = z.object({
  month: z.coerce.number().int().min(1).max(12).optional(),
  year: z.coerce.number().int().min(2000).optional(),
}).transform((data) => {
  const now = new Date()
  return {
    month: data.month || now.getMonth() + 1,
    year: data.year || now.getFullYear(),
  }
})

export const doctorYearlyReportSchema = z.object({
  year: z.coerce.number().int().min(2000),
})

export const yearlyReportSchema = z.object({
  year: z.coerce.number().int().min(2000),
})

const coefficientMapSchema = z.record(z.string(), z.coerce.number().nonnegative())

export const payrollSettingsSchema = z.object({
  baseHourlyRate: decimalSchema.refine((value) => value > 0, 'Số tiền một giờ phải lớn hơn 0'),
  weekdayShiftCoefficients: coefficientMapSchema,
  treatmentCoefficients: coefficientMapSchema,
  overtime: z.object({
    enabled: z.coerce.boolean(),
    thresholdHoursPerShift: z.coerce.number().nonnegative(),
    coefficient: z.coerce.number().nonnegative(),
  }),
})
