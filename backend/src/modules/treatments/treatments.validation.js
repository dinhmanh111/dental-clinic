import { z } from 'zod'
import { decimalSchema, idSchema } from '../../utils/validators.js'

const statusSchema = z.enum(['PLANNED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED'])
const toothNumberSchema = z.preprocess(
  (value) => (typeof value === 'string' && value.trim() === '' ? undefined : value),
  z
    .string()
    .trim()
    .regex(/^(R?\d{2})([,\s]+R?\d{2})*$/i, 'Số răng không hợp lệ, ví dụ: 11 hoặc 11, 12')
    .optional(),
)

const serializeDescription = ({ diagnosis, procedureDescription, note, description }) =>
  JSON.stringify({
    diagnosis: diagnosis || '',
    procedureDescription: procedureDescription || description || '',
    note: note || '',
  })

export const createTreatmentSchema = z
  .object({
    patientId: idSchema,
    doctorId: idSchema,
    treatmentDate: z.coerce.date({ message: 'Ngày điều trị là bắt buộc' }),
    toothNumber: toothNumberSchema,
    treatmentType: z.string().trim().min(1, 'Dịch vụ điều trị là bắt buộc'),
    diagnosis: z.string().trim().optional(),
    procedureDescription: z.string().trim().optional(),
    cost: decimalSchema.optional(),
    note: z.string().trim().optional(),
    status: statusSchema.optional(),
  })
  .transform(({ treatmentDate, treatmentType, cost, ...data }) => ({
    patientId: data.patientId,
    doctorId: data.doctorId,
    toothNumber: data.toothNumber,
    name: treatmentType,
    description: serializeDescription(data),
    status: data.status || 'IN_PROGRESS',
    startDate: treatmentDate,
    estimatedCost: cost,
  }))

export const updateTreatmentSchema = z
  .object({
    patientId: idSchema.optional(),
    doctorId: idSchema.optional(),
    treatmentDate: z.coerce.date().optional(),
    toothNumber: toothNumberSchema,
    treatmentType: z.string().trim().min(1, 'Dịch vụ điều trị là bắt buộc').optional(),
    diagnosis: z.string().trim().optional(),
    procedureDescription: z.string().trim().optional(),
    cost: decimalSchema.optional(),
    note: z.string().trim().optional(),
    status: statusSchema.optional(),
  })
  .transform(({ treatmentDate, treatmentType, cost, diagnosis, procedureDescription, note, ...data }) => ({
    ...data,
    ...(treatmentType ? { name: treatmentType } : {}),
    ...(treatmentDate ? { startDate: treatmentDate } : {}),
    ...(cost !== undefined ? { estimatedCost: cost } : {}),
    ...(diagnosis !== undefined || procedureDescription !== undefined || note !== undefined
      ? {
          description: serializeDescription({ diagnosis, procedureDescription, note }),
        }
      : {}),
  }))
