
import { Router } from 'express'
import { authenticate } from '../../middleware/authenticate'
import {
  getTeamWorkload,
  updateCapacity,
  getRecommendations,
  approveReassignment,
} from './workload.controller'

const router = Router()

router.use(authenticate)

router.get('/team/:teamId', getTeamWorkload)

router.get(
  '/team/:teamId/recommendations',
  getRecommendations,
)

router.post(
  '/team/:teamId/reassign',
  approveReassignment,
)

router.patch(
  '/team/:teamId/member/:userId/capacity',
  updateCapacity,
)

export default router
