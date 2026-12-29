
import { prisma } from '../../config/database'

const managerRoles = ['OWNER', 'ADMIN', 'LEADER']

export const createEvent = async (userId: string, data: any) => {
  const membership = await prisma.teamMember.findUnique({
    where: { teamId_userId: { teamId: data.teamId, userId } },
  })

  if (!membership || !managerRoles.includes(membership.role)) {
    throw new Error('Only team managers can create calendar events')
  }

  if (data.projectId) {
    const project = await prisma.project.findFirst({
      where: { id: data.projectId, teamId: data.teamId },
    })
    if (!project) throw new Error('Project does not belong to this team')
  }

  return prisma.calendarEvent.create({
    data: {
      ...data,
      startAt: new Date(data.startAt),
      endAt: new Date(data.endAt),
      createdById: userId,
    },
  })
}

export const getTeamEvents = async (
  teamId: string,
  userId: string,
  startAt?: string,
  endAt?: string,
) => {
  const membership = await prisma.teamMember.findUnique({
    where: { teamId_userId: { teamId, userId } },
  })

  if (!membership) throw new Error('You are not a member of this team')

  return prisma.calendarEvent.findMany({
    where: {
      teamId,
      ...(startAt || endAt
        ? {
            startAt: {
              ...(startAt ? { gte: new Date(startAt) } : {}),
              ...(endAt ? { lte: new Date(endAt) } : {}),
            },
          }
        : {}),
    },
    include: {
      project: { select: { id: true, name: true } },
      createdBy: { select: { id: true, name: true } },
    },
    orderBy: { startAt: 'asc' },
  })
}

export const getEventById = async (eventId: string, userId: string) => {
  const event = await prisma.calendarEvent.findUnique({
    where: { id: eventId },
    include: {
      team: true,
      project: true,
      createdBy: { select: { id: true, name: true } },
    },
  })

  if (!event) throw new Error('Calendar event not found')

  const membership = await prisma.teamMember.findUnique({
    where: { teamId_userId: { teamId: event.teamId, userId } },
  })

  if (!membership) throw new Error('You are not a member of this team')

  return event
}

export const updateEvent = async (
  eventId: string,
  userId: string,
  data: any,
) => {
  const event = await prisma.calendarEvent.findUnique({
    where: { id: eventId },
  })

  if (!event) throw new Error('Calendar event not found')

  const membership = await prisma.teamMember.findUnique({
    where: { teamId_userId: { teamId: event.teamId, userId } },
  })

  if (!membership) throw new Error('You are not a member of this team')

  if (
    !managerRoles.includes(membership.role) &&
    event.createdById !== userId
  ) {
    throw new Error('You cannot update this event')
  }

  if (data.projectId) {
    const project = await prisma.project.findFirst({
      where: { id: data.projectId, teamId: event.teamId },
    })
    if (!project) throw new Error('Project does not belong to this team')
  }

  const startAt = data.startAt ? new Date(data.startAt) : event.startAt
  const endAt = data.endAt ? new Date(data.endAt) : event.endAt

  if (endAt <= startAt) {
    throw new Error('End time must be after start time')
  }

  return prisma.calendarEvent.update({
    where: { id: eventId },
    data: {
      ...data,
      ...(data.startAt ? { startAt } : {}),
      ...(data.endAt ? { endAt } : {}),
    },
  })
}

export const deleteEvent = async (eventId: string, userId: string) => {
  const event = await prisma.calendarEvent.findUnique({
    where: { id: eventId },
  })

  if (!event) throw new Error('Calendar event not found')

  const membership = await prisma.teamMember.findUnique({
    where: { teamId_userId: { teamId: event.teamId, userId } },
  })

  if (!membership) throw new Error('You are not a member of this team')

  if (
    !managerRoles.includes(membership.role) &&
    event.createdById !== userId
  ) {
    throw new Error('You cannot delete this event')
  }

  return prisma.calendarEvent.delete({
    where: { id: eventId },
  })
}
