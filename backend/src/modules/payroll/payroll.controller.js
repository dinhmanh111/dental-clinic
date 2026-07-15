import { prisma } from '../../lib/prisma.js'
import { ApiError } from '../../utils/ApiError.js'
import { asyncHandler } from '../../utils/asyncHandler.js'
import {
  createBaseHourlyRateSchema,
  createDoctorCoefficientSchema,
  createPayrollSchema,
  doctorYearlyReportSchema,
  generatePayrollSchema,
  monthlyReportSchema,
  payrollSettingsSchema,
  updateDoctorCoefficientSchema,
  updatePayrollSchema,
  yearlyReportSchema,
} from './payroll.validation.js'

const PAYROLL_SETTINGS_KEY = 'payroll'

const defaultSettings = {
  baseHourlyRate: 200000,
  weekdayShiftCoefficients: {
    0: 1.5,
    1: 1,
    2: 1,
    3: 1,
    4: 1,
    5: 1,
    6: 1.3,
  },
  treatmentCoefficients: {
    'Khám tổng quát': 0.02,
    'Cạo vôi răng': 0.03,
    'Trám răng': 0.05,
    'Nhổ răng': 0.08,
    'Điều trị tủy': 0.1,
    'Bọc răng sứ': 0.08,
    'Cấy ghép Implant': 0.12,
    'Chỉnh nha': 0.1,
    'Tẩy trắng răng': 0.05,
    'Dịch vụ khác': 0.05,
  },
  overtime: {
    enabled: true,
    thresholdHoursPerShift: 8,
    coefficient: 1.5,
  },
}

const payrollInclude = {
  doctor: true,
  items: {
    include: {
      doctorSchedule: {
        include: {
          workShift: true,
          difficulties: {
            include: {
              patient: true,
            },
          },
        },
      },
    },
    orderBy: { createdAt: 'asc' },
  },
}

const toMinutes = (value) => {
  const [hour, minute] = value.split(':').map(Number)
  return hour * 60 + minute
}

const calculateActualHours = (workShift) => (toMinutes(workShift.endTime) - toMinutes(workShift.startTime)) / 60

const getPeriodRange = (month, year) => ({
  start: new Date(Number(year), Number(month) - 1, 1),
  end: new Date(Number(year), Number(month), 0, 23, 59, 59, 999),
})

const getPayrollSettings = async () => {
  const setting = await prisma.payrollSetting.findUnique({ where: { key: PAYROLL_SETTINGS_KEY } })

  return {
    ...defaultSettings,
    ...(setting?.value || {}),
    weekdayShiftCoefficients: {
      ...defaultSettings.weekdayShiftCoefficients,
      ...(setting?.value?.weekdayShiftCoefficients || {}),
    },
    treatmentCoefficients: {
      ...defaultSettings.treatmentCoefficients,
      ...(setting?.value?.treatmentCoefficients || {}),
    },
    overtime: {
      ...defaultSettings.overtime,
      ...(setting?.value?.overtime || {}),
    },
  }
}

const savePayrollSettings = async (settings) =>
  prisma.payrollSetting.upsert({
    where: { key: PAYROLL_SETTINGS_KEY },
    update: { value: settings },
    create: { key: PAYROLL_SETTINGS_KEY, value: settings },
  })

const getPayrollBreakdown = (payroll) => {
  const items = payroll.items || []
  const overtimeBonus = items.reduce((sum, item) => sum + Number(item.overtimeBonus || 0), 0)
  const bonus = Number(payroll.bonus || 0)

  return {
    baseSalary: Number(payroll.baseSalary || 0),
    treatmentBonus: Math.max(bonus - overtimeBonus, 0),
    overtimeBonus,
    deductions: Number(payroll.deductions || 0),
    totalSalary: Number(payroll.netSalary || 0),
    totalWorkingHours: items.reduce((sum, item) => sum + Number(item.actualHours || 0), 0),
  }
}

const enrichPayroll = (payroll) => ({
  ...payroll,
  breakdown: getPayrollBreakdown(payroll),
})

const buildPayrollItems = ({ schedules, settings, doctorCoefficient }) => {
  return schedules.map((schedule) => {
    const actualHours = calculateActualHours(schedule.workShift)
    const workShiftCoefficient = Number(schedule.workShift.coefficient || 1)
    const shiftCoefficient = workShiftCoefficient
    const patientCoefficientTotal = (schedule.difficulties || []).reduce((sum, difficulty) => sum + Number(difficulty.coefficient || 0), 0)
    // Formula: payment = converted hours * doctor degree coefficient * hourly rate.
    const convertedHours = actualHours * (shiftCoefficient + patientCoefficientTotal)
    const shiftPayment = convertedHours * doctorCoefficient * Number(settings.baseHourlyRate)

    return {
      doctorScheduleId: schedule.id,
      actualHours,
      shiftCoefficient,
      patientCoefficientTotal,
      convertedHours,
      doctorCoefficient,
      hourlyRate: Number(settings.baseHourlyRate),
      baseSalary: 0,
      treatmentBonus: 0,
      overtimeBonus: shiftPayment,
      amount: shiftPayment,
    }
  })
}

const getDoctorCoefficientValue = ({ doctor, doctorCoefficientRecord }) => {
  if (!doctorCoefficientRecord) {
    throw new ApiError(
      409,
      `Chưa cấu hình hệ số bác sĩ cho học hàm/học vị "${doctor.degree}". Vui lòng vào Bảng lương > Cấu hình để cập nhật.`,
    )
  }

  return Number(doctorCoefficientRecord.coefficient)
}

export const getSettings = asyncHandler(async (req, res) => {
  res.json({ data: await getPayrollSettings() })
})

export const updateSettings = asyncHandler(async (req, res) => {
  const payload = payrollSettingsSchema.parse(req.body)
  const settings = await savePayrollSettings(payload)

  await prisma.baseHourlyRate.create({
    data: {
      amount: payload.baseHourlyRate,
      startDate: new Date(),
      note: 'Cập nhật từ cấu hình bảng lương',
    },
  })

  res.json({ data: settings.value })
})

export const generate = asyncHandler(async (req, res) => {
  const payload = generatePayrollSchema.parse(req.body)
  const { start, end } = getPeriodRange(payload.periodMonth, payload.periodYear)
  const doctor = await prisma.doctor.findUnique({ where: { id: payload.doctorId } })

  if (!doctor) {
    throw new ApiError(404, 'Không tìm thấy bác sĩ')
  }

  const existing = await prisma.payroll.findUnique({
    where: {
      doctorId_periodMonth_periodYear: {
        doctorId: payload.doctorId,
        periodMonth: payload.periodMonth,
        periodYear: payload.periodYear,
      },
    },
    include: { items: true },
  })

  if (existing?.status === 'PAID') {
    throw new ApiError(409, 'Phiếu lương tháng này đã chi trả, không thể tính lại.')
  }

  const [settings, schedules, doctorCoefficientRecord] = await Promise.all([
    getPayrollSettings(),
    prisma.doctorSchedule.findMany({
      where: {
        doctorId: payload.doctorId,
        workDate: { gte: start, lte: end },
        status: { not: 'CANCELLED' },
      },
      include: {
        workShift: true,
        difficulties: true,
      },
      orderBy: { workDate: 'asc' },
    }),
    prisma.doctorCoefficient.findFirst({
      where: {
        degree: doctor.degree,
        status: 'ACTIVE',
      },
    }),
  ])

  if (schedules.length === 0) {
    throw new ApiError(409, 'Không có ca làm việc hợp lệ để lập phiếu lương')
  }

  const doctorCoefficient = getDoctorCoefficientValue({ doctor, doctorCoefficientRecord })
  const items = buildPayrollItems({ schedules, settings, doctorCoefficient })
  const shiftPaymentTotal = items.reduce((sum, item) => sum + item.amount, 0)

  const data = existing
    ? await prisma.$transaction(async (tx) => {
        await tx.payrollItem.deleteMany({ where: { payrollId: existing.id } })

        return tx.payroll.update({
          where: { id: existing.id },
          data: {
            baseSalary: 0,
            bonus: shiftPaymentTotal,
            deductions: 0,
            netSalary: shiftPaymentTotal,
            status: 'PENDING',
            paidAt: null,
            items: {
              create: items,
            },
          },
          include: payrollInclude,
        })
      })
    : await prisma.payroll.create({
        data: {
          doctorId: payload.doctorId,
          periodMonth: payload.periodMonth,
          periodYear: payload.periodYear,
          baseSalary: 0,
          bonus: shiftPaymentTotal,
          deductions: 0,
          netSalary: shiftPaymentTotal,
          status: 'PENDING',
          items: {
            create: items,
          },
        },
        include: payrollInclude,
      })

  res.status(existing ? 200 : 201).json({
    data: {
      ...enrichPayroll(data),
      recalculated: Boolean(existing),
    },
  })
})

export const monthly = asyncHandler(async (req, res) => {
  const params = monthlyReportSchema.parse(req.query)
  const payrolls = await prisma.payroll.findMany({
    where: {
      periodMonth: params.month,
      periodYear: params.year,
      status: { not: 'CANCELLED' },
    },
    include: payrollInclude,
    orderBy: { netSalary: 'desc' },
  })
  const enrichedPayrolls = payrolls.map(enrichPayroll)

  res.json({
    data: {
      month: params.month,
      year: params.year,
      payrolls: enrichedPayrolls,
      totalDoctors: enrichedPayrolls.length,
      totalSalary: enrichedPayrolls.reduce((sum, payroll) => sum + payroll.breakdown.totalSalary, 0),
      treatmentBonusTotal: enrichedPayrolls.reduce((sum, payroll) => sum + payroll.breakdown.treatmentBonus, 0),
      overtimeTotal: enrichedPayrolls.reduce((sum, payroll) => sum + payroll.breakdown.overtimeBonus, 0),
      totalWorkingHours: enrichedPayrolls.reduce((sum, payroll) => sum + payroll.breakdown.totalWorkingHours, 0),
    },
  })
})

export const yearly = asyncHandler(async (req, res) => {
  const params = yearlyReportSchema.parse(req.query)
  const payrolls = await prisma.payroll.findMany({
    where: {
      periodYear: params.year,
      status: { not: 'CANCELLED' },
    },
    include: payrollInclude,
    orderBy: [{ doctorId: 'asc' }, { periodMonth: 'asc' }],
  })
  const enrichedPayrolls = payrolls.map(enrichPayroll)
  const doctors = new Map()

  enrichedPayrolls.forEach((payroll) => {
    const current = doctors.get(payroll.doctorId) || {
      doctor: payroll.doctor,
      totalSalary: 0,
      treatmentBonusTotal: 0,
      overtimeTotal: 0,
      monthly: Array.from({ length: 12 }, (_, index) => ({ month: index + 1, totalSalary: 0 })),
    }

    current.totalSalary += payroll.breakdown.totalSalary
    current.treatmentBonusTotal += payroll.breakdown.treatmentBonus
    current.overtimeTotal += payroll.breakdown.overtimeBonus
    current.monthly[payroll.periodMonth - 1] = {
      month: payroll.periodMonth,
      totalSalary: payroll.breakdown.totalSalary,
      payroll,
    }
    doctors.set(payroll.doctorId, current)
  })

  const doctorSummaries = Array.from(doctors.values())

  res.json({
    data: {
      year: params.year,
      doctors: doctorSummaries,
      totalSalary: doctorSummaries.reduce((sum, item) => sum + item.totalSalary, 0),
      treatmentBonusTotal: doctorSummaries.reduce((sum, item) => sum + item.treatmentBonusTotal, 0),
      overtimeTotal: doctorSummaries.reduce((sum, item) => sum + item.overtimeTotal, 0),
    },
  })
})

export const doctorYearly = asyncHandler(async (req, res) => {
  const params = doctorYearlyReportSchema.parse(req.query)
  const doctorId = Number(req.params.doctorId)
  const payrolls = await prisma.payroll.findMany({
    where: {
      doctorId,
      periodYear: params.year,
      status: { not: 'CANCELLED' },
    },
    include: payrollInclude,
    orderBy: { periodMonth: 'asc' },
  })
  const enrichedPayrolls = payrolls.map(enrichPayroll)
  const monthly = Array.from({ length: 12 }, (_, index) => {
    const month = index + 1
    const payroll = enrichedPayrolls.find((item) => item.periodMonth === month)

    return {
      month,
      totalSalary: payroll?.breakdown.totalSalary || 0,
      treatmentBonus: payroll?.breakdown.treatmentBonus || 0,
      overtimeBonus: payroll?.breakdown.overtimeBonus || 0,
      payroll,
    }
  })

  res.json({
    data: {
      doctorId,
      year: params.year,
      monthly,
      totalSalary: monthly.reduce((sum, item) => sum + item.totalSalary, 0),
      treatmentBonusTotal: monthly.reduce((sum, item) => sum + item.treatmentBonus, 0),
      overtimeTotal: monthly.reduce((sum, item) => sum + item.overtimeBonus, 0),
    },
  })
})

export const list = asyncHandler(async (req, res) => {
  const { doctorId, month, year, status } = req.query
  const data = await prisma.payroll.findMany({
    where: {
      ...(doctorId ? { doctorId: Number(doctorId) } : {}),
      ...(month ? { periodMonth: Number(month) } : {}),
      ...(year ? { periodYear: Number(year) } : {}),
      ...(status ? { status } : {}),
    },
    include: payrollInclude,
    orderBy: [{ periodYear: 'desc' }, { periodMonth: 'desc' }],
  })

  res.json({ data: data.map(enrichPayroll) })
})

export const getById = asyncHandler(async (req, res) => {
  const data = await prisma.payroll.findUnique({
    where: { id: Number(req.params.id) },
    include: payrollInclude,
  })

  if (!data) {
    throw new ApiError(404, 'Không tìm thấy phiếu lương')
  }

  res.json({ data: enrichPayroll(data) })
})

export const create = asyncHandler(async (req, res) => {
  const payload = createPayrollSchema.parse(req.body)
  const data = await prisma.payroll.create({
    data: payload,
    include: payrollInclude,
  })

  res.status(201).json({ data: enrichPayroll(data) })
})

export const update = asyncHandler(async (req, res) => {
  const payload = updatePayrollSchema.parse(req.body)
  const current = await prisma.payroll.findUnique({ where: { id: Number(req.params.id) } })

  if (!current) {
    throw new ApiError(404, 'Không tìm thấy phiếu lương')
  }

  if (current.status === 'PAID') {
    throw new ApiError(409, 'Không thể sửa phiếu lương đã chi trả')
  }

  const data = await prisma.payroll.update({
    where: { id: Number(req.params.id) },
    data: payload,
    include: payrollInclude,
  })

  res.json({ data: enrichPayroll(data) })
})

export const remove = asyncHandler(async (req, res) => {
  const data = await prisma.payroll.update({
    where: { id: Number(req.params.id) },
    data: { status: 'CANCELLED' },
    include: payrollInclude,
  })

  res.json({ data: enrichPayroll(data) })
})

export const listBaseHourlyRates = asyncHandler(async (req, res) => {
  const data = await prisma.baseHourlyRate.findMany({ orderBy: { startDate: 'desc' } })
  res.json({ data })
})

export const createBaseHourlyRate = asyncHandler(async (req, res) => {
  const payload = createBaseHourlyRateSchema.parse(req.body)
  const data = await prisma.baseHourlyRate.create({ data: payload })
  res.status(201).json({ data })
})

export const listDoctorCoefficients = asyncHandler(async (req, res) => {
  const data = await prisma.doctorCoefficient.findMany({
    orderBy: [{ status: 'asc' }, { degree: 'asc' }],
  })

  res.json({ data })
})

export const listTreatmentCoefficients = asyncHandler(async (req, res) => {
  const settings = await getPayrollSettings()
  const data = Object.entries(settings.treatmentCoefficients).map(([name, coefficient]) => ({
    name,
    coefficient,
  }))

  res.json({ data })
})

export const createDoctorCoefficient = asyncHandler(async (req, res) => {
  const payload = createDoctorCoefficientSchema.parse(req.body)
  const data = await prisma.doctorCoefficient.create({ data: payload })
  res.status(201).json({ data })
})

export const updateDoctorCoefficient = asyncHandler(async (req, res) => {
  const payload = updateDoctorCoefficientSchema.parse(req.body)
  const data = await prisma.doctorCoefficient.update({
    where: { id: Number(req.params.id) },
    data: payload,
  })

  res.json({ data })
})

export const confirm = asyncHandler(async (req, res) => {
  const data = await prisma.payroll.update({
    where: { id: Number(req.params.id) },
    data: {
      status: 'PAID',
      paidAt: new Date(),
    },
    include: payrollInclude,
  })

  res.json({ data: enrichPayroll(data) })
})

export const cancel = asyncHandler(async (req, res) => {
  const data = await prisma.payroll.update({
    where: { id: Number(req.params.id) },
    data: { status: 'CANCELLED' },
    include: payrollInclude,
  })

  res.json({ data: enrichPayroll(data) })
})

export const monthlyReport = monthly
export const yearlyReport = yearly
export const doctorYearlyReport = doctorYearly

export default {
  getSettings,
  updateSettings,
  monthly,
  yearly,
  doctorYearly,
  list,
  getById,
  create,
  update,
  remove,
  listBaseHourlyRates,
  createBaseHourlyRate,
  listDoctorCoefficients,
  listTreatmentCoefficients,
  createDoctorCoefficient,
  updateDoctorCoefficient,
  generate,
  confirm,
  cancel,
  monthlyReport,
  doctorYearlyReport,
  yearlyReport,
}
