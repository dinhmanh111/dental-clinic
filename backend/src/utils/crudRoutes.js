import { Router } from 'express'

export const createCrudRouter = (controller) => {
  const router = Router()

  router.get('/', controller.list)
  router.post('/', controller.create)
  router.get('/:id', controller.getById)
  router.put('/:id', controller.update)
  router.delete('/:id', controller.remove)

  return router
}
