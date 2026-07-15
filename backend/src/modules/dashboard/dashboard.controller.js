import { prisma } from '../../lib/prisma.js'
import { asyncHandler } from '../../utils/asyncHandler.js'

const startOfDay = (date) => {
  const value = new Date(date)
  value.setHours(0, 0, 0, 0)
  return value
}

const endOfDay = (date) => {
  const value = new Date(date)
  value.setHours(23, 59, 59, 999)
  return value
}

const startOfMonth = (date) => new Date(date.getFullYear(), date.getMonth(), 1)

const endOfMonth = (date) => new Date(date.getFullYear(), date.getMonth() + 1, 0, 23, 59, 59, 999)

const addDays = (date, days) => {
  const value = new Date(date)
  value.setDate(value.getDate() + days)
  return value
}

const addMonths = (date, months) => {
  const value = new Date(date)
  value.setMonth(value.getMonth() + months)
  return value
}

const appointmentStatuses = ['SCHEDULED', 'CONFIRMED', 'COMPLETED', 'CANCELLED']

const getRevenueTrend = (payments, startDate) =>
  Array.from({ length: 6 }, (_, index) => {
    const date = startOfMonth(addMonths(startDate, index))
    const end = endOfMonth(date)
    const value = payments
      .filter((payment) => payment.paidAt >= date && payment.paidAt <= end)
      .reduce((sum, payment) => sum + Number(payment.amount || 0), 0)

    return {
      label: `T${date.getMonth() + 1}`,
      month: date.getMonth() + 1,
      year: date.getFullYear(),
      value,
    }
  })

const getAppointmentTrend = (appointments, startDate) =>
  Array.from({ length: 6 }, (_, index) => {
    const date = startOfMonth(addMonths(startDate, index))
    const end = endOfMonth(date)

    return {
      label: `T${date.getMonth() + 1}`,
      month: date.getMonth() + 1,
      year: date.getFullYear(),
      count: appointments.filter((appointment) => appointment.scheduledAt >= date && appointment.scheduledAt <= end).length,
    }
  })

const getRecentActivities = ({ patients, appointments, treatments, invoices }) =>
  [
    ...patients.map((patient) => ({
      id: `patient-${patient.id}`,
      type: 'PATIENT',
      title: `Bệnh nhân mới: ${patient.fullName}`,
      description: patient.phone,
      createdAt: patient.createdAt,
    })),
    ...appointments.map((appointment) => ({
      id: `appointment-${appointment.id}`,
      type: 'APPOINTMENT',
      title: `Lịch hẹn: ${appointment.patient?.fullName || 'Bệnh nhân'}`,
      description: appointment.doctor?.fullName || 'Chưa có bác sĩ',
      createdAt: appointment.createdAt,
    })),
    ...treatments.map((treatment) => ({
      id: `treatment-${treatment.id}`,
      type: 'TREATMENT',
      title: `Điều trị: ${treatment.name}`,
      description: treatment.patient?.fullName || 'Bệnh nhân',
      createdAt: treatment.createdAt,
    })),
    ...invoices.map((invoice) => ({
      id: `invoice-${invoice.id}`,
      type: 'INVOICE',
      title: `Hóa đơn: ${invoice.invoiceNo}`,
      description: `${invoice.patient?.fullName || 'Bệnh nhân'} • ${Number(invoice.total || 0).toLocaleString('vi-VN')}đ`,
      createdAt: invoice.createdAt,
    })),
  ]
    .sort((left, right) => new Date(right.createdAt) - new Date(left.createdAt))
    .slice(0, 8)

export const summary = asyncHandler(async (req, res) => {
  const now = new Date()
  const todayStart = startOfDay(now)
  const todayEnd = endOfDay(now)
  const monthStart = startOfMonth(now)
  const monthEnd = endOfMonth(now)
  const chartStart = startOfDay(addDays(now, -6))
  const trendStart = startOfMonth(addMonths(now, -5))

  if (req.user.role === 'DOCTOR') {
    if (!req.user.doctorId) {
      res.json({
        data: {
          totalPatients: 0,
          todaysAppointments: 0,
          monthlyRevenue: 0,
          activeDoctors: 1,
          pendingInvoices: 0,
          recentPatients: [],
          upcomingAppointments: [],
          revenueChartData: [],
          appointmentStatusStatistics: appointmentStatuses.map((status) => ({ status, count: 0 })),
        },
      })
      return
    }

    const [totalPatients, todaysAppointments, recentPatients, upcomingAppointments, statusGroups, doctorAppointments, doctorTreatments] = await Promise.all([
      prisma.patient.count({
        where: {
          OR: [{ appointments: { some: { doctorId: req.user.doctorId } } }, { treatments: { some: { doctorId: req.user.doctorId } } }],
        },
      }),
      prisma.appointment.count({
        where: {
          doctorId: req.user.doctorId,
          scheduledAt: {
            gte: todayStart,
            lte: todayEnd,
          },
        },
      }),
      prisma.patient.findMany({
        where: {
          OR: [{ appointments: { some: { doctorId: req.user.doctorId } } }, { treatments: { some: { doctorId: req.user.doctorId } } }],
        },
        orderBy: { createdAt: 'desc' },
        take: 5,
      }),
      prisma.appointment.findMany({
        where: {
          doctorId: req.user.doctorId,
          scheduledAt: { gte: now },
          status: { in: ['SCHEDULED', 'CONFIRMED'] },
        },
        include: {
          patient: true,
          doctor: true,
        },
        orderBy: { scheduledAt: 'asc' },
        take: 6,
      }),
      prisma.appointment.groupBy({
        by: ['status'],
        where: { doctorId: req.user.doctorId },
        _count: { status: true },
      }),
      prisma.appointment.findMany({
        where: { doctorId: req.user.doctorId, scheduledAt: { gte: trendStart, lte: monthEnd } },
        select: { scheduledAt: true },
      }),
      prisma.treatment.findMany({
        where: { doctorId: req.user.doctorId },
        include: { patient: true },
        orderBy: { createdAt: 'desc' },
        take: 8,
      }),
    ])

    res.json({
      data: {
        totalPatients,
        todaysAppointments,
        monthlyRevenue: 0,
        activeDoctors: 1,
        pendingInvoices: 0,
        recentPatients,
        upcomingAppointments,
        revenueChartData: Array.from({ length: 7 }, (_, index) => {
          const date = startOfDay(addDays(chartStart, index))

          return {
            label: date.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit' }),
            date: date.toISOString(),
            value: 0,
          }
        }),
        appointmentStatusStatistics: appointmentStatuses.map((status) => ({
          status,
          count: statusGroups.find((item) => item.status === status)?._count.status || 0,
        })),
        revenueTrend: getRevenueTrend([], trendStart),
        appointmentTrend: getAppointmentTrend(doctorAppointments, trendStart),
        topDoctors: [],
        topServices: [],
        recentActivities: getRecentActivities({
          patients: recentPatients,
          appointments: upcomingAppointments,
          treatments: doctorTreatments,
          invoices: [],
        }),
      },
    })
    return
  }

  const [
    totalPatients,
    todaysAppointments,
    activeDoctors,
    pendingInvoices,
    recentPatients,
    upcomingAppointments,
    monthlyPayments,
    chartPayments,
    statusGroups,
    trendPayments,
    trendAppointments,
    topDoctorGroups,
    topTreatmentGroups,
    recentTreatments,
    recentInvoices,
  ] = await Promise.all([
    prisma.patient.count(),
    prisma.appointment.count({
      where: {
        scheduledAt: {
          gte: todayStart,
          lte: todayEnd,
        },
      },
    }),
    prisma.doctor.count({ where: { status: 'ACTIVE' } }),
    prisma.invoice.count({ where: { status: { in: ['UNPAID', 'PARTIALLY_PAID'] } } }),
    prisma.patient.findMany({
      orderBy: { createdAt: 'desc' },
      take: 5,
    }),
    prisma.appointment.findMany({
      where: {
        scheduledAt: { gte: now },
        status: { in: ['SCHEDULED', 'CONFIRMED'] },
      },
      include: {
        patient: true,
        doctor: true,
      },
      orderBy: { scheduledAt: 'asc' },
      take: 6,
    }),
    prisma.payment.findMany({
      where: {
        paidAt: {
          gte: monthStart,
          lte: monthEnd,
        },
        invoice: {
          status: { not: 'VOID' },
        },
      },
      select: { amount: true },
    }),
    prisma.payment.findMany({
      where: {
        paidAt: { gte: chartStart, lte: todayEnd },
        invoice: {
          status: { not: 'VOID' },
        },
      },
      select: {
        amount: true,
        paidAt: true,
      },
    }),
    prisma.appointment.groupBy({
      by: ['status'],
      _count: { status: true },
    }),
    prisma.payment.findMany({
      where: {
        paidAt: { gte: trendStart, lte: monthEnd },
        invoice: { status: { not: 'VOID' } },
      },
      select: { amount: true, paidAt: true },
    }),
    prisma.appointment.findMany({
      where: { scheduledAt: { gte: trendStart, lte: monthEnd } },
      select: { scheduledAt: true },
    }),
    prisma.treatment.groupBy({
      by: ['doctorId'],
      where: {
        doctorId: { not: null },
        createdAt: { gte: trendStart, lte: monthEnd },
        status: { not: 'CANCELLED' },
      },
      _count: { doctorId: true },
      _sum: { estimatedCost: true },
      orderBy: { _count: { doctorId: 'desc' } },
      take: 5,
    }),
    prisma.treatment.groupBy({
      by: ['name'],
      where: {
        createdAt: { gte: trendStart, lte: monthEnd },
        status: { not: 'CANCELLED' },
      },
      _count: { name: true },
      _sum: { estimatedCost: true },
      orderBy: { _count: { name: 'desc' } },
      take: 5,
    }),
    prisma.treatment.findMany({
      include: { patient: true },
      orderBy: { createdAt: 'desc' },
      take: 8,
    }),
    prisma.invoice.findMany({
      include: { patient: true },
      orderBy: { createdAt: 'desc' },
      take: 8,
    }),
  ])

  const doctorIds = topDoctorGroups.map((item) => item.doctorId).filter(Boolean)
  const topDoctorProfiles = doctorIds.length
    ? await prisma.doctor.findMany({
        where: { id: { in: doctorIds } },
      })
    : []

  const topDoctors = topDoctorGroups.map((item) => ({
    doctor: topDoctorProfiles.find((doctor) => doctor.id === item.doctorId),
    treatmentCount: item._count.doctorId,
    revenue: Number(item._sum.estimatedCost || 0),
  }))

  const topServices = topTreatmentGroups.map((item) => ({
    name: item.name,
    treatmentCount: item._count.name,
    revenue: Number(item._sum.estimatedCost || 0),
  }))

  const revenueChartData = Array.from({ length: 7 }, (_, index) => {
    const date = startOfDay(addDays(chartStart, index))
    const nextDate = endOfDay(date)
    const value = chartPayments
      .filter((payment) => payment.paidAt >= date && payment.paidAt <= nextDate)
      .reduce((sum, payment) => sum + Number(payment.amount || 0), 0)

    return {
      label: date.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit' }),
      date: date.toISOString(),
      value,
    }
  })

  const appointmentStatusStatistics = appointmentStatuses.map((status) => ({
    status,
    count: statusGroups.find((item) => item.status === status)?._count.status || 0,
  }))

  res.json({
    data: {
      totalPatients,
      todaysAppointments,
      monthlyRevenue: monthlyPayments.reduce((sum, payment) => sum + Number(payment.amount || 0), 0),
      activeDoctors,
      pendingInvoices,
      recentPatients,
      upcomingAppointments,
      revenueChartData,
      appointmentStatusStatistics,
      revenueTrend: getRevenueTrend(trendPayments, trendStart),
      appointmentTrend: getAppointmentTrend(trendAppointments, trendStart),
      topDoctors,
      topServices,
      recentActivities: getRecentActivities({
        patients: recentPatients,
        appointments: upcomingAppointments,
        treatments: recentTreatments,
        invoices: recentInvoices,
      }),
    },
  })
})

export default {
  summary,
}
