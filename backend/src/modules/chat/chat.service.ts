
import { prisma } from '../../config/database'

const messageInclude = {
  sender: {
    select: {
      id: true,
      name: true,
      avatarUrl: true,
    },
  },
  reads: {
    select: {
      userId: true,
      readAt: true,
    },
  },
}

async function requireMembership(teamId: string, userId: string) {
  const membership = await prisma.teamMember.findUnique({
    where: {
      teamId_userId: { teamId, userId },
    },
  })

  if (!membership) {
    throw new Error('You are not a team member')
  }
}

export async function getMessages(
  teamId: string,
  userId: string,
  before?: string,
) {
  await requireMembership(teamId, userId)

  const messages = await prisma.teamMessage.findMany({
    where: {
      teamId,
      ...(before ? { createdAt: { lt: new Date(before) } } : {}),
    },
    include: messageInclude,
    orderBy: { createdAt: 'desc' },
    take: 50,
  })

  return messages.reverse()
}

export async function sendMessage(
  teamId: string,
  userId: string,
  content: string,
) {
  await requireMembership(teamId, userId)

  return prisma.teamMessage.create({
    data: {
      teamId,
      senderId: userId,
      content,
    },
    include: messageInclude,
  })
}

export async function editMessage(
  messageId: string,
  userId: string,
  content: string,
) {
  const message = await prisma.teamMessage.findUnique({
    where: { id: messageId },
  })

  if (!message) throw new Error('Message not found')

  if (message.senderId !== userId) {
    throw new Error('You can only edit your own messages')
  }

  if (message.deletedAt) {
    throw new Error('Deleted messages cannot be edited')
  }

  return prisma.teamMessage.update({
    where: { id: messageId },
    data: {
      content,
      editedAt: new Date(),
    },
    include: messageInclude,
  })
}

export async function deleteMessage(
  messageId: string,
  userId: string,
) {
  const message = await prisma.teamMessage.findUnique({
    where: { id: messageId },
  })

  if (!message) throw new Error('Message not found')

  if (message.senderId !== userId) {
    throw new Error('You can only delete your own messages')
  }

  return prisma.teamMessage.update({
    where: { id: messageId },
    data: {
      content: '',
      deletedAt: new Date(),
    },
  })
}

export async function markTeamMessagesRead(
  teamId: string,
  userId: string,
) {
  await requireMembership(teamId, userId)

  const unreadMessages = await prisma.teamMessage.findMany({
    where: {
      teamId,
      senderId: { not: userId },
      reads: {
        none: { userId },
      },
    },
    select: {
      id: true,
    },
  })

  if (unreadMessages.length === 0) {
    return []
  }

  await prisma.teamMessageRead.createMany({
    data: unreadMessages.map(message => ({
      messageId: message.id,
      userId,
    })),
    skipDuplicates: true,
  })

  return unreadMessages.map(message => message.id)
}
