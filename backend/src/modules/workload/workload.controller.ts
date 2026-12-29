
import { Request, Response } from 'express'
import * as workloadService from './workload.service'
import {
  updateCapacitySchema,
  reassignTaskSchema,
} from './workload.validation'

export async function getTeamWorkload(req: Request, res: Response) {
  try {
    const workload = await workloadService.getTeamWorkload(
      String(req.params.teamId),
      res.locals.userId,
    )

    res.json({ success: true, workload })
  } catch (error: any) {
    res.status(400).json({
      success: false,
      message: error.message,
    })
  }
}

export async function updateCapacity(req: Request, res: Response) {
  try {
    const data = updateCapacitySchema.parse(req.body)

    const member = await workloadService.updateMemberCapacity(
      String(req.params.teamId),
      res.locals.userId,
      String(req.params.userId),
      data.weeklyCapacityMinutes,
    )

    res.json({
      success: true,
      message: 'Member capacity updated',
      member,
    })
  } catch (error: any) {
    res.status(400).json({
      success: false,
      message: error.message,
    })
  }
}

export async function getRecommendations(req: Request, res: Response) {
  try {
    const recommendations =
      await workloadService.getRedistributionRecommendations(
        String(req.params.teamId),
        res.locals.userId,
      )

    res.json({
      success: true,
      count: recommendations.length,
      recommendations,
    })
  } catch (error: any) {
    res.status(400).json({
      success: false,
      message: error.message,
    })
  }
}

export async function approveReassignment(req: Request, res: Response) {
  try {
    const data = reassignTaskSchema.parse(req.body)

    const task = await workloadService.reassignTask(
      String(req.params.teamId),
      res.locals.userId,
      data.taskId,
      data.targetUserId,
    )

    res.json({
      success: true,
      message: 'Task reassigned successfully',
      task,
    })
  } catch (error: any) {
    res.status(400).json({
      success: false,
      message: error.message,
    })
  }
}
    