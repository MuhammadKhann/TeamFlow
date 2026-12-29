    import { z } from 'zod'

export const createProjectSchema = z.object({
  teamId: z.string().uuid(),
  name: z.string().min(2).max(100),
  description: z.string().max(1000).optional(),
  status: z.enum(['PLANNED', 'ACTIVE', 'ON_HOLD', 'COMPLETED', 'ARCHIVED']).optional(),
  priority: z.enum(['LOW', 'MEDIUM', 'HIGH', 'URGENT']).optional(),
  startDate: z.string().datetime().optional(),
  endDate: z.string().datetime().optional(),
}).refine(data => !data.startDate || !data.endDate || new Date(data.endDate) >= new Date(data.startDate), {
  message: 'Project end date must be on or after its start date',
})

export const updateProjectSchema = z.object({
  name: z.string().min(2).max(100).optional(),
  description: z.string().max(1000).nullable().optional(),
  status: z.enum(['PLANNED', 'ACTIVE', 'ON_HOLD', 'COMPLETED', 'ARCHIVED']).optional(),
  priority: z.enum(['LOW', 'MEDIUM', 'HIGH', 'URGENT']).optional(),
  startDate: z.string().datetime().nullable().optional(),
  endDate: z.string().datetime().nullable().optional(),
}).refine(data => !data.startDate || !data.endDate || data.startDate === null || data.endDate === null || new Date(data.endDate) >= new Date(data.startDate), {
  message: 'Project end date must be on or after its start date',
})