import 'dotenv/config'
import bcrypt from 'bcrypt'
import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

const firstNames = ['Nguyễn', 'Trần', 'Lê', 'Phạm', 'Hoàng', 'Huỳnh', 'Võ', 'Đặng', 'Bùi', 'Đỗ', 'Hồ', 'Ngô', 'Dương', 'Lý']
const middleNames = ['Văn', 'Thị', 'Minh', 'Thanh', 'Quang', 'Hoài', 'Gia', 'Hữu', 'Anh', 'Bảo']
const lastNames = ['An', 'Bình', 'Chi', 'Dũng', 'Hà', 'Hải', 'Hạnh', 'Khoa', 'Linh', 'Long', 'Mai', 'Nam', 'Ngọc', 'Phúc', 'Quân', 'Trang', 'Tuấn', 'Vy']
const specialties = ['Chỉnh nha', 'Nha chu', 'Phẫu thuật nha khoa', 'Nội nha', 'Phục hình răng', 'Nha khoa tổng quát']
const degrees = ['Đại học', 'Thạc sĩ', 'Tiến sĩ', 'Phó giáo sư', 'Giáo sư']
const degreeCoefficients = {
  'Đại học': 1.3,
  'Thạc sĩ': 1.5,
  'Tiến sĩ': 1.7,
  'Phó giáo sư': 2.0,
  'Giáo sư': 2.5,
}
const treatmentTypes = ['Khám tổng quát', 'Cạo vôi răng', 'Trám răng', 'Nhổ răng', 'Điều trị tủy', 'Bọc răng sứ', 'Cấy ghép Implant', 'Chỉnh nha', 'Tẩy trắng răng', 'Dịch vụ khác']
const treatmentCosts = {
  'Khám tổng quát': 200000,
  'Cạo vôi răng': 350000,
  'Trám răng': 900000,
  'Nhổ răng': 1200000,
  'Điều trị tủy': 2500000,
  'Bọc răng sứ': 4500000,
  'Cấy ghép Implant': 18000000,
  'Chỉnh nha': 25000000,
  'Tẩy trắng răng': 1800000,
  'Dịch vụ khác': 700000,
}
const treatmentCoefficients = {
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
}
const teeth = ['18', '17', '16', '15', '14', '13', '12', '11', '21', '22', '23', '24', '25', '26', '27', '28', '48', '47', '46', '45', '44', '43', '42', '41', '31', '32', '33', '34', '35', '36', '37', '38']

const fullName = (index) => `${firstNames[index % firstNames.length]} ${middleNames[index % middleNames.length]} ${lastNames[index % lastNames.length]}`
const pickWorkShiftForDate = ({ workShifts, date, index }) => {
  const availableShifts = workShifts.filter((shift) => shift.status !== 'INACTIVE')
  return availableShifts[(date.getDay() + index) % availableShifts.length]
}
const addDays = (date, days) => {
  const value = new Date(date)
  value.setDate(value.getDate() + days)
  return value
}
const addHours = (date, hours) => {
  const value = new Date(date)
  value.setHours(value.getHours() + hours)
  return value
}
const invoiceNote = (item, treatmentId) =>
  JSON.stringify({
    note: 'Dữ liệu demo DentalPro.',
    treatmentRecordIds: treatmentId ? [treatmentId] : [],
    items: [item],
  })

const resetDatabase = async () => {
  await prisma.payrollItem.deleteMany()
  await prisma.payroll.deleteMany()
  await prisma.payment.deleteMany()
  await prisma.invoice.deleteMany()
  await prisma.shiftPatientDifficulty.deleteMany()
  await prisma.doctorSchedule.deleteMany()
  await prisma.treatment.deleteMany()
  await prisma.appointment.deleteMany()
  await prisma.holiday.deleteMany()
  await prisma.servicePrice.deleteMany()
  await prisma.service.deleteMany()
  await prisma.user.deleteMany()
  await prisma.patient.deleteMany()
  await prisma.doctor.deleteMany()
  await prisma.baseHourlyRate.deleteMany()
  await prisma.doctorCoefficient.deleteMany()
  await prisma.payrollSetting.deleteMany()
  await prisma.workShift.deleteMany()
}

const main = async () => {
  await resetDatabase()

  const passwordHash = await bcrypt.hash('password123', 12)
  const patients = []
  const doctors = []
  const appointments = []
  const treatments = []
  const schedules = []

  const workShifts = await Promise.all(
    [
      ['CA-SANG', 'Ca sáng', '08:00', '12:00', 1],
      ['CA-CHIEU', 'Ca chiều', '13:30', '17:30', 1],
      ['CA-TOI', 'Ca tối', '18:00', '21:00', 1.35],
    ].map(([code, name, startTime, endTime, coefficient]) =>
      prisma.workShift.create({
        data: { code, name, startTime, endTime, coefficient },
      }),
    ),
  )

  await prisma.baseHourlyRate.create({
    data: {
      amount: 200000,
      startDate: new Date('2026-01-01'),
      note: 'Mức tiền một giờ mặc định.',
    },
  })

  await prisma.payrollSetting.create({
    data: {
      key: 'payroll',
      value: {
        baseHourlyRate: 200000,
        weekdayShiftCoefficients: { 0: 1.5, 1: 1, 2: 1, 3: 1, 4: 1, 5: 1, 6: 1.3 },
        treatmentCoefficients,
        overtime: { enabled: true, thresholdHoursPerShift: 8, coefficient: 1.5 },
      },
    },
  })

  await Promise.all(
    [
      ['Đại học', 1.3],
      ['Thạc sĩ', 1.5],
      ['Tiến sĩ', 1.7],
      ['Phó giáo sư', 2.0],
      ['Giáo sư', 2.5],
    ].map(([degree, coefficient]) => prisma.doctorCoefficient.create({ data: { degree, coefficient, status: 'ACTIVE' } })),
  )

  const services = await Promise.all(
    treatmentTypes.map((type, index) =>
      prisma.service.create({
        data: {
          code: `DV-${String(index + 1).padStart(3, '0')}`,
          name: type,
          description: `${type} tại phòng khám DentalPro.`,
          status: 'ACTIVE',
          prices: {
            create: {
              price: treatmentCosts[type],
              startDate: new Date('2026-01-01'),
              note: 'Giá demo năm 2026.',
            },
          },
        },
      }),
    ),
  )

  for (let index = 0; index < 10; index += 1) {
    const doctor = await prisma.doctor.create({
      data: {
        code: `BS-${String(index + 1).padStart(3, '0')}`,
        fullName: `${degrees[index % degrees.length] === 'Giáo sư' ? 'GS.' : 'BS.'} ${fullName(index + 3)}`,
        specialty: specialties[index % specialties.length],
        degree: degrees[index % degrees.length],
        phone: `09${String(12000000 + index * 13721).slice(0, 8)}`,
        email: `doctor${index + 1}@dentalpro.vn`,
        status: 'ACTIVE',
        hireDate: new Date(2018 + (index % 6), index % 12, 10),
      },
    })
    doctors.push(doctor)
  }

  await prisma.user.createMany({
    data: [
      { name: 'DentalPro Admin', email: 'admin@dentalpro.com', passwordHash, role: 'ADMIN' },
      { name: 'Lễ tân DentalPro', email: 'reception@dentalpro.com', passwordHash, role: 'RECEPTIONIST' },
      { name: 'Kế toán DentalPro', email: 'accountant@dentalpro.com', passwordHash, role: 'ACCOUNTANT' },
      { name: 'Bác sĩ DentalPro', email: 'doctor@dentalpro.com', passwordHash, role: 'DOCTOR', doctorId: doctors[0].id },
    ],
  })

  for (let index = 0; index < 50; index += 1) {
    const patient = await prisma.patient.create({
      data: {
        code: `BN-${String(index + 1).padStart(4, '0')}`,
        fullName: fullName(index),
        gender: index % 3 === 0 ? 'FEMALE' : index % 3 === 1 ? 'MALE' : 'OTHER',
        dateOfBirth: new Date(1975 + (index % 30), index % 12, (index % 27) + 1),
        phone: `09${String(30000000 + index * 19317).slice(0, 8)}`,
        email: `benhnhan${index + 1}@example.com`,
        address: `${(index % 20) + 1} Nguyễn Huệ, Quận ${(index % 12) + 1}, TP. Hồ Chí Minh`,
        status: index % 8 === 0 ? 'NEW' : 'ACTIVE',
        notes: index % 5 === 0 ? 'Cần nhắc lịch tái khám định kỳ.' : 'Dữ liệu demo DentalPro.',
      },
    })
    patients.push(patient)
  }

  await prisma.user.create({
    data: {
      name: patients[0].fullName,
      email: 'customer@dentalpro.com',
      passwordHash,
      role: 'CUSTOMER',
      patientId: patients[0].id,
    },
  })

  for (let index = 0; index < 100; index += 1) {
    const patient = patients[index % patients.length]
    const doctor = doctors[index % doctors.length]
    const scheduledAt =
      index < 14
        ? addHours(addDays(new Date('2026-05-27T08:00:00'), index % 7), Math.floor(index / 7) * 3)
        : addHours(addDays(new Date('2026-01-05T08:00:00'), index * 2), index % 9)
    const appointment = await prisma.appointment.create({
      data: {
        patientId: patient.id,
        doctorId: doctor.id,
        scheduledAt,
        durationMinutes: [30, 45, 60, 90][index % 4],
        status: ['SCHEDULED', 'CONFIRMED', 'COMPLETED', 'CANCELLED'][index % 4],
        reason: ['Khám tổng quát', 'Tái khám chỉnh nha', 'Đau răng', 'Làm sạch răng'][index % 4],
        notes: 'Lịch hẹn demo DentalPro.',
      },
    })
    appointments.push(appointment)
  }

  for (let index = 0; index < 100; index += 1) {
    const type = treatmentTypes[index % treatmentTypes.length]
    const treatment = await prisma.treatment.create({
      data: {
        patientId: patients[index % patients.length].id,
        doctorId: doctors[index % doctors.length].id,
        name: type,
        description: JSON.stringify({
          diagnosis: ['Sâu răng', 'Viêm lợi', 'Răng lệch khớp cắn', 'Ê buốt'][index % 4],
          procedureDescription: `Thực hiện ${type}.`,
          note: 'Theo dõi sau điều trị.',
        }),
        toothNumber: teeth[index % teeth.length],
        status: ['PLANNED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED'][index % 4],
        startDate: addDays(new Date('2026-01-03'), index * 2),
        endDate: index % 4 === 2 ? addDays(new Date('2026-01-03'), index * 2 + 7) : null,
        estimatedCost: treatmentCosts[type],
      },
    })
    treatments.push(treatment)
  }

  for (let index = 0; index < 50; index += 1) {
    const treatment = treatments[index]
    const quantity = 1
    const unitPrice = Number(treatment.estimatedCost || services[index % services.length]?.price || 500000)
    const item = {
      description: treatment.name,
      quantity,
      unitPrice,
      total: quantity * unitPrice,
    }
    const status = index < 7 ? 'PAID' : index % 5 === 0 ? 'UNPAID' : index % 5 === 1 ? 'PARTIALLY_PAID' : 'PAID'
    const issueDate = index < 7 ? addDays(new Date('2026-05-27'), index) : addDays(new Date('2026-01-10'), index * 3)
    const invoice = await prisma.invoice.create({
      data: {
        patientId: treatment.patientId,
        invoiceNo: `INV-2026-${String(index + 1).padStart(4, '0')}`,
        issueDate,
        dueDate: addDays(issueDate, 7),
        status,
        subtotal: item.total,
        discount: index % 7 === 0 ? 50000 : 0,
        tax: 0,
        total: Math.max(item.total - (index % 7 === 0 ? 50000 : 0), 0),
        notes: invoiceNote(item, treatment.id),
      },
    })

    if (status !== 'UNPAID') {
      await prisma.payment.create({
        data: {
          invoiceId: invoice.id,
          amount: status === 'PAID' ? invoice.total : Math.round(Number(invoice.total) * 0.45),
          paidAt: index < 7 ? issueDate : addDays(invoice.issueDate, index % 4),
          method: ['CASH', 'CARD', 'BANK_TRANSFER', 'OTHER'][index % 4],
          reference: `PAY-${String(index + 1).padStart(4, '0')}`,
          notes: 'Thanh toán demo.',
        },
      })
    }
  }

  for (let doctorIndex = 0; doctorIndex < doctors.length; doctorIndex += 1) {
    const doctor = doctors[doctorIndex]

    for (let month = 1; month <= 6; month += 1) {
      const workDate = new Date(2026, month - 1, 5 + (doctorIndex % 12))
      const shift = pickWorkShiftForDate({ workShifts, date: workDate, index: doctorIndex + month })
      const schedule = await prisma.doctorSchedule.create({
        data: {
          doctorId: doctor.id,
          workShiftId: shift.id,
          workDate,
          status: 'COMPLETED',
        },
      })
      schedules.push(schedule)

      const actualHours = (Number(shift.endTime.slice(0, 2)) * 60 + Number(shift.endTime.slice(3, 5)) - Number(shift.startTime.slice(0, 2)) * 60 - Number(shift.startTime.slice(3, 5))) / 60
      const patientCoefficientTotal = 0
      const doctorCoefficient = degreeCoefficients[doctor.degree] || 1
      const convertedHours = actualHours * (Number(shift.coefficient) + patientCoefficientTotal)
      const shiftPayment = convertedHours * doctorCoefficient * 200000
      const payroll = await prisma.payroll.create({
        data: {
          doctorId: doctor.id,
          periodMonth: month,
          periodYear: 2026,
          baseSalary: 0,
          bonus: shiftPayment,
          deductions: 0,
          netSalary: shiftPayment,
          status: month < 6 ? 'PAID' : 'PENDING',
          paidAt: month < 6 ? new Date(2026, month, 2) : null,
        },
      })

      await prisma.payrollItem.create({
        data: {
          payrollId: payroll.id,
          doctorScheduleId: schedule.id,
          actualHours,
          shiftCoefficient: shift.coefficient,
          patientCoefficientTotal,
          convertedHours,
          doctorCoefficient,
          hourlyRate: 200000,
          baseSalary: 0,
          treatmentBonus: 0,
          overtimeBonus: shiftPayment,
          amount: shiftPayment,
        },
      })
    }
  }

  await prisma.holiday.create({
    data: {
      date: new Date('2026-09-02'),
      reason: 'Quốc khánh',
      scope: 'CLINIC',
      status: 'ACTIVE',
    },
  })

  console.log('Seed completed: 50 patients, 10 doctors, 100 appointments, 100 treatments, 50 invoices, payroll records.')
}

main()
  .then(async () => {
    await prisma.$disconnect()
  })
  .catch(async (error) => {
    console.error(error)
    await prisma.$disconnect()
    process.exit(1)
  })
