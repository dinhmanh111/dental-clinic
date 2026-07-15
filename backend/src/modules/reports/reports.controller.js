import { prisma } from '../../lib/prisma.js'
import { asyncHandler } from '../../utils/asyncHandler.js'
import { reportSummarySchema } from './reports.validation.js'

const appointmentStatuses = ['SCHEDULED', 'CONFIRMED', 'COMPLETED', 'CANCELLED']
const treatmentStatuses = ['PLANNED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED']

const startOfYear = (year) => new Date(Number(year), 0, 1)
const endOfYear = (year) => new Date(Number(year), 11, 31, 23, 59, 59, 999)

const getRange = ({ year, startDate, endDate }) => {
  const selectedYear = Number(year || new Date().getFullYear())

  return {
    year: selectedYear,
    start: startDate || startOfYear(selectedYear),
    end: endDate || endOfYear(selectedYear),
  }
}

const sumAmounts = (items, field = 'amount') => items.reduce((sum, item) => sum + Number(item[field] || 0), 0)

export const summary = asyncHandler(async (req, res) => {
  const params = reportSummarySchema.parse(req.query)
  const { year, start, end } = getRange(params)
  const yearStart = startOfYear(year)
  const yearEnd = endOfYear(year)
  const currentYear = new Date().getFullYear()
  const yearRangeStart = startOfYear(currentYear - 4)
  const yearRangeEnd = endOfYear(currentYear)

  const [
    paymentsInRange,
    paymentsInYear,
    paymentsByYear,
    appointmentGroups,
    appointmentsInYear,
    doctorGroups,
    treatmentNameGroups,
    treatmentStatusGroups,
  ] = await Promise.all([
    prisma.payment.findMany({
      where: {
        paidAt: { gte: start, lte: end },
        invoice: { status: { not: 'VOID' } },
      },
      select: { amount: true, paidAt: true },
    }),
    prisma.payment.findMany({
      where: {
        paidAt: { gte: yearStart, lte: yearEnd },
        invoice: { status: { not: 'VOID' } },
      },
      select: { amount: true, paidAt: true },
    }),
    prisma.payment.findMany({
      where: {
        paidAt: { gte: yearRangeStart, lte: yearRangeEnd },
        invoice: { status: { not: 'VOID' } },
      },
      select: { amount: true, paidAt: true },
    }),
    prisma.appointment.groupBy({
      by: ['status'],
      where: { scheduledAt: { gte: start, lte: end } },
      _count: { status: true },
    }),
    prisma.appointment.findMany({
      where: { scheduledAt: { gte: yearStart, lte: yearEnd } },
      select: { scheduledAt: true },
    }),
    prisma.treatment.groupBy({
      by: ['doctorId'],
      where: {
        doctorId: { not: null },
        startDate: { gte: start, lte: end },
        status: { not: 'CANCELLED' },
      },
      _count: { doctorId: true },
      _sum: { estimatedCost: true },
      orderBy: { _count: { doctorId: 'desc' } },
      take: 10,
    }),
    prisma.treatment.groupBy({
      by: ['name'],
      where: { startDate: { gte: start, lte: end } },
      _count: { name: true },
      _sum: { estimatedCost: true },
      orderBy: { _count: { name: 'desc' } },
      take: 10,
    }),
    prisma.treatment.groupBy({
      by: ['status'],
      where: { startDate: { gte: start, lte: end } },
      _count: { status: true },
    }),
  ])

  const doctorIds = doctorGroups.map((item) => item.doctorId).filter(Boolean)
  const doctors = doctorIds.length ? await prisma.doctor.findMany({ where: { id: { in: doctorIds } } }) : []
  const revenueByMonth = Array.from({ length: 12 }, (_, index) => {
    const month = index + 1
    const monthRevenue = paymentsInYear
      .filter((payment) => {
        const paidAt = new Date(payment.paidAt)
        return paidAt.getMonth() === index
      })
      .reduce((sum, payment) => sum + Number(payment.amount || 0), 0)

    return { month, label: `T${month}`, revenue: monthRevenue }
  })
  const revenueByYear = Array.from({ length: 5 }, (_, index) => {
    const itemYear = currentYear - 4 + index
    const revenue = paymentsByYear
      .filter((payment) => new Date(payment.paidAt).getFullYear() === itemYear)
      .reduce((sum, payment) => sum + Number(payment.amount || 0), 0)

    return { year: itemYear, revenue }
  })
  const appointmentsByMonth = Array.from({ length: 12 }, (_, index) => ({
    month: index + 1,
    label: `T${index + 1}`,
    count: appointmentsInYear.filter((appointment) => new Date(appointment.scheduledAt).getMonth() === index).length,
  }))

  res.json({
    data: {
      filters: {
        year,
        startDate: start.toISOString(),
        endDate: end.toISOString(),
      },
      totals: {
        revenue: sumAmounts(paymentsInRange),
        appointments: appointmentGroups.reduce((sum, item) => sum + item._count.status, 0),
        treatments: treatmentNameGroups.reduce((sum, item) => sum + item._count.name, 0),
      },
      revenueByMonth,
      revenueByYear,
      appointmentStatistics: {
        byStatus: appointmentStatuses.map((status) => ({
          status,
          count: appointmentGroups.find((item) => item.status === status)?._count.status || 0,
        })),
        byMonth: appointmentsByMonth,
      },
      doctorPerformance: doctorGroups.map((item) => ({
        doctor: doctors.find((doctor) => doctor.id === item.doctorId),
        treatmentCount: item._count.doctorId,
        revenue: Number(item._sum.estimatedCost || 0),
      })),
      treatmentStatistics: {
        byType: treatmentNameGroups.map((item) => ({
          name: item.name,
          count: item._count.name,
          revenue: Number(item._sum.estimatedCost || 0),
        })),
        byStatus: treatmentStatuses.map((status) => ({
          status,
          count: treatmentStatusGroups.find((item) => item.status === status)?._count.status || 0,
        })),
      },
    },
  })
})

export default {
  summary,
}
