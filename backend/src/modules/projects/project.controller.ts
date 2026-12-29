import { Request, Response } from 'express'
import {
  createProjectSchema,
  updateProjectSchema,
} from './project.validation'

import {
  createProject,
  getTeamProjects,
  getProjectById,
  updateProject,
  deleteProject,
} from './project.service'

export const create = async (req: Request, res: Response) => {
  try {
    const data = createProjectSchema.parse(req.body)
    const project = await createProject(res.locals.userId, data)

    res.status(201).json({ success: true, project })
  } catch (error: any) {
    res.status(400).json({ success: false, message: error.message })
  }
}

export const list = async (req: Request, res: Response) => {
  try {
    const teamId = String(req.params.teamId)
    const projects = await getTeamProjects(teamId, res.locals.userId)

    res.json({ success: true, projects })
  } catch (error: any) {
    res.status(403).json({ success: false, message: error.message })
  }
}

export const getOne = async (req: Request, res: Response) => {
  try {
    const project = await getProjectById(
      String(req.params.id),
      res.locals.userId
    )

    res.json({ success: true, project })
  } catch (error: any) {
    res.status(403).json({ success: false, message: error.message })
  }
}

export const update = async (req: Request, res: Response) => {
  try {
    const data = updateProjectSchema.parse(req.body)
    const project = await updateProject(
      String(req.params.id),
      res.locals.userId,
      data
    )

    res.json({ success: true, project })
  } catch (error: any) {
    res.status(400).json({ success: false, message: error.message })
  }
}

export const remove = async (req: Request, res: Response) => {
  try {
    const result = await deleteProject(
      String(req.params.id),
      res.locals.userId
    )

    res.json({ success: true, ...result })
  } catch (error: any) {
    res.status(403).json({ success: false, message: error.message })
  }
}