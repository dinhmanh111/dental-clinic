import { z } from 'zod'
import { idSchema, requiredString } from '../../utils/validators.js'

const statusSchema = z.enum(['SCHEDULED', 'CONFIRMED', 'COMPLETED', 'CANCELLED'])

const parseDateTime = (appointmentDate, startTime) => {
  if (!appointmentDate || !startTime) return null

  const value = new Date(`${appointmentDate}T${startTime}:00`)

  if (Number.isNaN(value.getTime())) return null

  return value
}

const parseDurationMinutes = (appointmentDate, startTime, endTime) => {
  const start = parseDateTime(appointmentDate, startTime)
  const end = parseDateTime(appointmentDate, endTime)

  if (!start || !end) return null

  const duration = Math.round((end.getTime() - start.getTime()) / 60000)

  return duration > 0 ? duration : null
}

export const createAppointmentSchema = z
  .object({
    patientId: idSchema,
    doctorId: idSchema,
    appointmentDate: requiredString('Ngày hẹn là bắt buộc'),
    startTime: requiredString('Giờ bắt đầu là bắt buộc'),
    endTime: requiredString('Giờ kết thúc là bắt buộc'),
    status: statusSchema.optional(),
    reason: z.string().trim().optional(),
    notes: z.string().trim().optional(),
  })
  .superRefine((data, context) => {
    if (!parseDurationMinutes(data.appointmentDate, data.startTime, data.endTime)) {
      context.addIssue({
        code: 'custom',
        message: 'Thời gian hẹn không hợp lệ',
        path: ['endTime'],
      })
    }
  })
  .transform(({ appointmentDate, startTime, endTime, ...data }) => ({
    ...data,
    reason: data.reason || 'Lịch hẹn nha khoa',
    scheduledAt: parseDateTime(appointmentDate, startTime),
    durationMinutes: parseDurationMinutes(appointmentDate, startTime, endTime),
  }))

const updateFields = z.object({
  patientId: idSchema,
  doctorId: idSchema,
  appointmentDate: z.string().trim().optional(),
  startTime: z.string().trim().optional(),
  endTime: z.string().trim().optional(),
  status: statusSchema.optional(),
  reason: z.string().trim().optional(),
  notes: z.string().trim().optional(),
})

export const updateAppointmentSchema = updateFields
  .partial()
  .superRefine((data, context) => {
    const hasAnyTimeField = data.appointmentDate || data.startTime || data.endTime
    const hasAllTimeFields = data.appointmentDate && data.startTime && data.endTime

    if (hasAnyTimeField && !hasAllTimeFields) {
      context.addIssue({
        code: 'custom',
        message: 'Vui lòng nhập đầy đủ ngày, giờ bắt đầu và giờ kết thúc',
        path: ['appointmentDate'],
      })
      return
    }

    if (hasAllTimeFields && !parseDurationMinutes(data.appointmentDate, data.startTime, data.endTime)) {
      context.addIssue({
        code: 'custom',
        message: 'Thời gian hẹn không hợp lệ',
        path: ['endTime'],
      })
    }
  })
  .transform(({ appointmentDate, startTime, endTime, ...data }) => ({
    ...data,
    ...(appointmentDate && startTime && endTime
      ? {
          scheduledAt: parseDateTime(appointmentDate, startTime),
          durationMinutes: parseDurationMinutes(appointmentDate, startTime, endTime),
        }
      : {}),
  }))
