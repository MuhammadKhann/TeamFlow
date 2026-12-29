import { Request, Response } from 'express'
import {
  createEventSchema,
  updateEventSchema,
} from './calendar.validation'
import * as calendarService from './calendar.service'

export const create = async (req: Request, res: Response) => {
  try {
    const data = createEventSchema.parse(req.body)
    const event = await calendarService.createEvent(res.locals.userId, data)

    res.status(201).json({ success: true, event })
  } catch (error: any) {
    res.status(400).json({ success: false, message: error.message })
  }
}

export const list = async (req: Request, res: Response) => {
  try {
    const events = await calendarService.getTeamEvents(
      String(req.params.teamId),
      res.locals.userId,
      typeof req.query.startAt === 'string' ? req.query.startAt : undefined,
      typeof req.query.endAt === 'string' ? req.query.endAt : undefined,
    )

    res.json({ success: true, events })
  } catch (error: any) {
    res.status(400).json({ success: false, message: error.message })
  }
}

export const getOne = async (req: Request, res: Response) => {
  try {
    const event = await calendarService.getEventById(
      String(req.params.id),
      res.locals.userId,
    )

    res.json({ success: true, event })
  } catch (error: any) {
    res.status(400).json({ success: false, message: error.message })
  }
}

export const update = async (req: Request, res: Response) => {
  try {
    const data = updateEventSchema.parse(req.body)
    const event = await calendarService.updateEvent(
      String(req.params.id),
      res.locals.userId,
      data,
    )

    res.json({ success: true, event })
  } catch (error: any) {
    res.status(400).json({ success: false, message: error.message })
  }
}

export const remove = async (req: Request, res: Response) => {
  try {
    await calendarService.deleteEvent(
      String(req.params.id),
      res.locals.userId,
    )

    res.json({ success: true, message: 'Calendar event deleted' })
  } catch (error: any) {
    res.status(400).json({ success: false, message: error.message })
  }
}