import { prisma } from '../../config/database'

const MANAGER_ROLES = ['OWNER', 'ADMIN', 'LEADER']

export async function getTeamWorkload(teamId: string, userId: string) {
  const requester = await prisma.teamMember.findUnique({
    where: {
      teamId_userId: { teamId, userId },
    },
  })

  if (!requester) throw new Error('You are not a team member')

  if (!MANAGER_ROLES.includes(requester.role)) {
    throw new Error('Only team managers can view workload')
  }

  const members = await prisma.teamMember.findMany({
    where: { teamId },
    include: {
      user: {
        select: {
          id: true,
          name: true,
          email: true,
          avatarUrl: true,
        },
      },
    },
  })

  const userIds = members.map(member => member.userId)

  const tasks = await prisma.task.findMany({
    where: {
      assignedToId: { in: userIds },
      project: { teamId },
      status: { not: 'COMPLETED' },
    },
    include: {
      timeEntries: {
        select: {
          startedAt: true,
          endedAt: true,
          durationMinutes: true,
        },
      },
    },
  })

  const now = new Date()
  const nextWeek = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000)

  const results = members.map(member => {
    const memberTasks = tasks.filter(
      task => task.assignedToId === member.userId,
    )

    let totalRemainingMinutes = 0
    let dueWindowRemainingMinutes = 0
    let trackedMinutes = 0
    let overdueTaskCount = 0
    let dueSoonTaskCount = 0

    for (const task of memberTasks) {
      const taskTrackedMinutes = task.timeEntries.reduce(
        (total, entry) => {
          if (entry.durationMinutes !== null) {
            return total + entry.durationMinutes
          }

          if (!entry.endedAt) {
            return total + Math.ceil(
              (now.getTime() - entry.startedAt.getTime()) / 60000,
            )
          }

          return total
        },
        0,
      )

      trackedMinutes += taskTrackedMinutes

      const remainingMinutes = Math.max(
        0,
        task.estimatedMinutes - taskTrackedMinutes,
      )

      totalRemainingMinutes += remainingMinutes

      if (task.dueDate && task.dueDate <= nextWeek) {
        dueWindowRemainingMinutes += remainingMinutes

        if (task.dueDate < now) {
          overdueTaskCount++
        } else {
          dueSoonTaskCount++
        }
      }
    }

    const capacity = member.weeklyCapacityMinutes

    const utilizationPercent = capacity > 0
      ? Math.round((dueWindowRemainingMinutes / capacity) * 100)
      : 0

    let workloadStatus = 'BALANCED'

    if (utilizationPercent >= 100) {
      workloadStatus = 'OVERLOADED'
    } else if (utilizationPercent < 50) {
      workloadStatus = 'UNDERUTILIZED'
    }

    return {
      user: member.user,
      role: member.role,
      weeklyCapacityMinutes: capacity,
      activeTaskCount: memberTasks.length,
      overdueTaskCount,
      dueSoonTaskCount,
      trackedHours: Number((trackedMinutes / 60).toFixed(2)),
      remainingHours: Number((totalRemainingMinutes / 60).toFixed(2)),
      upcomingWorkloadHours: Number(
        (dueWindowRemainingMinutes / 60).toFixed(2),
      ),
      utilizationPercent,
      workloadStatus,
    }
  })

  return results.sort(
    (a, b) => b.utilizationPercent - a.utilizationPercent,
  )
}

export async function updateMemberCapacity(
  teamId: string,
  userId: string,
  targetUserId: string,
  weeklyCapacityMinutes: number,
) {
  const requester = await prisma.teamMember.findUnique({
    where: {
      teamId_userId: { teamId, userId },
    },
  })

  if (!requester) throw new Error('You are not a team member')

  if (!MANAGER_ROLES.includes(requester.role)) {
    throw new Error('Only team managers can update capacity')
  }

  const target = await prisma.teamMember.findUnique({
    where: {
      teamId_userId: {
        teamId,
        userId: targetUserId,
      },
    },
  })

  if (!target) throw new Error('Target member not found')

  return prisma.teamMember.update({
    where: { id: target.id },
    data: { weeklyCapacityMinutes },
    include: {
      user: {
        select: {
          id: true,
          name: true,
        },
      },
    },
  })
}


async function getTaskRemainingMinutes(
  task: {
    estimatedMinutes: number
    timeEntries: {
      startedAt: Date
      endedAt: Date | null
      durationMinutes: number | null
    }[]
  },
) {
  const now = new Date()

  const trackedMinutes = task.timeEntries.reduce((total, entry) => {
    if (entry.durationMinutes !== null) {
      return total + entry.durationMinutes
    }

    if (!entry.endedAt) {
      return total + Math.max(
        0,
        Math.ceil((now.getTime() - entry.startedAt.getTime()) / 60000),
      )
    }

    return total
  }, 0)

  return Math.max(0, task.estimatedMinutes - trackedMinutes)
}

export async function getRedistributionRecommendations(
  teamId: string,
  userId: string,
) {
  const workload = await getTeamWorkload(teamId, userId)

  const overloadedMembers = workload.filter(
    member => member.workloadStatus === 'OVERLOADED',
  )

  if (overloadedMembers.length === 0) {
    return []
  }

  const now = new Date()
  const nextWeek = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000)

  const tasks = await prisma.task.findMany({
    where: {
      project: { teamId },
      assignedToId: {
        in: overloadedMembers.map(member => member.user.id),
      },
      status: { not: 'COMPLETED' },
      dueDate: { lte: nextWeek },
    },
    include: {
      timeEntries: {
        select: {
          startedAt: true,
          endedAt: true,
          durationMinutes: true,
        },
      },
      project: {
        select: {
          id: true,
          name: true,
        },
      },
    },
    orderBy: { dueDate: 'asc' },
  })

  const recommendations = []

  for (const task of tasks) {
    if (!task.assignedToId) continue

    const remainingMinutes = await getTaskRemainingMinutes(task)

    if (remainingMinutes <= 0) continue

    const source = workload.find(
      member => member.user.id === task.assignedToId,
    )

    if (!source) continue

    const candidates = workload
      .filter(member =>
        member.user.id !== task.assignedToId &&
        member.weeklyCapacityMinutes > 0 &&
        member.workloadStatus !== 'OVERLOADED' &&
        member.upcomingWorkloadHours * 60 + remainingMinutes
          <= member.weeklyCapacityMinutes,
      )
      .sort((a, b) =>
        a.utilizationPercent - b.utilizationPercent,
      )

    if (candidates.length === 0) continue

    const target = candidates[0]

    recommendations.push({
      task: {
        id: task.id,
        title: task.title,
        dueDate: task.dueDate,
        priority: task.priority,
        remainingMinutes,
        project: task.project,
      },
      currentAssignee: source.user,
      suggestedAssignee: target.user,
      currentUtilization: source.utilizationPercent,
      projectedUtilization: Math.round(
        ((target.upcomingWorkloadHours * 60 + remainingMinutes) /
          target.weeklyCapacityMinutes) * 100,
      ),
      reason: `${source.user.name} is overloaded. ${target.user.name} has available capacity.`,
    })
  }

  return recommendations
}

export async function reassignTask(
  teamId: string,
  userId: string,
  taskId: string,
  targetUserId: string,
) {
  const requester = await prisma.teamMember.findUnique({
    where: {
      teamId_userId: { teamId, userId },
    },
  })

  if (!requester) throw new Error('You are not a team member')

  if (!MANAGER_ROLES.includes(requester.role)) {
    throw new Error('Only team managers can reassign tasks')
  }

  const task = await prisma.task.findFirst({
    where: {
      id: taskId,
      project: { teamId },
    },
  })

  if (!task) throw new Error('Task not found in this team')

  if (!task.assignedToId) {
    throw new Error('Task has no current assignee')
  }

  if (task.status === 'COMPLETED') {
    throw new Error('Completed tasks cannot be reassigned')
  }

  if (task.assignedToId === targetUserId) {
    throw new Error('Task is already assigned to this member')
  }

  const target = await prisma.teamMember.findUnique({
    where: {
      teamId_userId: {
        teamId,
        userId: targetUserId,
      },
    },
  })

  if (!target) throw new Error('Target member is not in this team')

  // Recheck the recommendation at approval time.
  const recommendations = await getRedistributionRecommendations(
    teamId,
    userId,
  )

  const approvedRecommendation = recommendations.find(
    item =>
      item.task.id === taskId &&
      item.suggestedAssignee.id === targetUserId,
  )

  if (!approvedRecommendation) {
    throw new Error(
      'This reassignment is no longer recommended. Refresh workload recommendations.',
    )
  }

  return prisma.task.update({
    where: { id: taskId },
    data: { assignedToId: targetUserId },
    include: {
      assignedTo: {
        select: {
          id: true,
          name: true,
          email: true,
        },
      },
      project: {
        select: {
          id: true,
          name: true,
        },
      },
    },
  })
}
