
import { Request, Response } from 'express'
import * as chatService from './chat.service'
import {
  sendMessageSchema,
  editMessageSchema,
  historyQuerySchema,
} from './chat.validation'
import { getChatIO } from './chat.socket'

export async function getMessages(req: Request, res: Response) {
  try {
    const query = historyQuerySchema.parse(req.query)

    const messages = await chatService.getMessages(
      String(req.params.teamId),
      res.locals.userId,
      query.before,
    )

    res.json({ success: true, messages })
  } catch (error: any) {
    res.status(400).json({
      success: false,
      message: error.message,
    })
  }
}

export async function sendMessage(req: Request, res: Response) {
  try {
    const data = sendMessageSchema.parse(req.body)

    const message = await chatService.sendMessage(
      String(req.params.teamId),
      res.locals.userId,
      data.content,
    )

    getChatIO()?.to(`team:${req.params.teamId}`).emit(
      'new_message',
      message,
    )

    res.status(201).json({ success: true, message })
  } catch (error: any) {
    res.status(400).json({
      success: false,
      message: error.message,
    })
  }
}

export async function editMessage(req: Request, res: Response) {
  try {
    const data = editMessageSchema.parse(req.body)

    const message = await chatService.editMessage(
      String(req.params.messageId),
      res.locals.userId,
      data.content,
    )

    getChatIO()?.to(`team:${message.teamId}`).emit(
      'message_updated',
      message,
    )

    res.json({ success: true, message })
  } catch (error: any) {
    res.status(400).json({
      success: false,
      message: error.message,
    })
  }
}

export async function deleteMessage(req: Request, res: Response) {
  try {
    const message = await chatService.deleteMessage(
      String(req.params.messageId),
      res.locals.userId,
    )

    getChatIO()?.to(`team:${message.teamId}`).emit(
      'message_deleted',
      {
        id: message.id,
        teamId: message.teamId,
        deletedAt: message.deletedAt,
      },
    )

    res.json({ success: true, message: 'Message deleted' })
  } catch (error: any) {
    res.status(400).json({
      success: false,
      message: error.message,
    })
  }
}

export async function markRead(req: Request, res: Response) {
  try {
    const teamId = String(req.params.teamId)

    const messageIds = await chatService.markTeamMessagesRead(
      teamId,
      res.locals.userId,
    )

    getChatIO()?.to(`team:${teamId}`).emit('messages_read', {
      teamId,
      userId: res.locals.userId,
      messageIds,
    })

    res.json({
      success: true,
      markedRead: messageIds.length,
    })
  } catch (error: any) {
    res.status(400).json({
      success: false,
      message: error.message,
    })
  }
}
