import { Router } from 'express'
import { authenticate } from '../../middleware/authenticate'

import {
  create,
  listByProject,
  listMine,
  getOne,
  update,
  remove,
  submitForReview,
review,
} from './task.controller'

const router = Router()

router.use(authenticate)

router.post('/', create)
router.get('/my-tasks', listMine)
router.get('/project/:projectId', listByProject)
router.get('/:id', getOne)
router.patch('/:id', update)
router.delete('/:id', remove)
router.post('/:id/submit-review', submitForReview)
router.post('/:id/review', review)

export default router