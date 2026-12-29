import { Router } from 'express'
import { authenticate } from '../../middleware/authenticate'
import {
  create,
  list,
  getOne,
  update,
  remove,
  removeMember,
  changeMemberRole,
  invite,
  acceptInvitation,
  invitations,
  addMember,
  removeInvitation,
} from './team.controller'

const router = Router()

router.use(authenticate)

router.post('/', create)
router.get('/', list)
router.post('/accept-invitation', acceptInvitation)

router.get('/:id', getOne)
router.patch('/:id', update)
router.delete('/:id', remove)

router.post('/:id/invitations', invite)
router.get('/:id/invitations', invitations)
router.delete('/:id/invitations/:invitationId', removeInvitation)

router.patch('/:id/members/:memberId/role', changeMemberRole)
router.delete('/:id/members/:memberId', removeMember)

router.post('/:id/members', addMember)

export default router