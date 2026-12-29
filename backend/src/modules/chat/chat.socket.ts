
import { Server } from 'socket.io'
import { Server as HttpServer } from 'http'
import jwt from 'jsonwebtoken'
import { prisma } from '../../config/database'
import * as chatService from './chat.service'

let io: Server

export function getChatIO() {
  return io
}

export function initializeChatSocket(server: HttpServer) {
  const allowedOrigins = (process.env.FRONTEND_URL || 'http://localhost:5173')
    .split(',')
    .map(origin => origin.trim())
    .filter(Boolean)

  io = new Server(server, {
    cors: {
      origin: allowedOrigins,
      credentials: true,
    },
  })

  io.use((socket, next) => {
    try {
      const token = socket.handshake.auth?.token

      if (!token) {
        return next(new Error('Authentication required'))
      }

      const decoded = jwt.verify(
        token,
        process.env.JWT_ACCESS_SECRET!,
      ) as jwt.JwtPayload

      if (typeof decoded.sub !== 'string') {
        return next(new Error('Invalid access token'))
      }

      socket.data.userId = decoded.sub
      next()
    } catch {
      next(new Error('Invalid or expired access token'))
    }
  })

  io.on('connection', socket => {
    const userId = socket.data.userId as string

    socket.on('join_team', async (teamId: string, callback) => {
      try {
        if (typeof teamId !== 'string') {
          throw new Error('Invalid team ID')
        }

        const membership = await prisma.teamMember.findUnique({
          where: {
            teamId_userId: { teamId, userId },
          },
        })

        if (!membership) {
          throw new Error('You are not a team member')
        }

        await socket.join(`team:${teamId}`)

        callback?.({ success: true })
      } catch (error: any) {
        callback?.({
          success: false,
          message: error.message,
        })
      }
    })

    socket.on('send_message', async (payload, callback) => {
      try {
        const teamId = payload?.teamId
        const content = payload?.content

        if (
          typeof teamId !== 'string' ||
          typeof content !== 'string' ||
          !content.trim() ||
          content.trim().length > 5000
        ) {
          throw new Error('Invalid message')
        }

        const message = await chatService.sendMessage(
          teamId,
          userId,
          content.trim(),
        )

        io.to(`team:${teamId}`).emit('new_message', message)

        callback?.({
          success: true,
          message,
        })
      } catch (error: any) {
        callback?.({
          success: false,
          message: error.message,
        })
      }
    })

    socket.on('mark_read', async (teamId: string, callback) => {
      try {
        if (typeof teamId !== 'string') {
          throw new Error('Invalid team ID')
        }

        const messageIds = await chatService.markTeamMessagesRead(
          teamId,
          userId,
        )

        if (messageIds.length > 0) {
          io.to(`team:${teamId}`).emit('messages_read', {
            teamId,
            userId,
            messageIds,
          })
        }

        callback?.({
          success: true,
          count: messageIds.length,
        })
      } catch (error: any) {
        callback?.({
          success: false,
          message: error.message,
        })
      }
    })
  })

  return io
}
