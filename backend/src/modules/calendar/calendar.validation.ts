import { z } from 'zod'

export const createEventSchema = z.object({
  teamId: z.string().uuid(),
  projectId: z.string().uuid().nullable().optional(),
  title: z.string().min(2).max(150),
  description: z.string().max(2000).optional(),
  type: z.enum(['MEETING', 'DEADLINE', 'MILESTONE', 'REMINDER', 'OTHER']).optional(),
  startAt: z.string().datetime(),
  endAt: z.string().datetime(),
  allDay: z.boolean().optional(),
  location: z.string().max(200).nullable().optional(),
}).refine(data => new Date(data.endAt) > new Date(data.startAt), {
  message: 'End time must be after start time',
})

export const updateEventSchema = z.object({
  projectId: z.string().uuid().nullable().optional(),
  title: z.string().min(2).max(150).optional(),
  description: z.string().max(2000).nullable().optional(),
  type: z.enum(['MEETING', 'DEADLINE', 'MILESTONE', 'REMINDER', 'OTHER']).optional(),
  startAt: z.string().datetime().optional(),
  endAt: z.string().datetime().optional(),
  allDay: z.boolean().optional(),
  location: z.string().max(200).nullable().optional(),
})