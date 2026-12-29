import { Router } from 'express'
import { authenticate } from '../../middleware/authenticate'

import {
  register,
  login,
  getMe,
  refresh,
  logout,
  forgotPasswordRequest,
  resetPasswordRequest
} from './auth.controller'


const router = Router()

router.post('/register', register)
router.post('/login', login)
router.get('/me', authenticate, getMe)
router.post('/refresh', refresh)
router.post('/logout', logout)
router.post('/forgot-password', forgotPasswordRequest)
router.post('/reset-password', resetPasswordRequest)
export default router