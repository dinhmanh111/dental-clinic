import { z } from 'zod'
import { decimalSchema, idSchema } from '../../utils/validators.js'

export const createDoctorScheduleSchema = z.object({
  doctorId: idSchema,
  workShiftId: idSchema,
  workDate: z.coerce.date({ message: 'Ngày trực là bắt buộc' }),
  status: z.enum(['SCHEDULED', 'COMPLETED', 'CANCELLED']).optional(),
})

export const updateDoctorScheduleSchema = createDoctorScheduleSchema.partial()

export const upsertPatientDifficultySchema = z.object({
  patientId: idSchema,
  difficultyLevel: z.enum(['NORMAL', 'MEDIUM', 'HARD', 'VERY_HARD']).default('NORMAL'),
  coefficient: decimalSchema.refine((value) => value >= 0 && value <= 0.5, 'Hệ số bệnh nhân phải từ 0 đến 0.5'),
  note: z.string().trim().optional(),
})
