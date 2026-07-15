import { prisma } from '../../lib/prisma.js'
import { ApiError } from '../../utils/ApiError.js'
import { asyncHandler } from '../../utils/asyncHandler.js'
import { createCrudController } from '../../utils/crudController.js'
import { createDoctorSchema, updateDoctorSchema } from './doctors.validation.js'

const controller = createCrudController({
  model: prisma.doctor,
  createSchema: createDoctorSchema,
  updateSchema: updateDoctorSchema,
  include: {
    appointments: {
      include: {
        patient: true,
      },
    },
    treatments: {
      include: {
        patient: true,
      },
    },
    payrolls: true,
  },
})

export default {
  ...controller,
  list: asyncHandler(async (req, res) => {
    const data = await prisma.doctor.findMany({
      where: req.user.role === 'DOCTOR' ? { id: req.user.doctorId || 0 } : req.user.role === 'CUSTOMER' ? { status: 'ACTIVE' } : undefined,
      include: {
        appointments: {
          include: {
            patient: true,
          },
        },
        treatments: {
          include: {
            patient: true,
          },
        },
        payrolls: req.user.role === 'ADMIN',
      },
      orderBy: { createdAt: 'desc' },
    })

    res.json({ data })
  }),
  getById: asyncHandler(async (req, res) => {
    if (req.user.role === 'DOCTOR' && Number(req.params.id) !== req.user.doctorId) {
      throw new ApiError(403, 'Bạn không có quyền xem hồ sơ bác sĩ này')
    }

    const data = await prisma.doctor.findFirst({
      where: {
        id: Number(req.params.id),
        ...(req.user.role === 'CUSTOMER' ? { status: 'ACTIVE' } : {}),
      },
      include: {
        appointments: {
          include: {
            patient: true,
          },
        },
        treatments: {
          include: {
            patient: true,
          },
        },
        payrolls: req.user.role === 'ADMIN',
      },
    })

    if (!data) {
      throw new ApiError(404, 'Không tìm thấy bác sĩ')
    }

    res.json({ data })
  }),
  remove: asyncHandler(async (req, res) => {
    const id = Number(req.params.id)
    const linkedRecords = await prisma.doctor.findUnique({
      where: { id },
      select: {
        _count: {
          select: {
            appointments: true,
            treatments: true,
            payrolls: true,
            schedules: true,
          },
        },
      },
    })

    if (!linkedRecords) {
      throw new ApiError(404, 'Không tìm thấy dữ liệu')
    }

    const totalLinks = linkedRecords._count.appointments + linkedRecords._count.treatments + linkedRecords._count.payrolls + linkedRecords._count.schedules

    if (totalLinks > 0) {
      throw new ApiError(409, 'Không thể xóa bác sĩ đã có lịch trực, lịch hẹn, điều trị hoặc bảng lương liên quan')
    }

    await prisma.doctor.delete({ where: { id } })
    res.json({ data: { id } })
  }),
}
