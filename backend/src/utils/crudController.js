import { ApiError } from './ApiError.js'
import { asyncHandler } from './asyncHandler.js'

export const createCrudController = ({ model, createSchema, updateSchema, include, orderBy = { createdAt: 'desc' } }) => ({
  list: asyncHandler(async (req, res) => {
    const data = await model.findMany({ include, orderBy })
    res.json({ data })
  }),

  getById: asyncHandler(async (req, res) => {
    const data = await model.findUnique({
      where: { id: Number(req.params.id) },
      include,
    })

    if (!data) {
      throw new ApiError(404, 'Không tìm thấy dữ liệu')
    }

    res.json({ data })
  }),

  create: asyncHandler(async (req, res) => {
    const payload = createSchema.parse(req.body)
    const data = await model.create({ data: payload, include })
    res.status(201).json({ data })
  }),

  update: asyncHandler(async (req, res) => {
    const payload = updateSchema.parse(req.body)
    const data = await model.update({
      where: { id: Number(req.params.id) },
      data: payload,
      include,
    })

    res.json({ data })
  }),

  remove: asyncHandler(async (req, res) => {
    await model.delete({ where: { id: Number(req.params.id) } })
    res.status(204).send()
  }),
})
