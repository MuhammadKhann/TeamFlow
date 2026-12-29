
import 'dotenv/config'
import express from 'express'
import cors from 'cors'
import helmet from 'helmet'
import { rateLimit } from 'express-rate-limit'
import { createServer } from 'http'
import { prisma } from './config/database'

import authRoutes from './modules/auth/auth.routes'
import teamRoutes from './modules/teams/team.routes'
import projectRoutes from './modules/projects/project.routes'
import taskRoutes from './modules/tasks/task.routes'
import calendarRoutes from './modules/calendar/calendar.routes'
import timeRoutes from './modules/time-tracking/time.routes'
import workloadRoutes from './modules/workload/workload.routes'
import chatRoutes from './modules/chat/chat.routes'
import { initializeChatSocket } from './modules/chat/chat.socket'

const app = express()
const server = createServer(app)

app.use(helmet())
const allowedOrigins = (process.env.FRONTEND_URL || 'http://localhost:5173')
  .split(',')
  .map(origin => origin.trim())
  .filter(Boolean)
app.use(cors({
  origin(origin, callback) {
    if (!origin || allowedOrigins.includes(origin)) return callback(null, true)
    return callback(new Error('Origin is not allowed by CORS'))
  },
  credentials: true,
}))
app.use(express.json({ limit: '1mb' }))
app.use(express.urlencoded({ extended: false, limit: '1mb' }))

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 30,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: { success: false, message: 'Too many authentication attempts. Please try again later.' },
})
app.use('/api/v1/auth/login', authLimiter)
app.use('/api/v1/auth/register', authLimiter)
app.use('/api/v1/auth/forgot-password', authLimiter)

app.use('/api/v1/teams', teamRoutes)
app.use('/api/v1/auth', authRoutes)
app.use('/api/v1/projects', projectRoutes)
app.use('/api/v1/tasks', taskRoutes)
app.use('/api/v1/calendar', calendarRoutes)
app.use('/api/v1/time-tracking', timeRoutes)
app.use('/api/v1/workload', workloadRoutes)
app.use('/api/v1/chat', chatRoutes)

app.get('/api/v1/health', async (req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1`

    res.json({
      success: true,
      message: 'TeamFlow API is running',
      database: 'connected',
    })
  } catch {
    res.status(500).json({
      success: false,
      message: 'Database connection failed',
    })
  }
})

app.use((_req, res) => {
  res.status(404).json({ success: false, message: 'API route not found' })
})

app.use((error: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  const message = error instanceof Error ? error.message : 'Unexpected server error'
  res.status(message.includes('CORS') ? 403 : 500).json({
    success: false,
    message: process.env.NODE_ENV === 'production' ? 'Request failed' : message,
  })
})

initializeChatSocket(server)

const PORT = Number(process.env.PORT) || 5000

server.listen(PORT, () => {
  console.log(`TeamFlow server running on port ${PORT}`)
})
