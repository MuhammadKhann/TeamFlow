import { Request, Response } from 'express'
import * as timeService from './time.service'
import { startTimerSchema, stopTimerSchema } from './time.validation'

export async function start(req: Request, res: Response) {
  try {
    const data = startTimerSchema.parse(req.body)
    const entry = await timeService.startTimer(res.locals.userId, data)

    res.status(201).json({
      success: true,
      message: 'Timer started',
      entry,
    })
  } catch (error: any) {
    res.status(400).json({
      success: false,
      message: error.message,
    })
  }
}

export async function stop(req: Request, res: Response) {
  try {
    const data = stopTimerSchema.parse(req.body)
    const entry = await timeService.stopTimer(
      res.locals.userId,
      data.taskId,
    )

    res.json({
      success: true,
      message: 'Timer stopped',
      entry,
    })
  } catch (error: any) {
    res.status(400).json({
      success: false,
      message: error.message,
    })
  }
}

export async function getMyEntries(req: Request, res: Response) {
  try {
    const entries = await timeService.getMyTimeEntries(res.locals.userId)

    res.json({
      success: true,
      entries,
    })
  } catch (error: any) {
    res.status(400).json({
      success: false,
      message: error.message,
    })
  }
}

export async function getTaskEntries(req: Request, res: Response) {
  try {
    const taskId = req.params.taskId

    if (typeof taskId !== 'string') {
      res.status(400).json({
        success: false,
        message: 'Invalid task ID',
      })
      return
    }

    const entries = await timeService.getTaskTimeEntries(
      taskId,
      res.locals.userId,
    )

    res.json({
      success: true,
      entries,
    })
  } catch (error: any) {
    res.status(400).json({
      success: false,
      message: error.message,
    })
  }
}