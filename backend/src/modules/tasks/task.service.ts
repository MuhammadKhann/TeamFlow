import { prisma } from '../../config/database'

const managerRoles = ['OWNER', 'ADMIN', 'LEADER']

export const createTask = async (userId: string, data: any) => {
  const project = await prisma.project.findUnique({
    where: { id: data.projectId },
    include: { team: { include: { members: true } } },
  })

  if (!project) throw new Error('Project not found')

  const membership = project.team.members.find(
    member => member.userId === userId
  )

  if (!membership) throw new Error('You are not a member of this team')

  if (!managerRoles.includes(membership.role)) {
    throw new Error('You do not have permission to create tasks')
  }

  if (data.assignedToId) {
    const assignee = project.team.members.find(
      member => member.userId === data.assignedToId
    )

    if (!assignee) throw new Error('Assignee must belong to this team')
  }

  return prisma.task.create({
    data: {
      ...data,
      startDate: data.startDate ? new Date(data.startDate) : undefined,
      dueDate: data.dueDate ? new Date(data.dueDate) : undefined,
      createdById: userId,
      completedAt: data.status === 'COMPLETED' ? new Date() : null,
    },
    include: {
      createdBy: { select: { id: true, name: true, email: true } },
      assignedTo: { select: { id: true, name: true, email: true } },
    },
  })
}

export const getProjectTasks = async (projectId: string, userId: string) => {
  const project = await prisma.project.findUnique({
    where: { id: projectId },
    include: {
      team: {
        include: { members: true },
      },
    },
  })

  if (!project) throw new Error('Project not found')

  if (!project.team.members.some(member => member.userId === userId)) {
    throw new Error('You do not have access to this project')
  }

  return prisma.task.findMany({
    where: { projectId },
    include: {
      project: { select: { id: true, name: true, teamId: true } },
      createdBy: { select: { id: true, name: true, email: true } },
      assignedTo: { select: { id: true, name: true, email: true } },
      reviews: {
        include: {
          actor: { select: { id: true, name: true, email: true } },
        },
        orderBy: { createdAt: 'desc' },
      },
    },
    orderBy: { createdAt: 'desc' },
  })
}
export const getMyTasks = async (userId: string) => {
  return prisma.task.findMany({
    where: {
      assignedToId: userId,
      project: {
        team: {
          members: { some: { userId } },
        },
      },
    },
include: {
  project: { select: { id: true, name: true, teamId: true } },
  assignedTo: { select: { id: true, name: true, email: true } },
  reviews: {
    include: {
      actor: { select: { id: true, name: true, email: true } },
    },
    orderBy: { createdAt: 'desc' },
  },
},
    orderBy: { dueDate: 'asc' },
  })
}

export const getTaskById = async (taskId: string, userId: string) => {
  const task = await prisma.task.findUnique({
    where: { id: taskId },
    include: {
      project: {
        include: { team: { include: { members: true } } },
      },
      reviews: {
        include: {
          actor: { select: { id: true, name: true, email: true } },
        },
        orderBy: { createdAt: 'desc' },
      },
      createdBy: { select: { id: true, name: true, email: true } },
      assignedTo: { select: { id: true, name: true, email: true } },
    },
  })

  if (!task) throw new Error('Task not found')

  if (!task.project.team.members.some(member => member.userId === userId)) {
    throw new Error('You do not have access to this task')
  }

  return task
}

export const updateTask = async (
  taskId: string,
  userId: string,
  data: any
) => {
  const task = await prisma.task.findUnique({
    where: { id: taskId },
    include: {
      project: {
        include: { team: { include: { members: true } } },
      },
    },
  })

  if (!task) throw new Error('Task not found')

  const membership = task.project.team.members.find(
    member => member.userId === userId
  )

  if (!membership) throw new Error('You do not have access to this task')

  const isManager = managerRoles.includes(membership.role)
  const isAssignee = task.assignedToId === userId

  if (!isManager && !isAssignee) {
    throw new Error('You cannot update this task')
  }

if (!isManager) {
  const allowedFields = ['status']
  const requestedFields = Object.keys(data)

  if (requestedFields.some(field => !allowedFields.includes(field))) {
    throw new Error('Members can only update task status')
  }

  if (['IN_REVIEW', 'COMPLETED'].includes(task.status)) {
    throw new Error('Tasks awaiting review or already completed cannot be changed by members')
  }

  if (data.status !== undefined && !['TODO', 'IN_PROGRESS', 'BLOCKED'].includes(data.status)) {
    throw new Error('Members can only set tasks to To Do, In Progress or Blocked')
  }
}

  if (data.assignedToId) {
    const assignee = task.project.team.members.find(
      member => member.userId === data.assignedToId
    )

    if (!assignee) throw new Error('Assignee must belong to this team')
  }

  const completedAt =
    data.status === 'COMPLETED'
      ? task.completedAt || new Date()
      : data.status !== undefined
        ? null
        : undefined

  return prisma.task.update({
    where: { id: taskId },
    data: {
      ...data,
      startDate: data.startDate === undefined
        ? undefined
        : data.startDate === null ? null : new Date(data.startDate),
      dueDate: data.dueDate === undefined
        ? undefined
        : data.dueDate === null ? null : new Date(data.dueDate),
      completedAt,
    },
    include: {
      createdBy: { select: { id: true, name: true, email: true } },
      assignedTo: { select: { id: true, name: true, email: true } },
    },
  })
}

export const deleteTask = async (taskId: string, userId: string) => {
  const task = await prisma.task.findUnique({
    where: { id: taskId },
    include: {
      project: {
        include: { team: { include: { members: true } } },
      },
    },
  })

  if (!task) throw new Error('Task not found')

  const membership = task.project.team.members.find(
    member => member.userId === userId
  )

  if (!membership) throw new Error('You do not have access to this task')

  if (!managerRoles.includes(membership.role)) {
    throw new Error('Only owners, admins and leaders can delete tasks')
  }

  await prisma.task.delete({ where: { id: taskId } })

  return { message: 'Task deleted successfully' }
}

export const submitTaskForReview = async (
  taskId: string,
  userId: string
) => {
  const task = await prisma.task.findUnique({
    where: { id: taskId },
    include: {
      project: {
        include: { team: { include: { members: true } } },
      },
    },
  })

  if (!task) throw new Error('Task not found')

  const membership = task.project.team.members.find(
    member => member.userId === userId
  )

  if (!membership) throw new Error('You do not have access to this task')

  if (task.assignedToId !== userId) {
    throw new Error('Only the assigned member can submit this task')
  }

  if (task.status !== 'IN_PROGRESS') {
    throw new Error('Only tasks in progress can be submitted for review')
  }

  return prisma.$transaction(async tx => {
    const updatedTask = await tx.task.update({
      where: { id: taskId },
      data: { status: 'IN_REVIEW', completedAt: null },
    })

    await tx.taskReview.create({
      data: {
        taskId,
        actorId: userId,
        action: 'SUBMITTED',
      },
    })

    return updatedTask
  })
}

export const reviewTask = async (
  taskId: string,
  reviewerId: string,
  action: 'APPROVED' | 'REJECTED',
  reason?: string
) => {
  const task = await prisma.task.findUnique({
    where: { id: taskId },
    include: {
      project: {
        include: { team: { include: { members: true } } },
      },
    },
  })

  if (!task) throw new Error('Task not found')

  const membership = task.project.team.members.find(
    member => member.userId === reviewerId
  )

  if (!membership) throw new Error('You do not have access to this task')

  if (!managerRoles.includes(membership.role)) {
    throw new Error('Only the Manager or Team Leader can review tasks')
  }

  if (task.assignedToId === reviewerId) {
    throw new Error('You cannot review your own task')
  }

  if (task.status !== 'IN_REVIEW') {
    throw new Error('This task is not waiting for review')
  }

  if (action === 'REJECTED' && !reason?.trim()) {
    throw new Error('A rejection reason is required')
  }

  return prisma.$transaction(async tx => {
    const updatedTask = await tx.task.update({
      where: { id: taskId },
      data: {
        status: action === 'APPROVED' ? 'COMPLETED' : 'IN_PROGRESS',
        completedAt: action === 'APPROVED' ? new Date() : null,
      },
    })

    await tx.taskReview.create({
      data: {
        taskId,
        actorId: reviewerId,
        action,
        reason: action === 'REJECTED' ? reason!.trim() : null,
      },
    })

    return updatedTask
  })
}