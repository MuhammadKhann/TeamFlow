import { z } from 'zod'

export const startTimerSchema = z.object({
  taskId: z.string().uuid(),
  note: z.string().max(500).optional(),
})

export const stopTimerSchema = z.object({
  taskId: z.string().uuid().optional(),
})