import { prisma } from '../../config/database'


import bcrypt from 'bcryptjs'
import { randomBytes, createHash } from 'crypto'

export const createTeam = async (
  name: string,
  description: string | undefined,
  userId: string
) => {
  return prisma.team.create({
    data: {
      name,
      description,
      ownerId: userId,
      members: {
        create: {
          userId,
          role: 'OWNER',
        },
      },
    },
    include: {
      members: true,
    },
  })
}
export const getUserTeams = async (userId: string) => {
  return prisma.team.findMany({
    where: {
      members: {
        some: {
          userId,
        },
      },
    },
    include: {
      members: {
        include: {
          user: {
            select: {
              id: true,
              name: true,
              email: true,
            },
          },
        },
      },
    },
  })
}

export const getTeamById = async (teamId: string, userId: string) => {
  return prisma.team.findFirst({
    where: {
      id: teamId,
      members: {
        some: {
          userId,
        },
      },
    },
    include: {
      members: {
        include: {
          user: {
            select: {
              id: true,
              name: true,
              email: true,
            },
          },
        },
      },
      projects: true,
    },
  })
}
export const updateTeam = async (
  teamId: string,
  userId: string,
  data: { name?: string; description?: string | null }
) => {
  const membership = await prisma.teamMember.findUnique({
    where: {
      teamId_userId: {
        teamId,
        userId,
      },
    },
  })

  if (!membership || !['OWNER', 'ADMIN'].includes(membership.role)) {
    throw new Error('You do not have permission to update this team')
  }

  return prisma.team.update({
    where: { id: teamId },
    data,
  })
}
export const deleteTeam = async (teamId: string, userId: string) => {
  const membership = await prisma.teamMember.findUnique({
    where: {
      teamId_userId: {
        teamId,
        userId,
      },
    },
  })

  if (!membership || membership.role !== 'OWNER') {
    throw new Error('Only the team owner can delete this team')
  }

  // Delete dependent records explicitly so teams with existing projects,
  // events, invitations, messages and memberships can be removed safely.
  await prisma.$transaction(async (tx) => {
    const projects = await tx.project.findMany({
      where: { teamId },
      select: { id: true },
    })
    const projectIds = projects.map(project => project.id)

    if (projectIds.length) {
      await tx.task.deleteMany({ where: { projectId: { in: projectIds } } })
      await tx.project.deleteMany({ where: { id: { in: projectIds } } })
    }

    await tx.calendarEvent.deleteMany({ where: { teamId } })
    await tx.teamInvitation.deleteMany({ where: { teamId } })
    await tx.teamMessage.deleteMany({ where: { teamId } })
    await tx.teamMember.deleteMany({ where: { teamId } })
    await tx.team.delete({ where: { id: teamId } })
  })

  return { message: 'Team deleted successfully' }
}   


export const removeTeamMember = async (
  teamId: string,
  memberId: string,
  userId: string
) => {
  const requester = await prisma.teamMember.findUnique({
    where: {
      teamId_userId: {
        teamId,
        userId,
      },
    },
  })

  if (!requester || !['OWNER', 'ADMIN', 'LEADER'].includes(requester.role)) {
    throw new Error('You do not have permission to remove members')
  }

  const target = await prisma.teamMember.findUnique({
    where: {
      teamId_userId: {
        teamId,
        userId: memberId,
      },
    },
  })

  if (!target) {
    throw new Error('Team member not found')
  }

  if (target.role === 'OWNER') {
    throw new Error('The team owner cannot be removed')
  }

  if (requester.role !== 'OWNER' && target.role === 'ADMIN') {
    throw new Error('Only the owner can remove an admin')
  }

  return prisma.teamMember.delete({
    where: { id: target.id },
  })
}

export const updateMemberRole = async (
  teamId: string,
  memberId: string,
  userId: string,
  role: 'ADMIN' | 'LEADER' | 'MEMBER'
) => {
  const requester = await prisma.teamMember.findUnique({
    where: {
      teamId_userId: {
        teamId,
        userId,
      },
    },
  })

  if (!requester || requester.role !== 'OWNER') {
    throw new Error('Only the team owner can change member roles')
  }

  const target = await prisma.teamMember.findUnique({
    where: {
      teamId_userId: {
        teamId,
        userId: memberId,
      },
    },
  })

  if (!target) {
    throw new Error('Team member not found')
  }

  return prisma.teamMember.update({
    where: { id: target.id },
    data: { role },
  })
}


export const inviteTeamMember = async (
  teamId: string,
  email: string,
  role: 'ADMIN' | 'LEADER' | 'MEMBER',
  userId: string
) => {
  const requester = await prisma.teamMember.findUnique({
    where: {
      teamId_userId: { teamId, userId },
    },
  })

  if (!requester || !['OWNER', 'ADMIN', 'LEADER'].includes(requester.role)) {
    throw new Error('You do not have permission to invite members')
  }
  if (requester.role !== 'OWNER' && role === 'ADMIN') {
    throw new Error('Only the team owner can invite administrators')
  }
  if (requester.role === 'LEADER' && role !== 'MEMBER') {
    throw new Error('Team leaders can only invite members')
  }

  const normalizedEmail = email.toLowerCase()

  const user = await prisma.user.findUnique({
    where: { email: normalizedEmail },
  })

  if (user) {
    const existingMember = await prisma.teamMember.findUnique({
      where: {
        teamId_userId: { teamId, userId: user.id },
      },
    })

    if (existingMember) {
      throw new Error('User is already a team member')
    }
  }

  const existingInvitation = await prisma.teamInvitation.findFirst({
    where: {
      teamId,
      email: normalizedEmail,
      acceptedAt: null,
      expiresAt: { gt: new Date() },
    },
  })

  if (existingInvitation) {
    throw new Error('An active invitation already exists')
  }

  const token = randomBytes(32).toString('hex')
  const tokenHash = createHash('sha256').update(token).digest('hex')

  const invitation = await prisma.teamInvitation.create({
    data: {
      teamId,
      email: normalizedEmail,
      role,
      tokenHash,
      invitedById: userId,
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    },
  })

  return { invitation, token }
}

export const acceptTeamInvitation = async (
  token: string,
  userId: string
) => {
  const tokenHash = createHash('sha256').update(token).digest('hex')

  const user = await prisma.user.findUnique({
    where: { id: userId },
  })

  if (!user) {
    throw new Error('User not found')
  }

  const invitation = await prisma.teamInvitation.findFirst({
    where: {
      tokenHash,
      email: user.email,
      acceptedAt: null,
      expiresAt: { gt: new Date() },
    },
  })

  if (!invitation) {
    throw new Error('Invalid or expired invitation')
  }

  const existingMember = await prisma.teamMember.findUnique({
    where: {
      teamId_userId: {
        teamId: invitation.teamId,
        userId,
      },
    },
  })

  if (existingMember) {
    throw new Error('You are already a team member')
  }

  return prisma.$transaction(async (tx) => {
    const membership = await tx.teamMember.create({
      data: {
        teamId: invitation.teamId,
        userId,
        role: invitation.role,
      },
    })

    await tx.teamInvitation.update({
      where: { id: invitation.id },
      data: { acceptedAt: new Date() },
    })

    return membership
  })
}

export const getTeamInvitations = async (
  teamId: string,
  userId: string
) => {
  const membership = await prisma.teamMember.findUnique({
    where: {
      teamId_userId: { teamId, userId },
    },
  })

  if (!membership || !['OWNER', 'ADMIN', 'LEADER'].includes(membership.role)) {
    throw new Error('You do not have permission to view invitations')
  }

  return prisma.teamInvitation.findMany({
    where: {
      teamId,
      acceptedAt: null,
      expiresAt: { gt: new Date() },
    },
    select: {
      id: true,
      email: true,
      role: true,
      expiresAt: true,
      createdAt: true,
    },
    orderBy: { createdAt: 'desc' },
  })
}

export const addTeamMember = async (
  teamId: string,
  name: string,
  email: string,
  role: 'LEADER' | 'MEMBER',
  requesterId: string
) => {
  const team = await prisma.team.findUnique({
    where: { id: teamId },
  })

  if (!team) throw new Error('Team not found')

  const requester = await prisma.teamMember.findUnique({
    where: {
      teamId_userId: {
        teamId,
        userId: requesterId,
      },
    },
  })

  const isManager = team.ownerId === requesterId
  const isLeader = requester?.role === 'LEADER'

  if (!isManager && !isLeader) {
    throw new Error('You do not have permission to add members')
  }

  if (isLeader && role !== 'MEMBER') {
    throw new Error('Team leaders can only add members')
  }

  const normalizedEmail = email.toLowerCase().trim()

  const existingUser = await prisma.user.findUnique({
    where: { email: normalizedEmail },
  })

  if (existingUser) {
    const existingMembership = await prisma.teamMember.findUnique({
      where: {
        teamId_userId: {
          teamId,
          userId: existingUser.id,
        },
      },
    })

    if (existingMembership) {
      throw new Error('User is already a team member')
    }
  }

  const temporaryPassword = existingUser
    ? null
    : randomBytes(6).toString('hex')

  const result = await prisma.$transaction(async (tx) => {
    const user = existingUser ?? await tx.user.create({
      data: {
        name,
        email: normalizedEmail,
        passwordHash: await bcrypt.hash(temporaryPassword!, 12),
        globalRole: 'MEMBER',
      },
    })

    const membership = await tx.teamMember.create({
      data: {
        teamId,
        userId: user.id,
        role,
      },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
    })

    return membership
  })

  return {
    member: result,
    temporaryPassword,
  }
}

export const revokeTeamInvitation = async (
  teamId: string,
  invitationId: string,
  userId: string,
) => {
  const membership = await prisma.teamMember.findUnique({
    where: { teamId_userId: { teamId, userId } },
  })
  if (!membership || !['OWNER', 'ADMIN', 'LEADER'].includes(membership.role)) {
    throw new Error('You do not have permission to cancel invitations')
  }

  const invitation = await prisma.teamInvitation.findFirst({
    where: { id: invitationId, teamId, acceptedAt: null },
  })
  if (!invitation) throw new Error('Pending invitation not found')

  await prisma.teamInvitation.delete({ where: { id: invitationId } })
  return { message: 'Invitation cancelled successfully' }
}
