import { prisma } from '../../config/database'

export async function startTimer(userId: string, data: any) {
  const task = await prisma.task.findUnique({
    where: { id: data.taskId },
    include: { project: true },
  })

  if (!task) throw new Error('Task not found')

  const membership = await prisma.teamMember.findUnique({
    where: {
      teamId_userId: {
        teamId: task.project.teamId,
        userId,
      },
    },
  })

  if (!membership) throw new Error('You are not a team member')

  if (task.assignedToId !== userId) {
    throw new Error('You can only track time on tasks assigned to you')
  }

  const activeTimer = await prisma.timeEntry.findFirst({
    where: { userId, endedAt: null },
  })

  if (activeTimer) {
    throw new Error('You already have an active timer')
  }

  return prisma.timeEntry.create({
    data: {
      taskId: data.taskId,
      userId,
      startedAt: new Date(),
      note: data.note,
    },
  })
}

export async function stopTimer(userId: string, taskId?: string) {
  const activeTimer = await prisma.timeEntry.findFirst({
    where: { userId, endedAt: null },
  })

  if (!activeTimer) throw new Error('No active timer found')

  if (taskId && activeTimer.taskId !== taskId) {
    throw new Error('The active timer belongs to another task')
  }

  const endedAt = new Date()
  const durationMinutes = Math.max(
    1,
    Math.ceil((endedAt.getTime() - activeTimer.startedAt.getTime()) / 60000),
  )

  return prisma.timeEntry.update({
    where: { id: activeTimer.id },
    data: {
      endedAt,
      durationMinutes,
    },
  })
}

export async function getMyTimeEntries(userId: string) {
  return prisma.timeEntry.findMany({
    where: { userId },
    include: {
      task: {
        select: {
          id: true,
          title: true,
          project: {
            select: {
              id: true,
              name: true,
            },
          },
        },
      },
    },
    orderBy: { startedAt: 'desc' },
    take: 100,
  })
}

export async function getTaskTimeEntries(taskId: string, userId: string) {
  const task = await prisma.task.findUnique({
    where: { id: taskId },
    include: { project: true },
  })

  if (!task) throw new Error('Task not found')

  const membership = await prisma.teamMember.findUnique({
    where: {
      teamId_userId: {
        teamId: task.project.teamId,
        userId,
      },
    },
  })

  if (!membership) throw new Error('You are not a team member')

  const isManager = ['OWNER', 'ADMIN', 'LEADER'].includes(membership.role)

  if (!isManager && task.assignedToId !== userId) {
    throw new Error('You cannot view these time entries')
  }

  return prisma.timeEntry.findMany({
    where: { taskId },
    include: {
      user: {
        select: {
          id: true,
          name: true,
        },
      },
    },
    orderBy: { startedAt: 'desc' },
  })
}