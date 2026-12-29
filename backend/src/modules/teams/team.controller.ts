
import { Request, Response } from 'express'
import {
  addTeamMember,
} from './team.service'

import {
  addTeamMemberSchema,
} from './team.validation'
import {
  createTeam,
  getUserTeams,
  getTeamById,
  updateTeam,
  deleteTeam,
  removeTeamMember,
  updateMemberRole,
  inviteTeamMember,
  acceptTeamInvitation,
  getTeamInvitations,
  revokeTeamInvitation,
} from './team.service'

import {
  createTeamSchema,
  updateTeamSchema,
  inviteMemberSchema,
} from './team.validation'

export const create = async (req: Request, res: Response) => {
  try {
    const data = createTeamSchema.safeParse(req.body)
    if (!data.success) {
      return res.status(400).json({ success: false, errors: data.error.issues })
    }

    const team = await createTeam(
      data.data.name,
      data.data.description,
      res.locals.userId
    )

    return res.status(201).json({ success: true, team })
  } catch {
    return res.status(500).json({ success: false, message: 'Failed to create team' })
  }
}

export const list = async (_req: Request, res: Response) => {
  try {
    const teams = await getUserTeams(res.locals.userId)
    return res.json({ success: true, teams })
  } catch {
    return res.status(500).json({ success: false, message: 'Failed to retrieve teams' })
  }
}

export const getOne = async (req: Request, res: Response) => {
  try {
    const teamId = String(req.params.id)
    const team = await getTeamById(teamId, res.locals.userId)

    if (!team) {
      return res.status(404).json({ success: false, message: 'Team not found' })
    }

    return res.json({ success: true, team })
  } catch {
    return res.status(500).json({ success: false, message: 'Failed to retrieve team' })
  }
}

export const update = async (req: Request, res: Response) => {
  try {
    const teamId = String(req.params.id)
    const data = updateTeamSchema.safeParse(req.body)

    if (!data.success) {
      return res.status(400).json({ success: false, errors: data.error.issues })
    }

    const team = await updateTeam(teamId, res.locals.userId, data.data)
    return res.json({ success: true, team })
  } catch (error) {
    return res.status(403).json({
      success: false,
      message: error instanceof Error ? error.message : 'Failed to update team',
    })
  }
}

export const remove = async (req: Request, res: Response) => {
  try {
    const teamId = String(req.params.id)
    await deleteTeam(teamId, res.locals.userId)

    return res.json({ success: true, message: 'Team deleted successfully' })
  } catch (error) {
    return res.status(403).json({
      success: false,
      message: error instanceof Error ? error.message : 'Failed to delete team',
    })
  }
}

export const removeMember = async (req: Request, res: Response) => {
  try {
    const teamId = String(req.params.id)
    const memberId = String(req.params.memberId)

    await removeTeamMember(teamId, memberId, res.locals.userId)

    return res.json({ success: true, message: 'Member removed successfully' })
  } catch (error) {
    return res.status(403).json({
      success: false,
      message: error instanceof Error ? error.message : 'Failed to remove member',
    })
  }
}

export const changeMemberRole = async (req: Request, res: Response) => {
  try {
    const teamId = String(req.params.id)
    const memberId = String(req.params.memberId)
    const role = req.body.role

    if (!['ADMIN', 'LEADER', 'MEMBER'].includes(role)) {
      return res.status(400).json({ success: false, message: 'Invalid role' })
    }

    const member = await updateMemberRole(
      teamId,
      memberId,
      res.locals.userId,
      role
    )

    return res.json({ success: true, member })
  } catch (error) {
    return res.status(403).json({
      success: false,
      message: error instanceof Error ? error.message : 'Failed to update role',
    })
  }
}

export const invite = async (req: Request, res: Response) => {
  try {
    const teamId = String(req.params.id)
    const data = inviteMemberSchema.safeParse(req.body)

    if (!data.success) {
      return res.status(400).json({ success: false, errors: data.error.issues })
    }

    const result = await inviteTeamMember(
      teamId,
      data.data.email,
      data.data.role,
      res.locals.userId
    )

    return res.status(201).json({
      success: true,
      message: 'Invitation created. Email delivery is not configured yet.',
      invitation: result.invitation,
      token: result.token,
    })
  } catch (error) {
    return res.status(400).json({
      success: false,
      message: error instanceof Error ? error.message : 'Failed to create invitation',
    })
  }
}

export const acceptInvitation = async (req: Request, res: Response) => {
  try {
    const membership = await acceptTeamInvitation(
      req.body.token,
      res.locals.userId
    )

    return res.json({ success: true, membership })
  } catch (error) {
    return res.status(400).json({
      success: false,
      message: error instanceof Error ? error.message : 'Failed to accept invitation',
    })
  }
}

export const invitations = async (req: Request, res: Response) => {
  try {
    const teamId = String(req.params.id)
    const result = await getTeamInvitations(teamId, res.locals.userId)

    return res.json({ success: true, invitations: result })
  } catch (error) {
    return res.status(403).json({
      success: false,
      message: error instanceof Error ? error.message : 'Failed to retrieve invitations',
    })
  }
}


export const addMember = async (req: Request, res: Response) => {
  try {
    const validation = addTeamMemberSchema.safeParse(req.body)

    if (!validation.success) {
      return res.status(400).json({
        success: false,
        errors: validation.error.issues,
      })
    }

    const result = await addTeamMember(
      String(req.params.id),
      validation.data.name,
      validation.data.email,
      validation.data.role,
      res.locals.userId
    )

    return res.status(201).json({
      success: true,
      message: 'Team member added successfully',
      member: result.member,
      temporaryPassword: result.temporaryPassword,
    })
  } catch (error) {
    return res.status(400).json({
      success: false,
      message: error instanceof Error
        ? error.message
        : 'Failed to add team member',
    })
  }
}

export const removeInvitation = async (req: Request, res: Response) => {
  try {
    await revokeTeamInvitation(
      String(req.params.id),
      String(req.params.invitationId),
      res.locals.userId,
    )
    return res.json({ success: true, message: 'Invitation cancelled successfully' })
  } catch (error) {
    return res.status(403).json({
      success: false,
      message: error instanceof Error ? error.message : 'Failed to cancel invitation',
    })
  }
}
