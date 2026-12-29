import { Router } from 'express'
import { authenticate } from '../../middleware/authenticate'
import {
  start,
  stop,
  getMyEntries,
  getTaskEntries,
} from './time.controller'

const router = Router()

router.use(authenticate)

router.post('/start', start)
router.post('/stop', stop)
router.get('/my', getMyEntries)
router.get('/task/:taskId', getTaskEntries)

export default router