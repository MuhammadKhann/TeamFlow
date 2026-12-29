import { prisma } from '../../config/database'

export const createProject = async (userId: string, data: any) => {
  const membership = await prisma.teamMember.findUnique({
    where: {
      teamId_userId: {
        teamId: data.teamId,
        userId,
      },
    },
  })

  if (!membership) throw new Error('You are not a member of this team')

  if (!['OWNER', 'ADMIN', 'LEADER'].includes(membership.role)) {
    throw new Error('You do not have permission to create projects')
  }

  return prisma.project.create({
    data: {
      ...data,
      startDate: data.startDate ? new Date(data.startDate) : undefined,
      endDate: data.endDate ? new Date(data.endDate) : undefined,
    },
  })
}

export const getTeamProjects = async (teamId: string, userId: string) => {
  const membership = await prisma.teamMember.findUnique({
    where: {
      teamId_userId: { teamId, userId },
    },
  })

  if (!membership) throw new Error('You are not a member of this team')

  return prisma.project.findMany({
    where: { teamId },
    include: {
      tasks: true,
      _count: { select: { tasks: true } },
    },
    orderBy: { createdAt: 'desc' },
  })
}

export const getProjectById = async (projectId: string, userId: string) => {
  const project = await prisma.project.findUnique({
    where: { id: projectId },
    include: {
      team: {
        include: { members: true },
      },
      tasks: true,
      _count: { select: { tasks: true } },
    },
  })

  if (!project) throw new Error('Project not found')

  if (!project.team.members.some(member => member.userId === userId)) {
    throw new Error('You do not have access to this project')
  }

  return project
}

export const updateProject = async (
  projectId: string,
  userId: string,
  data: any
) => {
  const project = await prisma.project.findUnique({
    where: { id: projectId },
    include: { team: { include: { members: true } } },
  })

  if (!project) throw new Error('Project not found')

  const membership = project.team.members.find(
    member => member.userId === userId
  )

  if (!membership) throw new Error('You do not have access to this project')

  if (!['OWNER', 'ADMIN', 'LEADER'].includes(membership.role)) {
    throw new Error('You do not have permission to update this project')
  }

  return prisma.project.update({
    where: { id: projectId },
    data: {
      ...data,
      startDate: data.startDate === undefined
        ? undefined
        : data.startDate === null ? null : new Date(data.startDate),
      endDate: data.endDate === undefined
        ? undefined
        : data.endDate === null ? null : new Date(data.endDate),
    },
  })
}

export const deleteProject = async (projectId: string, userId: string) => {
  const project = await prisma.project.findUnique({
    where: { id: projectId },
    include: { team: { include: { members: true } } },
  })

  if (!project) throw new Error('Project not found')

  const membership = project.team.members.find(
    member => member.userId === userId
  )

  if (!membership) throw new Error('You do not have access to this project')

  if (!['OWNER', 'ADMIN'].includes(membership.role)) {
    throw new Error('Only owners and admins can delete projects')
  }

  await prisma.project.delete({ where: { id: projectId } })

  return { message: 'Project deleted successfully' }
}