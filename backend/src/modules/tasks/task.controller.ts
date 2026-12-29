import { Request, Response } from 'express'
import { createTaskSchema, updateTaskSchema  } from './task.validation'

import {
  createTask,
  getProjectTasks,
  getMyTasks,
  getTaskById,
  updateTask,
  deleteTask,
  submitTaskForReview,
reviewTask,
} from './task.service'

export const create = async (req: Request, res: Response) => {
  try {
    const data = createTaskSchema.parse(req.body)
    const task = await createTask(res.locals.userId, data)

    res.status(201).json({ success: true, task })
  } catch (error: any) {
    res.status(400).json({ success: false, message: error.message })
  }
}

export const listByProject = async (req: Request, res: Response) => {
  try {
    const tasks = await getProjectTasks(
      String(req.params.projectId),
      res.locals.userId
    )

    res.json({ success: true, tasks })
  } catch (error: any) {
    res.status(403).json({ success: false, message: error.message })
  }
}

export const listMine = async (req: Request, res: Response) => {
  try {
    const tasks = await getMyTasks(res.locals.userId)
    res.json({ success: true, tasks })
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message })
  }
}

export const getOne = async (req: Request, res: Response) => {
  try {
    const task = await getTaskById(
      String(req.params.id),
      res.locals.userId
    )

    res.json({ success: true, task })
  } catch (error: any) {
    res.status(403).json({ success: false, message: error.message })
  }
}

export const update = async (req: Request, res: Response) => {
  try {
    const data = updateTaskSchema.parse(req.body)
    const task = await updateTask(
      String(req.params.id),
      res.locals.userId,
      data
    )

    res.json({ success: true, task })
  } catch (error: any) {
    res.status(400).json({ success: false, message: error.message })
  }
}

export const remove = async (req: Request, res: Response) => {
  try {
    const result = await deleteTask(
      String(req.params.id),
      res.locals.userId
    )

    res.json({ success: true, ...result })
  } catch (error: any) {
    res.status(403).json({ success: false, message: error.message })
  }
}

export const submitForReview = async (req: Request, res: Response) => {
  try {
    const task = await submitTaskForReview(
      String(req.params.id),
      res.locals.userId
    )

    res.json({ success: true, message: 'Task submitted for review', task })
  } catch (error: any) {
    res.status(400).json({ success: false, message: error.message })
  }
}

export const review = async (req: Request, res: Response) => {
  try {
    const { action, reason } = req.body

    if (!['APPROVED', 'REJECTED'].includes(action)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid review action',
      })
    }

    if (action === 'REJECTED' && !reason?.trim()) {
      return res.status(400).json({
        success: false,
        message: 'A rejection reason is required',
      })
    }

    const task = await reviewTask(
      String(req.params.id),
      res.locals.userId,
      action,
      reason
    )

    res.json({
      success: true,
      message: action === 'APPROVED' ? 'Task approved' : 'Task rejected',
      task,
    })
  } catch (error: any) {
    res.status(400).json({ success: false, message: error.message })
  }
}