import { z } from 'zod'


export const reassignTaskSchema = z.object({
  taskId: z.string().uuid(),
  targetUserId: z.string().uuid(),
})

export const updateCapacitySchema = z.object({
  weeklyCapacityMinutes: z.number().int().min(60).max(10080),
})