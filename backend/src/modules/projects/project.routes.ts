import { Router } from 'express'
import { authenticate } from '../../middleware/authenticate'

import {
  create,
  list,
  getOne,
  update,
  remove,
} from './project.controller'

const router = Router()

router.use(authenticate)

router.post('/', create)
router.get('/team/:teamId', list)
router.get('/:id', getOne)
router.patch('/:id', update)
router.delete('/:id', remove)

export default router