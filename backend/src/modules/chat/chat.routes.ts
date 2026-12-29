
import { Router } from 'express'
import { authenticate } from '../../middleware/authenticate'
import {
  getMessages,
  sendMessage,
  editMessage,
  deleteMessage,
  markRead,
} from './chat.controller'

const router = Router()

router.use(authenticate)

router.get('/teams/:teamId/messages', getMessages)
router.post('/teams/:teamId/messages', sendMessage)
router.post('/teams/:teamId/read', markRead)

router.patch('/messages/:messageId', editMessage)
router.delete('/messages/:messageId', deleteMessage)

export default router

