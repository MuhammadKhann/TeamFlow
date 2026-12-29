
import './App.css'
import './mobile.css'
import { BarChart3, CalendarDays, Clock, FolderKanban, LayoutDashboard, ListChecks, Menu, MessageCircle, Users, X } from 'lucide-react'
import DialogHost from './DialogHost'
import { askConfirm, askForm, cancelDialog } from './dialog'
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { io, type Socket } from 'socket.io-client'
import axios from 'axios'

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api/v1'
const SOCKET_URL = API_URL.replace(/\/api\/v1\/?$/, '')
const api = axios.create({ baseURL: API_URL })

api.interceptors.request.use(config => {
  const accessToken = localStorage.getItem('teamflow_access_token')
  if (accessToken) config.headers.Authorization = `Bearer ${accessToken}`
  return config
})

let refreshInFlight: Promise<string | null> | null = null
api.interceptors.response.use(
  response => response,
  async error => {
    const original = error.config
    const refreshToken = localStorage.getItem('teamflow_refresh_token')
    if (error.response?.status !== 401 || !original || original._retry ||
        String(original.url || '').includes('/auth/')) {
      return Promise.reject(error)
    }
    if (!refreshToken) {
      localStorage.removeItem('teamflow_access_token')
      return Promise.reject(error)
    }
    original._retry = true
    if (!refreshInFlight) {
      refreshInFlight = axios.post(`${API_URL}/auth/refresh`, { refreshToken })
        .then(response => {
          const nextAccess = response.data?.data?.accessToken
          const nextRefresh = response.data?.data?.refreshToken
          if (!nextAccess || !nextRefresh) throw new Error('Invalid refresh response')
          localStorage.setItem('teamflow_access_token', nextAccess)
          localStorage.setItem('teamflow_refresh_token', nextRefresh)
          return nextAccess as string
        })
        .catch(() => {
          localStorage.removeItem('teamflow_access_token')
          localStorage.removeItem('teamflow_refresh_token')
          window.location.assign(window.location.pathname)
          return null
        })
        .finally(() => { refreshInFlight = null })
    }
    const nextToken = await refreshInFlight
    if (!nextToken) return Promise.reject(error)
    original.headers = original.headers || {}
    original.headers.Authorization = `Bearer ${nextToken}`
    return api(original)
  },
)

function storeSession(accessToken: string, refreshToken: string) {
  localStorage.setItem('teamflow_access_token', accessToken)
  localStorage.setItem('teamflow_refresh_token', refreshToken)
}


type User = {
  id: string
  name: string
  email: string
  avatarUrl?: string | null
}

type Team = {
  id: string
  name: string
  description?: string | null
  members: { userId: string; role: string; user: User }[]
}



type ReadReceipt = { userId: string; readAt: string }

type ChatMessage = {
  id: string
  teamId: string
  senderId: string
  content: string
  editedAt: string | null
  deletedAt: string | null
  createdAt: string
  sender: User
  reads: ReadReceipt[]
}

type Project = {
  id: string
  name: string
  description?: string | null
  status: string
  priority?: string
  startDate?: string | null
  endDate?: string | null
  _count?: { tasks: number }
  tasks?: Task[]
}

type Task = {
  id: string
  title: string
  description?: string | null
  status: string
  priority: string
  dueDate?: string | null
  estimatedMinutes?: number | null
  assignedTo?: User | null
  assignedToId?: string | null
  project?: { id: string; name: string; teamId?: string }


reviews?: {
  id: string
  action: 'SUBMITTED' | 'APPROVED' | 'REJECTED'
  reason?: string | null
  createdAt: string
  actor: User
}[]
}

type CalendarEvent = {
  id: string
  type?: string
  location?: string | null
  title: string
  description?: string | null
  startAt: string
  endAt: string
  project?: { name: string } | null
  createdBy?: User
}

type Workload = {
  user: User
  role: string
  weeklyCapacityMinutes: number
  activeTaskCount: number
  overdueTaskCount: number
  dueSoonTaskCount: number
  trackedHours: number
  remainingHours: number
  upcomingWorkloadHours: number
  utilizationPercent: number
  workloadStatus: string
}

type TimeEntry = {
  id: string
  task?: { title: string }
  taskId: string
  startedAt: string
  endedAt: string | null
  durationMinutes?: number | null
}



type View =
  | 'dashboard'
  | 'projects'
  | 'tasks'
  | 'calendar'
  | 'team'
  | 'workload'
  | 'time'
  | 'chat'

function getUserId(token: string) {
  try {
    const payload = token.split('.')[1]
    const base64 = payload.replace(/-/g, '+').replace(/_/g, '/')
    return JSON.parse(atob(base64)).sub as string
  } catch {
    return ''
  }
}

function getList<T>(response: any, keys: string[]): T[] {
  let value = response?.data
  for (const key of keys) {
    if (value?.[key] !== undefined) {
      value = value[key]
      break
    }
  }
  return Array.isArray(value) ? value : []
}

function formatDate(value?: string | null) {
  if (!value) return 'Not set'
  const date = new Date(value)
  return Number.isNaN(date.getTime())
    ? 'Not set'
    : date.toLocaleDateString([], { day: 'numeric', month: 'short', year: 'numeric' })
}

function toLocalDateTimeInput(value: string) {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ''
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16)
}

function toLocalDateInput(value: string) {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ''
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 10)
}

function formatDateTime(value?: string | null) {
  if (!value) return 'Not set'
  const date = new Date(value)
  return Number.isNaN(date.getTime())
    ? 'Not set'
    : date.toLocaleString([], {
        day: 'numeric',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit',
      })
}

const toOptions = (list: string[]) => list.map(value => ({ value, label: titleCase(value) }))
const PRIORITIES = ['LOW', 'MEDIUM', 'HIGH', 'URGENT']

function titleCase(value?: string) {
  if (!value) return 'Unknown'
  return value.toLowerCase().replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase())
}

function App() {
  const [token, setToken] = useState(() => localStorage.getItem('teamflow_access_token') || '')
  const [userId, setUserId] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
const [confirmPassword, setConfirmPassword] = useState('')
const [name, setName] = useState('')
const [authMode, setAuthMode] = useState<'login' | 'register' | 'forgot' | 'reset'>(() => new URLSearchParams(window.location.search).has('token') ? 'reset' : 'login')
const [resetToken] = useState(() => new URLSearchParams(window.location.search).get('token') || '')
const [resetPasswordValue, setResetPasswordValue] = useState('')
const [resetConfirmValue, setResetConfirmValue] = useState('')
  const [teams, setTeams] = useState<Team[]>([])
  const [selectedTeam, setSelectedTeam] = useState<Team | null>(null)
  const [teamName, setTeamName] = useState('')
const [teamDescription, setTeamDescription] = useState('')
const [newMemberName, setNewMemberName] = useState('')
const [newMemberEmail, setNewMemberEmail] = useState('')
const [newMemberRole, setNewMemberRole] = useState<'LEADER' | 'MEMBER'>('MEMBER')
const [createdCredentials, setCreatedCredentials] = useState<{
  name: string
  email: string
  password: string
} | null>(null)

const [teamBusy, setTeamBusy] = useState(false)
const [teamNotice, setTeamNotice] = useState('')
const [inviteEmail, setInviteEmail] = useState('')
const [inviteRole, setInviteRole] = useState<'ADMIN' | 'LEADER' | 'MEMBER'>('MEMBER')
const [inviteToken, setInviteToken] = useState('')
const [pendingInvitations, setPendingInvitations] = useState<{id:string;email:string;role:string;expiresAt:string;createdAt:string}[]>([])
const [joinToken, setJoinToken] = useState('')
const [teamActionBusy, setTeamActionBusy] = useState(false)
  const [activeView, setActiveView] = useState<View>('dashboard')
  const [projects, setProjects] = useState<Project[]>([])
  const [tasks, setTasks] = useState<Task[]>([])

  const [projectName, setProjectName] = useState('')
  const [projectDescription, setProjectDescription] = useState('')
  const [projectPriority, setProjectPriority] = useState('MEDIUM')
  const [projectStartDate, setProjectStartDate] = useState('')
  const [projectEndDate, setProjectEndDate] = useState('')
const [estimatedMinutes, setEstimatedMinutes] = useState('60')

  const [taskTitle, setTaskTitle] = useState('')
  const [taskDescription, setTaskDescription] = useState('')
  const [taskProjectId, setTaskProjectId] = useState('')
  const [taskAssigneeId, setTaskAssigneeId] = useState('')
  const [taskPriority, setTaskPriority] = useState('MEDIUM')
  const [taskDueDate, setTaskDueDate] = useState('')

  const [projectBusy, setProjectBusy] = useState(false)
  const [taskBusy, setTaskBusy] = useState(false)
  const [creationNotice, setCreationNotice] = useState('')

  const [events, setEvents] = useState<CalendarEvent[]>([])
  const [eventTitle, setEventTitle] = useState('')
  const [eventDescription, setEventDescription] = useState('')
  const [eventStart, setEventStart] = useState('')
  const [eventEnd, setEventEnd] = useState('')
  const [eventType, setEventType] = useState('MEETING')
  const [eventLocation, setEventLocation] = useState('')
  const [eventProjectId, setEventProjectId] = useState('')
  const [eventAllDay, setEventAllDay] = useState(false)
  const [eventBusy, setEventBusy] = useState(false)
  const [recommendations, setRecommendations] = useState<any[]>([])
  const [workload, setWorkload] = useState<Workload[]>([])
  const [timeEntries, setTimeEntries] = useState<TimeEntry[]>([])
  const [timerBusy, setTimerBusy] = useState(false)

  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [messageInput, setMessageInput] = useState('')
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editingContent, setEditingContent] = useState('')
  const [loading, setLoading] = useState(false)
  const [pageLoading, setPageLoading] = useState(false)
  const [error, setError] = useState('')
  const [connected, setConnected] = useState(false)

  const [menuOpen, setMenuOpen] = useState(false)
  const socketRef = useRef<Socket | null>(null)
  const bottomRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    if (!token) return

    api.defaults.headers.common.Authorization = `Bearer ${token}`
    setUserId(getUserId(token))

    api.get('/auth/me')
      .then(({ data }) => { if (data?.data?.email) setEmail(data.data.email) })
      .catch(() => undefined)

    api.get('/teams')
      .then(({ data }) => {
        const loadedTeams: Team[] = data.teams || []
        setTeams(loadedTeams)
        setSelectedTeam(current => current || loadedTeams[0] || null)
      })
      .catch(() => setError('Could not load teams. Please log in again.'))
  }, [token])

  // Load data for the selected workspace.
  useEffect(() => {
    if (!token || !selectedTeam) return

    let cancelled = false
    setPageLoading(true)
    setError('')

    async function loadWorkspace() {
      try {
const [projectResponse, taskResponse, eventResponse] = await Promise.all([
  api.get(`/projects/team/${selectedTeam!.id}`).catch(() => ({ data: [] })),
  api.get('/tasks/my-tasks').catch(() => ({ data: [] })),
  api.get(`/calendar/team/${selectedTeam!.id}`).catch(() => ({ data: [] })),
])

if (cancelled) return

const loadedProjects = getList<Project>(projectResponse, ['projects'])
setProjects(loadedProjects)

const myTasks = getList<Task>(taskResponse, ['tasks'])

const myRole = selectedTeam!.members.find(
  member => member.userId === userId
)?.role

if (myRole === 'OWNER' || myRole === 'LEADER' || myRole === 'ADMIN') {
  const taskResponses = await Promise.all(
    loadedProjects.map(project =>
      api.get(`/tasks/project/${project.id}`).catch(() => ({ data: [] }))
    )
  )

  if (cancelled) return

  const teamTasks = taskResponses.flatMap(response =>
    getList<Task>(response, ['tasks'])
  )

  setTasks(teamTasks)
} else {
  setTasks(myTasks.filter(task =>
    !task.project?.teamId || task.project.teamId === selectedTeam!.id
  ))
}

setEvents(getList<CalendarEvent>(eventResponse, ['events']))
      } catch {
        if (!cancelled) setError('Some workspace data could not be loaded.')
      } finally {
        if (!cancelled) setPageLoading(false)
      }
    }

    loadWorkspace()
    return () => { cancelled = true }
  }, [token, selectedTeam?.id])

  useEffect(() => {
    if (!token || activeView !== 'workload' || !selectedTeam) return

    api.get(`/workload/team/${selectedTeam.id}`)
      .then(response => setWorkload(getList<Workload>(response, ['workload'])))
      .catch(err => setError(err.response?.data?.message || 'Workload is only available to team managers.'))
    api.get(`/workload/team/${selectedTeam.id}/recommendations`)
      .then(response => setRecommendations(getList<any>(response, ['recommendations'])))
      .catch(() => setRecommendations([]))
  }, [token, activeView, selectedTeam?.id])

  useEffect(() => {
    if (token && selectedTeam && activeView === 'team') loadInvitations(selectedTeam.id)
  }, [token, activeView, selectedTeam?.id])

  useEffect(() => {
  if (!token || activeView !== 'time') return

  api.get('/time-tracking/my')
    .then(response => {
      setTimeEntries(getList<TimeEntry>(response, ['entries']))
    })
    .catch(err => {
      setError(err.response?.data?.message || 'Could not load time entries.')
    })
}, [token, activeView])

  // Real-time team chat.
  useEffect(() => {
    if (!token || !selectedTeam) return

    setMessages([])
    const socket = io(SOCKET_URL, {
      auth: { token },
      transports: ['websocket', 'polling'],
    })
    socketRef.current = socket

    socket.on('connect', () => {
      setConnected(true)
      socket.emit('join_team', selectedTeam.id, (result: { success: boolean; message?: string }) => {
        if (!result.success) setError(result.message || 'Could not join team chat.')
      })
    })

    socket.on('disconnect', () => setConnected(false))
    socket.on('connect_error', () => {
      setConnected(false)
      const refreshedToken = localStorage.getItem('teamflow_access_token')
      if (refreshedToken && refreshedToken !== token) {
        socket.auth = { token: refreshedToken }
        socket.connect()
        return
      }
      setError('Chat connection failed. Check that the backend is running or sign in again.')
    })

    socket.on('new_message', (message: ChatMessage) => {
      if (message.teamId !== selectedTeam.id) return
      setMessages(current => current.some(item => item.id === message.id)
        ? current
        : [...current, message])
      if (message.senderId !== userId) socket.emit('mark_read', selectedTeam.id)
    })

    socket.on('message_updated', (updated: ChatMessage) => {
      setMessages(current => current.map(message =>
        message.id === updated.id ? updated : message
      ))
    })

    socket.on('message_deleted', (deleted: { id: string; deletedAt: string }) => {
      setMessages(current => current.map(message =>
        message.id === deleted.id
          ? { ...message, content: '', deletedAt: deleted.deletedAt }
          : message
      ))
    })

    socket.on('messages_read', (data: { teamId: string; userId: string; messageIds: string[] }) => {
      if (data.teamId !== selectedTeam.id) return
      setMessages(current => current.map(message => {
        if (!data.messageIds.includes(message.id)) return message
        if (message.reads.some(read => read.userId === data.userId)) return message
        return {
          ...message,
          reads: [...message.reads, { userId: data.userId, readAt: new Date().toISOString() }],
        }
      }))
    })

    api.get(`/chat/teams/${selectedTeam.id}/messages`)
      .then(({ data }) => {
        const incoming: ChatMessage[] = data.messages || []
        setMessages(current => {
          const existingIds = new Set(current.map(message => message.id))
          return [
            ...incoming.filter(message => !existingIds.has(message.id)),
            ...current,
          ].sort((a, b) =>
            new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
          )
        })
        if (socket.connected) socket.emit('mark_read', selectedTeam.id)
      })
      .catch(() => setError('Could not load message history.'))

    return () => {
      socket.disconnect()
      socketRef.current = null
      setConnected(false)
    }
  }, [token, selectedTeam?.id, userId])

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
  }, [messages, activeView])

  // Views are kept in browser history so the Android back button and
  // back gestures move between screens instead of leaving the app.
  useEffect(() => {
    function onPopState(event: PopStateEvent) {
      cancelDialog()
      setMenuOpen(false)
      setActiveView(event.state?.view || 'dashboard')
    }
    window.addEventListener('popstate', onPopState)
    return () => window.removeEventListener('popstate', onPopState)
  }, [])

  function goTo(view: View) {
    setError('')
    if (menuOpen) {
      // Reuse the history entry that was added when the menu opened.
      window.history.replaceState({ view }, '')
      setMenuOpen(false)
    } else if (view !== activeView) {
      window.history.pushState({ view }, '')
    }
    setActiveView(view)
  }

  function openMenu() {
    window.history.pushState({ view: activeView }, '')
    setMenuOpen(true)
  }

  function closeMenu() {
    setMenuOpen(false)
    window.history.back()
  }

  async function handleLogin(event: FormEvent) {
    event.preventDefault()
    setLoading(true)
    setError('')
    try {
      const { data } = await api.post('/auth/login', { email, password })
      const session = data.data
      storeSession(session.accessToken, session.refreshToken)
      setToken(session.accessToken)
      setEmail(session.user?.email || email)
      setPassword('')
    } catch (err: any) {
      setError(err.response?.data?.message || 'Login failed.')
    } finally {
      setLoading(false)
    }
  }


  async function handleRegister(event: FormEvent) {
  event.preventDefault()
  setError('')

  if (password.length < 8) {
    setError('Password must contain at least 8 characters.')
    return
  }

  if (password !== confirmPassword) {
    setError('Passwords do not match.')
    return
  }

  setLoading(true)

  try {
    const { data } = await api.post('/auth/register', {
      name,
      email,
      password,
    })

    const accessToken = data.data?.accessToken || data.accessToken
    const refreshToken = data.data?.refreshToken || data.refreshToken

    if (accessToken && refreshToken) {
      storeSession(accessToken, refreshToken)
      setToken(accessToken)
      setEmail(data.data?.user?.email || email)
      setPassword('')
      setConfirmPassword('')
    } else {
      setAuthMode('login')
      setPassword('')
      setConfirmPassword('')
      setError('Account created successfully. Please sign in.')
    }
  } catch (err: any) {
    setError(err.response?.data?.message || 'Registration failed.')
  } finally {
    setLoading(false)
  }
}
  async function handleForgotPassword(event: FormEvent) {
    event.preventDefault()
    setLoading(true)
    setError('')
    try {
      const response = await api.post('/auth/forgot-password', { email })
      setError(response.data?.message || 'If the account exists, a reset email will be sent.')
      setAuthMode('login')
    } catch (err: any) {
      setError(err.response?.data?.message || 'Could not process password reset request.')
    } finally {
      setLoading(false)
    }
  }

  async function handleResetPassword(event: FormEvent) {
    event.preventDefault()
    if (!resetToken) { setError('Password reset token is missing.'); return }
    if (resetPasswordValue.length < 8) { setError('Password must contain at least 8 characters.'); return }
    if (resetPasswordValue !== resetConfirmValue) { setError('Passwords do not match.'); return }
    setLoading(true)
    setError('')
    try {
      await api.post('/auth/reset-password', { token: resetToken, password: resetPasswordValue })
      window.history.replaceState({}, '', window.location.pathname)
      setAuthMode('login')
      setPassword('')
      setError('Password reset successfully. Please sign in.')
    } catch (err: any) {
      setError(err.response?.data?.message || 'Could not reset password.')
    } finally {
      setLoading(false)
    }
  }

  async function logout() {
    const refreshToken = localStorage.getItem('teamflow_refresh_token')
    try {
      if (refreshToken) await axios.post(`${API_URL}/auth/logout`, { refreshToken })
    } catch { /* local logout must still complete */ }
    localStorage.removeItem('teamflow_access_token')
    localStorage.removeItem('teamflow_refresh_token')
    socketRef.current?.disconnect()
    setToken('')
    setUserId('')
    setTeams([])
    setSelectedTeam(null)
    setProjects([])
    setTasks([])
    setEvents([])
    setMessages([])
    setActiveView('dashboard')
    setMenuOpen(false)
    window.history.replaceState(null, '')
    delete api.defaults.headers.common.Authorization
  }

  function sendMessage(event: FormEvent) {
    event.preventDefault()
    const content = messageInput.trim()
    if (!content || !selectedTeam || !socketRef.current?.connected) return

    socketRef.current.emit('send_message', {
      teamId: selectedTeam.id,
      content,
    }, (result: { success: boolean; message?: string }) => {
      if (!result.success) {
        setError(result.message || 'Message could not be sent.')
      } else {
        setMessageInput('')
      }
    })
  }

  async function saveEdit(messageId: string) {
    const content = editingContent.trim()
    if (!content) return
    try {
      await api.patch(`/chat/messages/${messageId}`, { content })
      setEditingId(null)
      setEditingContent('')
    } catch (err: any) {
      setError(err.response?.data?.message || 'Could not edit message.')
    }
  }

  async function deleteMessage(messageId: string) {
    if (!await askConfirm('Delete this message?')) return
    try {
      await api.delete(`/chat/messages/${messageId}`)
    } catch (err: any) {
      setError(err.response?.data?.message || 'Could not delete message.')
    }
  }

  async function updateTaskStatus(task: Task, status: string) {
    try {
      await api.patch(`/tasks/${task.id}`, { status })
      setTasks(current => current.map(item =>
        item.id === task.id ? { ...item, status } : item
      ))
    } catch (err: any) {
      setError(err.response?.data?.message || 'Could not update task status.')
    }
  }


  async function submitForReview(task: Task) {
  try {
    await api.post(`/tasks/${task.id}/submit-review`)

    setTasks(current => current.map(item =>
      item.id === task.id
        ? { ...item, status: 'IN_REVIEW' }
        : item
    ))

    setError('')
  } catch (err: any) {
    setError(err.response?.data?.message || 'Could not submit task for review.')
  }
}

async function handleTaskReview(task: Task, action: 'APPROVED' | 'REJECTED') {
  let reason: string | undefined

  if (action === 'REJECTED') {
    const values = await askForm('Reject task', [
      { name: 'reason', label: 'Reason for rejecting this task', type: 'textarea', required: true },
    ], 'Reject')
    if (!values) return
    reason = values.reason.trim()

    if (!reason) {
      setError('A rejection reason is required.')
      return
    }
  }

  try {
    await api.post(`/tasks/${task.id}/review`, { action, reason })

    setTasks(current => current.map(item =>
      item.id === task.id
        ? {
            ...item,
            status: action === 'APPROVED' ? 'COMPLETED' : 'IN_PROGRESS',
          }
        : item
    ))

    await reloadTeamTasks()
    setError('')
  } catch (err: any) {
    setError(err.response?.data?.message || 'Could not review task.')
  }
}
  const myTasks = tasks
  const completedTasks = myTasks.filter(task => task.status === 'COMPLETED').length
  const pendingTasks = myTasks.filter(task => task.status !== 'COMPLETED').length
  const activeProjects = projects.filter(project => project.status === 'ACTIVE').length
  const upcomingEvents = [...events]
    .filter(event => new Date(event.startAt).getTime() >= Date.now())
    .sort((a, b) => new Date(a.startAt).getTime() - new Date(b.startAt).getTime())
    .slice(0, 5)

  const navigation: { id: View; label: string; section: string }[] = [
    { id: 'dashboard', label: 'Overview', section: 'WORKSPACE' },
    { id: 'projects', label: 'Projects', section: 'WORKSPACE' },
    { id: 'tasks', label: 'My Tasks', section: 'WORKSPACE' },
    { id: 'calendar', label: 'Calendar', section: 'WORKSPACE' },
    { id: 'team', label: 'Team Members', section: 'MANAGE' },
    { id: 'workload', label: 'Workload', section: 'MANAGE' },
    { id: 'time', label: 'Time Tracking', section: 'MANAGE' },
    { id: 'chat', label: 'Team Chat', section: 'COMMUNICATION' },
  ]

  if (!token) {
  return (
    <main className="login-page">
      <DialogHost />
      <form
        className="login-card"
        onSubmit={authMode === 'login' ? handleLogin : authMode === 'register' ? handleRegister : authMode === 'forgot' ? handleForgotPassword : handleResetPassword}
      >
        <div className="brand-mark">T</div>

        <h1>{authMode === 'login' ? 'Welcome to TeamFlow' : authMode === 'register' ? 'Create your account' : authMode === 'forgot' ? 'Reset your password' : 'Choose a new password'}</h1>

        <p>
          {authMode === 'login' ? 'Sign in to continue to your workspace.' :
           authMode === 'register' ? 'Join TeamFlow and start managing your work.' :
           authMode === 'forgot' ? 'Enter your email and we will send a reset link if the account exists.' :
           'Enter and confirm your new password.'}
        </p>

        {authMode === 'register' && (
          <>
            <label>Full Name</label>
            <input
              type="text"
              autoComplete="name"
              value={name}
              onChange={e => setName(e.target.value)}
              placeholder="Your full name"
              minLength={2}
              maxLength={100}
              required
            />
          </>
        )}

        {authMode !== 'reset' && (
          <>
            <label>Email</label>
            <input
              type="email"
              autoComplete="email"
              autoCapitalize="none"
              value={email}
              onChange={e => setEmail(e.target.value)}
              placeholder="you@example.com"
              required
            />
          </>
        )}

        {(authMode === 'login' || authMode === 'register') && (
          <>
            <label>Password</label>
            <input
              type="password"
              autoComplete={authMode === 'register' ? 'new-password' : 'current-password'}
              value={password}
              onChange={e => setPassword(e.target.value)}
              placeholder="Enter your password"
              minLength={8}
              required
            />
          </>
        )}

        {authMode === 'register' && (
          <>
            <label>Confirm Password</label>
            <input
              type="password"
              value={confirmPassword}
              onChange={e => setConfirmPassword(e.target.value)}
              placeholder="Confirm your password"
              minLength={8}
              required
            />
          </>
        )}

        {authMode === 'reset' && (
          <>
            <label>New Password</label>
            <input type="password" autoComplete="new-password" value={resetPasswordValue} onChange={e => setResetPasswordValue(e.target.value)} minLength={8} required />
            <label>Confirm New Password</label>
            <input type="password" autoComplete="new-password" value={resetConfirmValue} onChange={e => setResetConfirmValue(e.target.value)} minLength={8} required />
          </>
        )}

        {error && <div className="error-message">{error}</div>}

        <button className="primary-button" disabled={loading}>
          {loading ? 'Please wait...' : authMode === 'login' ? 'Sign in' : authMode === 'register' ? 'Create Account' : authMode === 'forgot' ? 'Send reset link' : 'Reset Password'}
        </button>

        <div className="auth-switch">
          {authMode === 'login' ? (
            <>
              <button type="button" onClick={() => { setAuthMode('forgot'); setError('') }}>Forgot password?</button>
              <span> · </span>
              Don't have an account?{' '}
              <button type="button" onClick={() => { setAuthMode('register'); setError('') }}>Sign Up</button>
            </>
          ) : (
            <button type="button" onClick={() => { setAuthMode('login'); setError('') }}>Back to Sign In</button>
          )}
        </div>
      </form>
    </main>
  )
}
  function renderDashboard() {
    return (
      <>
        <div className="page-heading">
          <div>
            <h1>Overview</h1>
            <p>Here is what is happening in {selectedTeam?.name || 'your workspace'}.</p>
          </div>
        </div>

        <div className="stats-grid">
          <StatCard label="Total Projects" value={projects.length} detail={`${activeProjects} active`} />
          <StatCard label="My Tasks" value={myTasks.length} detail={`${pendingTasks} pending`} />
          <StatCard label="Completed Tasks" value={completedTasks} detail="Tasks completed" />
          <StatCard label="Team Members" value={selectedTeam?.members.length || 0} detail="Workspace members" />
        </div>

        <div className="dashboard-grid">
          <section className="content-card">
            <div className="card-heading">
              <h2>My Tasks</h2>
              <button className="text-button" onClick={() => goTo('tasks')}>View all</button>
            </div>
            {myTasks.slice(0, 5).map(task => (
              <TaskRow key={task.id} task={task} />
            ))}
            {myTasks.length === 0 && <EmptyText text="No tasks assigned to you yet." />}
          </section>

          <section className="content-card">
            <div className="card-heading">
              <h2>Upcoming Events</h2>
              <button className="text-button" onClick={() => goTo('calendar')}>View calendar</button>
            </div>
            {upcomingEvents.map(event => (
              <div className="event-row" key={event.id}>
                <div className="event-date">{formatDate(event.startAt)}</div>
                <div>
                  <strong>{event.title}</strong>
                  <small>{formatDateTime(event.startAt)}</small>
                </div>
              </div>
            ))}
            {upcomingEvents.length === 0 && <EmptyText text="No upcoming events." />}
          </section>
        </div>

        <section className="content-card">
          <div className="card-heading">
            <h2>Recent Projects</h2>
            <button className="text-button" onClick={() => goTo('projects')}>View all</button>
          </div>
          <ProjectGrid items={projects.slice(0, 3)} />
        </section>
      </>
    )
  }
function renderProjects() {
  const currentRole = selectedTeam?.members.find(
    member => member.userId === userId
  )?.role

  const canCreateProject = ['OWNER', 'ADMIN', 'LEADER'].includes(
    currentRole || ''
  )

  return (
    <>
      <PageHeading
        title="Projects"
        subtitle="Projects in your selected workspace."
      />
      <div className="stats-grid compact-stats">
        <StatCard label="All Projects" value={projects.length} />
        <StatCard label="Active" value={activeProjects} />
        <StatCard
          label="Completed"
          value={projects.filter(p => p.status === 'COMPLETED').length}
        />
      </div>

      {canCreateProject && (
        <section className="content-card">
          <h3>Create Project</h3>
          <p>Create a new project for your team.</p>

          <form className="team-form" onSubmit={handleCreateProject}>
            <input
              value={projectName}
              onChange={e => setProjectName(e.target.value)}
              placeholder="Project name"
              minLength={2}
              maxLength={100}
              required
            />

            <textarea
              value={projectDescription}
              onChange={e => setProjectDescription(e.target.value)}
              placeholder="Project description"
              maxLength={1000}
            />

            <select
              value={projectPriority}
              onChange={e => setProjectPriority(e.target.value)}
            >
              <option value="LOW">Low priority</option>
              <option value="MEDIUM">Medium priority</option>
              <option value="HIGH">High priority</option>
              <option value="URGENT">Urgent</option>
            </select>

            <label>Start date</label>
            <input
              type="date"
              value={projectStartDate}
              onChange={e => setProjectStartDate(e.target.value)}
            />

            <label>End date</label>
            <input
              type="date"
              value={projectEndDate}
              min={projectStartDate || undefined}
              onChange={e => setProjectEndDate(e.target.value)}
            />

            <button type="submit" disabled={projectBusy}>
              {projectBusy ? 'Creating...' : 'Create Project'}
            </button>
          </form>

          {creationNotice && <p>{creationNotice}</p>}
        </section>
      )}

      <section className="content-card">
        <div className="project-grid">
          {projects.map(project => (
            <article className="project-card" key={project.id}>
              <div className="project-card-top">
                <span className="project-symbol">{project.name.charAt(0).toUpperCase()}</span>
                <StatusPill value={project.status} />
              </div>
              <h3>{project.name}</h3>
              <p>{project.description || 'No project description provided.'}</p>
              <div className="project-card-footer">
                <span>{project._count?.tasks ?? project.tasks?.length ?? 0} tasks</span>
                <span>{formatDate(project.endDate)}</span>
              </div>
              {canCreateProject && (
                <div className="task-actions project-actions">
                  <button type="button" onClick={() => handleUpdateProject(project)}>Edit</button>
                  {['OWNER','ADMIN'].includes(currentRole || '') && <button type="button" className="danger-button" onClick={() => handleDeleteProject(project)}>Delete</button>}
                </div>
              )}
            </article>
          ))}
        </div>
        {projects.length === 0 && <EmptyText text="No projects found for this team." />}
      </section>
    </>
  )
}
function renderTasks() {
  const currentRole = selectedTeam?.members.find(
    member => member.userId === userId
  )?.role

  const canReview = ['OWNER', 'ADMIN', 'LEADER'].includes(currentRole || '')

return (
    <>
      <PageHeading
        title="My Tasks"
        subtitle={canReview
          ? 'View team tasks and review submitted work.'
          : 'Manage your assigned tasks and submit completed work for review.'}
      />

{canReview && (
  <section className="content-card">
    <h3>Create and Assign Task</h3>
    <p>Assign work to a Leader or Member of your team.</p>

    <form className="team-form" onSubmit={handleCreateTask}>
      <input
        value={taskTitle}
        onChange={e => setTaskTitle(e.target.value)}
        placeholder="Task title"
        minLength={2}
        maxLength={150}
        required
      />

      <textarea
        value={taskDescription}
        onChange={e => setTaskDescription(e.target.value)}
        placeholder="Task description"
        maxLength={2000}
      />

      <select
        value={taskProjectId}
        onChange={e => setTaskProjectId(e.target.value)}
        required
      >
        <option value="">Select Project</option>
        {projects.map(project => (
          <option key={project.id} value={project.id}>
            {project.name}
          </option>
        ))}
      </select>

      <select
        value={taskAssigneeId}
        onChange={e => setTaskAssigneeId(e.target.value)}
        required
      >
        <option value="">Assign To</option>
        {selectedTeam?.members
          .filter(member => ['LEADER', 'MEMBER'].includes(member.role))
          .map(member => (
            <option key={member.userId} value={member.userId}>
              {member.user.name} ({member.role})
            </option>
          ))}
      </select>

      <select
        value={taskPriority}
        onChange={e => setTaskPriority(e.target.value)}
      >
        <option value="LOW">Low Priority</option>
        <option value="MEDIUM">Medium Priority</option>
        <option value="HIGH">High Priority</option>
        <option value="URGENT">Urgent</option>
      </select>

      <label>Due Date</label>
      <input
        type="date"
        value={taskDueDate}
        onChange={e => setTaskDueDate(e.target.value)}
      />

      <label>Estimated effort (minutes)</label>
      <input type="number" min="0" step="15" value={estimatedMinutes} onChange={e => setEstimatedMinutes(e.target.value)} />

      <button
        type="submit"
        disabled={
          taskBusy ||
          projects.length === 0 ||
          !selectedTeam?.members.some(
            member => ['LEADER', 'MEMBER'].includes(member.role)
          )
        }
      >
        {taskBusy ? 'Creating...' : 'Create and Assign Task'}
      </button>
    </form>

    {creationNotice && <p className="success-message">{creationNotice}</p>}

    {projects.length === 0 && (
      <p>Create a project before assigning tasks.</p>
    )}
  </section>
)}

      <div className="stats-grid compact-stats">
        <StatCard label="Total Tasks" value={myTasks.length} />
        <StatCard label="Pending" value={pendingTasks} />
        <StatCard label="Completed" value={completedTasks} />
        <StatCard
          label="Awaiting Review"
          value={myTasks.filter(task => task.status === 'IN_REVIEW').length}
        />
      </div>

      <section className="content-card">
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Task</th>
                <th>Project</th>
                <th>Priority</th>
                <th>Due date</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>

            <tbody>
              {myTasks.map(task => (
                <tr key={task.id}>
                  <td data-label="Task">
                    <strong>{task.title}</strong>
                    <small>{task.description || 'No description'}</small>
                    {canReview && task.assignedTo && (
                      <small>Assigned to: {task.assignedTo.name}</small>
                    )}
                  </td>

                  <td data-label="Project">{task.project?.name || '—'}</td>
                  <td data-label="Priority"><StatusPill value={task.priority} /></td>
                  <td data-label="Due date">{formatDate(task.dueDate)}</td>

                  <td data-label="Status">
                    <StatusPill value={task.status} />
                  </td>

                  <td data-label="Actions">
                    <div className="task-actions">
                      {!canReview &&
                        !['IN_REVIEW', 'COMPLETED'].includes(task.status) && (
                          <>
                            <select
                              value={task.status}
                              onChange={e => updateTaskStatus(task, e.target.value)}
                            >
                              <option value="TODO">To do</option>
                              <option value="IN_PROGRESS">In progress</option>
                              <option value="BLOCKED">Blocked</option>
                            </select>

                            {task.status === 'IN_PROGRESS' && (
                              <button onClick={() => submitForReview(task)}>
                                Submit for Review
                              </button>
                            )}
                          </>
                        )}

                      {canReview && (
                        <>
                          <button type="button" onClick={() => handleUpdateTask(task)}>Edit</button>
                          { !['IN_REVIEW','COMPLETED'].includes(task.status) && (
                            <select aria-label={`Status for ${task.title}`} value={task.status} onChange={e => updateTaskStatus(task, e.target.value)}>
                              <option value="TODO">To do</option><option value="IN_PROGRESS">In progress</option><option value="BLOCKED">Blocked</option>
                            </select>
                          )}
                          <button type="button" className="danger-button" onClick={() => handleDeleteTask(task)}>Delete</button>
                        </>
                      )}

                      {canReview && task.status === 'IN_REVIEW' && (
                        <>
                          <button onClick={() => handleTaskReview(task, 'APPROVED')}>
                            Approve
                          </button>

                          <button
                            className="danger-button"
                            onClick={() => handleTaskReview(task, 'REJECTED')}
                          >
                            Reject
                          </button>
                        </>
                      )}
{task.reviews && task.reviews.length > 0 && (
  <div className="task-review-history">
    <strong>Review History</strong>

    {task.reviews.map(review => (
      <div key={review.id}>
        <small>
          {titleCase(review.action)} by {review.actor.name}
          {' · '}
          {formatDateTime(review.createdAt)}
        </small>

        {review.reason && (
          <small>Reason: {review.reason}</small>
        )}
      </div>
    ))}
  </div>
)}
                      {task.status === 'IN_REVIEW' && !canReview && (
                        <small>Waiting for review</small>
                      )}

                      {task.status === 'COMPLETED' && (
                        <small>Approved</small>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {myTasks.length === 0 && (
          <EmptyText text="No tasks found for this workspace." />
        )}
      </section>
    </>
  )
}

  function renderCalendar() {
    const sorted = [...events].sort((a, b) =>
      new Date(a.startAt).getTime() - new Date(b.startAt).getTime()
    )
    return (
      <>
        <PageHeading title="Calendar" subtitle="Team events and scheduled activities." />
        {['OWNER','ADMIN','LEADER'].includes(selectedTeam?.members.find(member => member.userId === userId)?.role || '') && (
          <section className="content-card">
            <h3>Create Calendar Event</h3>
            <form className="team-form" onSubmit={handleCreateEvent}>
              <input value={eventTitle} onChange={e => setEventTitle(e.target.value)} placeholder="Event title" required minLength={2} />
              <textarea value={eventDescription} onChange={e => setEventDescription(e.target.value)} placeholder="Description (optional)" />
              <select value={eventType} onChange={e => setEventType(e.target.value)}>
                <option value="MEETING">Meeting</option><option value="DEADLINE">Deadline</option><option value="MILESTONE">Milestone</option><option value="REMINDER">Reminder</option><option value="OTHER">Other</option>
              </select>
              <select value={eventProjectId} onChange={e => setEventProjectId(e.target.value)}>
                <option value="">No linked project</option>{projects.map(project => <option key={project.id} value={project.id}>{project.name}</option>)}
              </select>
              <label><input type="checkbox" checked={eventAllDay} onChange={e => setEventAllDay(e.target.checked)} /> All-day event</label>
              <label>Starts</label><input type="datetime-local" value={eventStart} onChange={e => setEventStart(e.target.value)} required />
              <label>Ends</label><input type="datetime-local" value={eventEnd} min={eventStart || undefined} onChange={e => setEventEnd(e.target.value)} required />
              <input value={eventLocation} onChange={e => setEventLocation(e.target.value)} placeholder="Location (optional)" />
              <button type="submit" disabled={eventBusy}>{eventBusy ? 'Saving...' : 'Create Event'}</button>
            </form>
          </section>
        )}
        <section className="content-card">
          {sorted.map(event => (
            <div className="calendar-row" key={event.id}>
              <div className="calendar-date">
                <strong>{new Date(event.startAt).toLocaleDateString([], { day: '2-digit' })}</strong>
                <span>{new Date(event.startAt).toLocaleDateString([], { month: 'short' })}</span>
              </div>
              <div className="calendar-details">
                <strong>{event.title}</strong>
                {event.type && <small>{titleCase(event.type)}</small>}
                <p>{event.description || 'No description'}</p>
                <small>{formatDateTime(event.startAt)} – {formatDateTime(event.endAt)}</small>
                {event.project?.name && <small>Project: {event.project.name}</small>}
                {event.location && <small>Location: {event.location}</small>}
                {(['OWNER','ADMIN','LEADER'].includes(selectedTeam?.members.find(member => member.userId === userId)?.role || '') || event.createdBy?.id === userId) && (
                  <div className="task-actions">
                    <button type="button" onClick={() => handleEditEvent(event)}>Edit</button>
                    <button type="button" className="danger-button" onClick={() => handleDeleteEvent(event)}>Delete</button>
                  </div>
                )}
              </div>
            </div>
          ))}
          {sorted.length === 0 && <EmptyText text="No calendar events found." />}
        </section>
      </>
    )
  }
async function refreshTeams(preferredTeamId?: string) {
  const response = await api.get('/teams')
  const loadedTeams = getList<Team>(response, ['teams'])

  setTeams(loadedTeams)

  setSelectedTeam(current =>
    loadedTeams.find(team => team.id === preferredTeamId) ||
    loadedTeams.find(team => team.id === current?.id) ||
    loadedTeams[0] ||
    null
  )
}

async function handleCreateTeam(event: FormEvent<HTMLFormElement>) {
  event.preventDefault()

  if (!teamName.trim()) return

  setTeamBusy(true)
  setError('')
  setTeamNotice('')

  try {
    const response = await api.post('/teams', {
      name: teamName.trim(),
      description: teamDescription.trim() || undefined,
    })

    const createdTeam = response.data.team

    await refreshTeams(createdTeam.id)

    setTeamName('')
    setTeamDescription('')
    setTeamNotice('Team created successfully. You are its Owner.')
  } catch (err: any) {
    setError(err.response?.data?.message || 'Could not create team.')
  } finally {
    setTeamBusy(false)
  }
}

async function handleUpdateProject(project: Project) {
  const values = await askForm('Edit project', [
    { name: 'name', label: 'Project name', value: project.name, required: true },
    { name: 'description', label: 'Description', type: 'textarea', value: project.description || '' },
    { name: 'status', label: 'Status', type: 'select', value: project.status, options: toOptions(['PLANNED', 'ACTIVE', 'ON_HOLD', 'COMPLETED', 'ARCHIVED']) },
    { name: 'priority', label: 'Priority', type: 'select', value: project.priority || 'MEDIUM', options: toOptions(PRIORITIES) },
  ])
  if (!values) return
  const { name, description, status: normalizedStatus, priority: normalizedPriority } = values
  if (!name.trim()) return
  try {
    await api.patch(`/projects/${project.id}`, { name: name.trim(), description: description.trim() || null, status: normalizedStatus, priority: normalizedPriority })
    if (selectedTeam) {
      const response = await api.get(`/projects/team/${selectedTeam.id}`)
      setProjects(getList<Project>(response, ['projects']))
    }
  } catch (err: any) { setError(err.response?.data?.message || 'Could not update project.') }
}

async function handleDeleteProject(project: Project) {
  if (!await askConfirm(`Delete project "${project.name}" and all its tasks?`)) return
  try {
    await api.delete(`/projects/${project.id}`)
    setProjects(current => current.filter(item => item.id !== project.id))
    setTasks(current => current.filter(task => task.project?.id !== project.id))
  } catch (err: any) { setError(err.response?.data?.message || 'Could not delete project.') }
}

async function handleUpdateTask(task: Task) {
  const values = await askForm('Edit task', [
    { name: 'title', label: 'Task title', value: task.title, required: true },
    { name: 'description', label: 'Description', type: 'textarea', value: task.description || '' },
    { name: 'estimate', label: 'Estimated minutes', type: 'number', value: String(task.estimatedMinutes || 0) },
    { name: 'priority', label: 'Priority', type: 'select', value: task.priority, options: toOptions(PRIORITIES) },
    { name: 'dueDate', label: 'Due date', type: 'date', value: task.dueDate ? toLocalDateInput(task.dueDate) : '' },
    { name: 'assigneeId', label: 'Assignee', type: 'select', value: task.assignedToId || task.assignedTo?.id || '', options: [
      { value: '', label: 'Unassigned' },
      ...(selectedTeam?.members || []).map(member => ({ value: member.userId, label: `${member.user.name} (${titleCase(member.role)})` })),
    ] },
  ])
  if (!values) return
  const { title, description, priority: normalizedPriority } = values
  if (!title.trim()) return
  const minutes = Number(values.estimate)
  if (!Number.isInteger(minutes) || minutes < 0) { setError('Estimated minutes must be a non-negative whole number.'); return }
  const dueDate = values.dueDate ? new Date(`${values.dueDate}T23:59:00`).toISOString() : null
  const assignee = selectedTeam?.members.find(member => member.userId === values.assigneeId)
  try {
    await api.patch(`/tasks/${task.id}`, { title: title.trim(), description: description.trim() || null, estimatedMinutes: minutes, priority: normalizedPriority, dueDate, assignedToId: assignee?.userId || null })
    await reloadTeamTasks()
  } catch (err: any) { setError(err.response?.data?.message || 'Could not update task.') }
}

async function handleDeleteTask(task: Task) {
  if (!await askConfirm(`Delete task "${task.title}"?`)) return
  try {
    await api.delete(`/tasks/${task.id}`)
    setTasks(current => current.filter(item => item.id !== task.id))
  } catch (err: any) { setError(err.response?.data?.message || 'Could not delete task.') }
}

async function reloadTeamTasks() {
  if (!selectedTeam) return
  const responses = await Promise.all(projects.map(project => api.get(`/tasks/project/${project.id}`)))
  setTasks(responses.flatMap(response => getList<Task>(response, ['tasks'])))
}

async function handleCreateEvent(event: FormEvent<HTMLFormElement>) {
  event.preventDefault()
  if (!selectedTeam || !eventTitle.trim() || !eventStart || !eventEnd) return
  const startAt = new Date(eventStart).toISOString()
  const endAt = new Date(eventEnd).toISOString()
  if (new Date(endAt) <= new Date(startAt)) { setError('Event end must be after its start.'); return }
  setEventBusy(true)
  try {
    await api.post('/calendar', { teamId: selectedTeam.id, projectId: eventProjectId || null, title: eventTitle.trim(), description: eventDescription.trim() || undefined, type: eventType, startAt, endAt, allDay: eventAllDay, location: eventLocation.trim() || undefined })
    const response = await api.get(`/calendar/team/${selectedTeam.id}`)
    setEvents(getList<CalendarEvent>(response, ['events']))
    setEventTitle(''); setEventDescription(''); setEventStart(''); setEventEnd(''); setEventLocation(''); setEventProjectId(''); setEventAllDay(false)
  } catch (err: any) { setError(err.response?.data?.message || 'Could not create event.') }
  finally { setEventBusy(false) }
}

async function handleDeleteEvent(event: CalendarEvent) {
  if (!await askConfirm(`Delete event "${event.title}"?`)) return
  try {
    await api.delete(`/calendar/${event.id}`)
    setEvents(current => current.filter(item => item.id !== event.id))
  } catch (err: any) { setError(err.response?.data?.message || 'Could not delete event.') }
}

async function handleEditEvent(event: CalendarEvent) {
  const values = await askForm('Edit event', [
    { name: 'title', label: 'Event title', value: event.title, required: true },
    { name: 'description', label: 'Description', type: 'textarea', value: event.description || '' },
    { name: 'start', label: 'Starts', type: 'datetime-local', value: toLocalDateTimeInput(event.startAt), required: true },
    { name: 'end', label: 'Ends', type: 'datetime-local', value: toLocalDateTimeInput(event.endAt), required: true },
    { name: 'location', label: 'Location', value: event.location || '' },
  ])
  if (!values) return
  const { title, description, location } = values
  if (!title.trim()) return
  const startAt = new Date(values.start).toISOString()
  const endAt = new Date(values.end).toISOString()
  if (new Date(endAt) <= new Date(startAt)) { setError('Event end must be after its start.'); return }
  try {
    await api.patch(`/calendar/${event.id}`, { title: title.trim(), description: description.trim() || null, startAt, endAt, location: location.trim() || null })
    if (selectedTeam) {
      const response = await api.get(`/calendar/team/${selectedTeam.id}`)
      setEvents(getList<CalendarEvent>(response, ['events']))
    }
  } catch (err: any) { setError(err.response?.data?.message || 'Could not update event.') }
}

async function loadRecommendations() {
  if (!selectedTeam) return
  try {
    const response = await api.get(`/workload/team/${selectedTeam.id}/recommendations`)
    setRecommendations(getList<any>(response, ['recommendations']))
  } catch (err: any) { setError(err.response?.data?.message || 'Could not load recommendations.') }
}

async function updateMemberCapacity(member: Workload) {
  if (!selectedTeam) return
  const values = await askForm(`Weekly capacity for ${member.user.name}`, [
    { name: 'hours', label: 'Hours per week', type: 'number', value: String(Math.round(member.weeklyCapacityMinutes / 60)), required: true },
  ])
  if (!values) return
  const hours = values.hours
  const value = Number(hours)
  if (!Number.isFinite(value) || value <= 0 || value > 168) { setError('Capacity must be between 1 and 168 hours.'); return }
  try {
    await api.patch(`/workload/team/${selectedTeam.id}/member/${member.user.id}/capacity`, { weeklyCapacityMinutes: Math.round(value * 60) })
    const response = await api.get(`/workload/team/${selectedTeam.id}`)
    setWorkload(getList<Workload>(response, ['workload']))
  } catch (err: any) { setError(err.response?.data?.message || 'Could not update capacity.') }
}

async function reassignRecommendedTask(recommendation: any) {
  if (!selectedTeam || !recommendation.task?.id || !recommendation.suggestedAssignee?.id) return
  if (!await askConfirm(`Reassign "${recommendation.task.title}" to ${recommendation.suggestedAssignee.name}?`)) return
  try {
    await api.post(`/workload/team/${selectedTeam.id}/reassign`, { taskId: recommendation.task.id, targetUserId: recommendation.suggestedAssignee.id })
    await loadRecommendations()
    const response = await api.get(`/workload/team/${selectedTeam.id}`)
    setWorkload(getList<Workload>(response, ['workload']))
    await reloadTeamTasks()
  } catch (err: any) { setError(err.response?.data?.message || 'Could not reassign task.') }
}

async function handleCreateProject(event: FormEvent<HTMLFormElement>) {
  event.preventDefault()

  if (!selectedTeam || !projectName.trim()) return

  setProjectBusy(true)
  setError('')
  setCreationNotice('')

  try {
    await api.post('/projects', {
      teamId: selectedTeam.id,
      name: projectName.trim(),
      description: projectDescription.trim() || undefined,
      priority: projectPriority,
      status: 'ACTIVE',
      startDate: projectStartDate
        ? new Date(`${projectStartDate}T00:00:00`).toISOString()
        : undefined,
      endDate: projectEndDate
        ? new Date(`${projectEndDate}T23:59:00`).toISOString()
        : undefined,
    })

    const response = await api.get(`/projects/team/${selectedTeam.id}`)
    const updatedProjects = getList<Project>(response, ['projects'])

    setProjects(updatedProjects)
    setProjectName('')
    setProjectDescription('')
    setProjectPriority('MEDIUM')
    setProjectStartDate('')
    setProjectEndDate('')
    setCreationNotice('Project created successfully.')
  } catch (err: any) {
    setError(err.response?.data?.message || 'Could not create project.')
  } finally {
    setProjectBusy(false)
  }
}

async function handleCreateTask(event: FormEvent<HTMLFormElement>) {
  event.preventDefault()

  if (!taskTitle.trim() || !taskProjectId || !selectedTeam) return

  setTaskBusy(true)
  setError('')
  setCreationNotice('')

  try {
    await api.post('/tasks', {
      projectId: taskProjectId,
      title: taskTitle.trim(),
      description: taskDescription.trim() || undefined,
      priority: taskPriority,
      estimatedMinutes: Math.max(0, Number(estimatedMinutes) || 0),
      assignedToId: taskAssigneeId || null,
      dueDate: taskDueDate
        ? new Date(`${taskDueDate}T23:59:00`).toISOString()
        : undefined,
    })

    const responses = await Promise.all(
      projects.map(project =>
        api.get(`/tasks/project/${project.id}`)
      )
    )

    setTasks(
      responses.flatMap(response =>
        getList<Task>(response, ['tasks'])
      )
    )

    setTaskTitle('')
    setTaskDescription('')
    setTaskAssigneeId('')
    setTaskPriority('MEDIUM')
    setTaskDueDate('')
    setEstimatedMinutes('60')
    setCreationNotice('Task created and assigned successfully.')
  } catch (err: any) {
    setError(err.response?.data?.message || 'Could not create task.')
  } finally {
    setTaskBusy(false)
  }
}

async function loadInvitations(teamId = selectedTeam?.id) {
  if (!teamId) return
  try {
    const response = await api.get(`/teams/${teamId}/invitations`)
    setPendingInvitations(getList<{id:string;email:string;role:string;expiresAt:string;createdAt:string}>(response, ['invitations']))
  } catch {
    setPendingInvitations([])
  }
}

async function handleInviteMember(event: FormEvent<HTMLFormElement>) {
  event.preventDefault()
  if (!selectedTeam || !inviteEmail.trim()) return
  setTeamActionBusy(true)
  setError('')
  setInviteToken('')
  try {
    const response = await api.post(`/teams/${selectedTeam.id}/invitations`, {
      email: inviteEmail.trim(), role: inviteRole,
    })
    setInviteToken(response.data?.token || '')
    setInviteEmail('')
    await loadInvitations(selectedTeam.id)
    setTeamNotice('Invitation created. Copy the token and share it with the invited user.')
  } catch (err: any) {
    setError(err.response?.data?.message || 'Could not create invitation.')
  } finally { setTeamActionBusy(false) }
}

async function handleRevokeInvitation(invitationId: string) {
  if (!selectedTeam || !await askConfirm('Cancel this pending invitation?')) return
  try {
    await api.delete(`/teams/${selectedTeam.id}/invitations/${invitationId}`)
    await loadInvitations(selectedTeam.id)
  } catch (err: any) { setError(err.response?.data?.message || 'Could not cancel invitation.') }
}

async function handleAcceptInvitation(event: FormEvent<HTMLFormElement>) {
  event.preventDefault()
  if (!joinToken.trim()) return
  setTeamActionBusy(true)
  setError('')
  try {
    await api.post('/teams/accept-invitation', { token: joinToken.trim() })
    setJoinToken('')
    await refreshTeams()
    setTeamNotice('Invitation accepted. The team has been added to your workspaces.')
  } catch (err: any) {
    setError(err.response?.data?.message || 'Could not accept invitation.')
  } finally { setTeamActionBusy(false) }
}

async function handleChangeMemberRole(memberUserId: string, role: string) {
  if (!selectedTeam) return
  try {
    await api.patch(`/teams/${selectedTeam.id}/members/${memberUserId}/role`, { role })
    await refreshTeams(selectedTeam.id)
    setTeamNotice('Member role updated.')
  } catch (err: any) {
    setError(err.response?.data?.message || 'Could not update member role.')
  }
}

async function handleUpdateTeam() {
  if (!selectedTeam) return
  const values = await askForm('Edit team', [
    { name: 'name', label: 'Team name', value: selectedTeam.name, required: true },
    { name: 'description', label: 'Description', type: 'textarea', value: selectedTeam.description || '' },
  ])
  if (!values) return
  const { name, description } = values
  if (!name.trim()) return
  try {
    await api.patch(`/teams/${selectedTeam.id}`, { name: name.trim(), description: description.trim() || null })
    await refreshTeams(selectedTeam.id)
    setTeamNotice('Team details updated.')
  } catch (err: any) {
    setError(err.response?.data?.message || 'Could not update team.')
  }
}

async function handleDeleteTeam() {
  if (!selectedTeam || !await askConfirm(`Delete ${selectedTeam.name} and all its projects, tasks, events and chat? This cannot be undone.`)) return
  try {
    await api.delete(`/teams/${selectedTeam.id}`)
    await refreshTeams()
    setTeamNotice('Team deleted.')
  } catch (err: any) {
    setError(err.response?.data?.message || 'Could not delete team.')
  }
}

async function handleAddMember(event: FormEvent<HTMLFormElement>) {
  event.preventDefault()

  if (!selectedTeam || !newMemberName.trim() || !newMemberEmail.trim()) return

  setTeamBusy(true)
  setError('')
  setTeamNotice('')
  setCreatedCredentials(null)

  try {
    const response = await api.post(`/teams/${selectedTeam.id}/members`, {
      name: newMemberName.trim(),
      email: newMemberEmail.trim(),
      role: newMemberRole,
    })

    const temporaryPassword = response.data.temporaryPassword

    if (temporaryPassword) {
      setCreatedCredentials({
        name: response.data.member.user.name,
        email: response.data.member.user.email,
        password: temporaryPassword,
      })
      setTeamNotice('Account created and added to the team successfully.')
    } else {
      setTeamNotice('Existing account added to the team successfully.')
    }

    setNewMemberName('')
    setNewMemberEmail('')
    setNewMemberRole('MEMBER')

    await refreshTeams(selectedTeam.id)
  } catch (err: any) {
    setError(err.response?.data?.message || 'Could not add team member.')
  } finally {
    setTeamBusy(false)
  }
}




async function handleRemoveMember(memberUserId: string) {
  if (!selectedTeam) return

  if (!await askConfirm('Are you sure you want to remove this member?')) {
    return
  }

  setTeamBusy(true)
  setError('')

  try {
    await api.delete(
      `/teams/${selectedTeam.id}/members/${memberUserId}`
    )

    await refreshTeams(selectedTeam.id)
    setTeamNotice('Member removed from the team.')
  } catch (err: any) {
    setError(err.response?.data?.message || 'Could not remove member.')
  } finally {
    setTeamBusy(false)
  }
}


async function copyText(text: string, notice: string) {
  try {
    await navigator.clipboard.writeText(text)
    setTeamNotice(notice)
  } catch {
    setError('Could not copy. Press and hold the text to copy it.')
  }
}

function renderTeam() {
  const currentRole = selectedTeam?.members.find(
    member => member.userId === userId
  )?.role

  const isOwner = currentRole === 'OWNER'
  const isLeader = currentRole === 'LEADER'
  const canManage = isOwner || currentRole === 'ADMIN' || isLeader

  return (
    <>
      <PageHeading
        title="Team Management"
        subtitle="Create teams, add team leaders and members, and manage your team."
      />

      {teamNotice && (
        <div className="team-notice">{teamNotice}</div>
      )}

      <section className="content-card">
        <h3>Accept an Invitation</h3>
        <p>Sign in using the email address the invitation was sent to, then paste the token provided by the team manager.</p>
        <form className="team-form" onSubmit={handleAcceptInvitation}>
          <input autoCapitalize="none" autoCorrect="off" value={joinToken} onChange={e => setJoinToken(e.target.value)} placeholder="Paste invitation token" required />
          <button type="submit" disabled={teamActionBusy}>{teamActionBusy ? 'Joining...' : 'Accept Invitation'}</button>
        </form>
      </section>

      {!selectedTeam && (
        <section className="content-card">
          <h3>Create Your First Team</h3>
          <p>Create a workspace and become its Owner.</p>

          <form className="team-form" onSubmit={handleCreateTeam}>
            <input
              value={teamName}
              onChange={e => setTeamName(e.target.value)}
              placeholder="Team name"
              required
              minLength={2}
            />

            <textarea
              value={teamDescription}
              onChange={e => setTeamDescription(e.target.value)}
              placeholder="Team description (optional)"
              rows={3}
            />

            <button type="submit" disabled={teamBusy}>
              {teamBusy ? 'Creating...' : 'Create Team'}
            </button>
          </form>
        </section>
      )}

      {selectedTeam && (
        <>
          <section className="content-card">
            <div className="team-section-heading">
              <div>
                <h3>{selectedTeam.name}</h3>
                <p>{selectedTeam.description || 'No team description'}</p>
                <div className="task-actions">
                  {['OWNER','ADMIN'].includes(currentRole || '') && <button type="button" onClick={handleUpdateTeam}>Edit Team</button>}
                  {isOwner && <button type="button" className="danger-button" onClick={handleDeleteTeam}>Delete Team</button>}
                </div>
              </div>
              <StatusPill value={currentRole || 'MEMBER'} />
            </div>
          </section>

          {(isOwner || isLeader) && (
            <section className="content-card">
              <h3>Add Existing or New Member</h3>
              <p>
                Create a new account or add an existing account to this team.
              </p>

              <form className="team-form" onSubmit={handleAddMember}>
                <input
                  value={newMemberName}
                  onChange={e => setNewMemberName(e.target.value)}
                  placeholder="Full name"
                  minLength={2}
                  required
                />

                <input
                  type="email"
                  value={newMemberEmail}
                  onChange={e => setNewMemberEmail(e.target.value)}
                  placeholder="Email address"
                  required
                />

                <select
                  value={newMemberRole}
                  onChange={e =>
                    setNewMemberRole(e.target.value as 'LEADER' | 'MEMBER')
                  }
                  disabled={isLeader}
                >
                  {isOwner && (
                    <option value="LEADER">Team Leader</option>
                  )}
                  <option value="MEMBER">Member</option>
                </select>

                <button type="submit" disabled={teamBusy}>
                  {teamBusy ? 'Adding...' : 'Add to Team'}
                </button>
              </form>

              {createdCredentials && (
                <div className="invitation-token">
                  <h4>New Account Credentials</h4>
                  <p>Share these login details with the new user.</p>

                  <p>
                    <strong>Name:</strong> {createdCredentials.name}
                  </p>
                  <p>
                    <strong>Email:</strong> {createdCredentials.email}
                  </p>
                  <p>
                    <strong>Temporary Password:</strong>
                  </p>
                  <input value={createdCredentials.password} readOnly />

                  <button
                    type="button"
                    onClick={() => copyText(`Email: ${createdCredentials.email}\nPassword: ${createdCredentials.password}`, 'Login credentials copied.')}
                  >
                    Copy Credentials
                  </button>

                  <small>
                    Save these credentials now. The temporary password is
                    displayed only after account creation.
                  </small>
                </div>
              )}
            </section>
          )}

          {canManage && (
            <section className="content-card">
              <h3>Invite by Email</h3>
              <p>Create a secure invitation token for an existing or new TeamFlow account.</p>
              <form className="team-form" onSubmit={handleInviteMember}>
                <input type="email" value={inviteEmail} onChange={e => setInviteEmail(e.target.value)} placeholder="person@example.com" required />
                <select value={inviteRole} onChange={e => setInviteRole(e.target.value as 'ADMIN' | 'LEADER' | 'MEMBER')} disabled={isLeader}>
                  {isOwner && <option value="ADMIN">Admin</option>}
                  <option value="LEADER">Leader</option><option value="MEMBER">Member</option>
                </select>
                <button type="submit" disabled={teamActionBusy}>{teamActionBusy ? 'Creating...' : 'Create Invitation'}</button>
              </form>
              {inviteToken && <div className="invitation-token"><strong>Invitation token</strong><input value={inviteToken} readOnly /><button type="button" onClick={() => copyText(inviteToken, 'Invitation token copied.')}>Copy Token</button><small>Share this token securely. The invited user must sign in with the invited email and enter it below.</small></div>}
              <h4>Pending Invitations</h4>
              {pendingInvitations.map(invitation => <div className="event-row" key={invitation.id}><div><strong>{invitation.email}</strong><small>{titleCase(invitation.role)} · Expires {formatDate(invitation.expiresAt)}</small></div><button type="button" className="danger-button" onClick={() => handleRevokeInvitation(invitation.id)}>Cancel</button></div>)}
              {pendingInvitations.length === 0 && <EmptyText text="No pending invitations." />}
            </section>
          )}

          <section className="content-card">
            <h3>Team Members ({selectedTeam.members.length})</h3>

            <div className="member-grid">
              {selectedTeam.members.map(member => {
                const canRemove =
                  canManage &&
                  member.role !== 'OWNER' &&
                  (isOwner || member.role === 'MEMBER')

                return (
                  <div className="member-card" key={member.userId}>
                    <div className="member-avatar">
                      {member.user.name?.charAt(0).toUpperCase() || 'U'}
                    </div>

                    <div className="team-member-info">
                      <strong>{member.user.name}</strong>
                      <small>{member.user.email}</small>
                      <StatusPill value={member.role} />
                      {isOwner && member.role !== 'OWNER' && (
                        <select aria-label={`Role for ${member.user.name}`} value={member.role} onChange={e => handleChangeMemberRole(member.userId, e.target.value)}>
                          <option value="ADMIN">Admin</option><option value="LEADER">Leader</option><option value="MEMBER">Member</option>
                        </select>
                      )}

                      {canRemove && (
                        <button
                          type="button"
                          className="remove-member-button"
                          disabled={teamBusy}
                          onClick={() => handleRemoveMember(member.userId)}
                        >
                          Remove Member
                        </button>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          </section>
        </>
      )}
    </>
  )
}

  function renderWorkload() {
    return (
      <>
        <PageHeading title="Team Workload" subtitle="Capacity and task distribution across team members." />
        <section className="content-card">
          <div className="table-wrap">
            <table>
              <thead>
                <tr><th>Member</th><th>Active tasks</th><th>Overdue</th><th>Tracked hours</th><th>Capacity</th><th>Utilization</th><th>Actions</th></tr>
              </thead>
              <tbody>
                {workload.map(item => (
                  <tr key={item.user.id}>
                    <td data-label="Member"><strong>{item.user.name}</strong><small>{titleCase(item.role)}</small></td>
                    <td data-label="Active tasks">{item.activeTaskCount}</td>
                    <td data-label="Overdue">{item.overdueTaskCount}</td>
                    <td data-label="Tracked hours">{Number(item.trackedHours || 0).toFixed(1)}h</td>
                    <td data-label="Capacity">{Math.round((item.weeklyCapacityMinutes || 0) / 60)}h/week</td>
                    <td data-label="Utilization">
                      <div className="utilization">
                        <div className="utilization-track">
                          <span style={{ width: `${Math.min(item.utilizationPercent || 0, 100)}%` }} />
                        </div>
                        <small>{Math.round(item.utilizationPercent || 0)}%</small>
                      </div>
                    </td>
                    <td data-label="Actions"><button type="button" onClick={() => updateMemberCapacity(item)}>Edit Capacity</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {workload.length === 0 && <EmptyText text="No workload data available, or your account does not have manager access." />}
        </section>
        <section className="content-card">
          <div className="card-heading"><h3>Workload Recommendations</h3><button type="button" onClick={loadRecommendations}>Refresh</button></div>
          {recommendations.map((item, index) => (
            <div className="event-row" key={item.task?.id || index}>
              <div><strong>{item.task?.title}</strong><small>{item.reason}</small><small>Suggested: {item.suggestedAssignee?.name} · {Math.round((item.task?.remainingMinutes || 0) / 60 * 10) / 10}h remaining</small></div>
              <button type="button" onClick={() => reassignRecommendedTask(item)}>Reassign</button>
            </div>
          ))}
          {recommendations.length === 0 && <EmptyText text="No workload reassignments are currently recommended." />}
        </section>
      </>
    )
  }

 function renderTime() {
  const activeTimer = timeEntries.find(entry => !entry.endedAt)

  return (
    <>
      <PageHeading
        title="Time Tracking"
        subtitle="Track your working hours and review recorded sessions."
      />

      <section className="content-card">
        <h3>Timer</h3>

        {activeTimer ? (
          <div className="timer-active">
            <p>
              Currently tracking: <strong>{activeTimer.task?.title || 'Task'}</strong>
            </p>
            <p>Started: {formatDateTime(activeTimer.startedAt)}</p>
            <button
              className="primary-btn"
              disabled={timerBusy}
              onClick={stopTimer}
            >
              {timerBusy ? 'Please wait...' : 'Stop Timer'}
            </button>
          </div>
        ) : (
          <div>
            <p>No active timer.</p>
            <p>Select one of your assigned tasks to start tracking.</p>

            {tasks
              .filter(task => task.assignedToId === userId && task.status !== 'COMPLETED')
              .map(task => (
                <div className="timer-task" key={task.id}>
                  <span>{task.title}</span>
                  <button
                    disabled={timerBusy}
                    onClick={() => startTimer(task.id)}
                  >
                    Start Timer
                  </button>
                </div>
              ))}

            {tasks.filter(task => task.assignedToId === userId && task.status !== 'COMPLETED').length === 0 && (
              <EmptyText text="No available assigned tasks." />
            )}
          </div>
        )}
      </section>

      <section className="content-card">
        <h3>Time Entries</h3>

        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Task</th>
                <th>Started</th>
                <th>Ended</th>
                <th>Duration</th>
              </tr>
            </thead>
            <tbody>
              {timeEntries.map(entry => (
                <tr key={entry.id}>
                  <td data-label="Task">{entry.task?.title || 'Task'}</td>
                  <td data-label="Started">{formatDateTime(entry.startedAt)}</td>
                  <td data-label="Ended">{formatDateTime(entry.endedAt)}</td>
                  <td data-label="Duration">
                    {entry.durationMinutes != null
                      ? `${entry.durationMinutes} min`
                      : 'Running'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {timeEntries.length === 0 && (
          <EmptyText text="No time entries found." />
        )}
      </section>
    </>
  )
}

  async function refreshTimeEntries() {
  const response = await api.get('/time-tracking/my')
  setTimeEntries(getList<TimeEntry>(response, ['entries']))
}

async function startTimer(taskId: string) {
  try {
    setTimerBusy(true)
    setError('')

    await api.post('/time-tracking/start', { taskId })
    await refreshTimeEntries()
  } catch (err: any) {
    setError(err.response?.data?.message || 'Could not start timer.')
  } finally {
    setTimerBusy(false)
  }
}

async function stopTimer() {
  try {
    setTimerBusy(true)
    setError('')

    await api.post('/time-tracking/stop', {})
    await refreshTimeEntries()
  } catch (err: any) {
    setError(err.response?.data?.message || 'Could not stop timer.')
  } finally {
    setTimerBusy(false)
  }
}
  function renderChat() {
    return (
      <section className="chat-panel">
        {!selectedTeam && activeView !== 'team' ? (
  <div className="empty-state">
    <h2>Welcome to TeamFlow</h2>
    <p>Create or join a team to get started.</p>
    <button onClick={() => goTo('team')}>
      Manage Teams
    </button>
  </div>
) : (
          <>
            <header className="chat-header">
  <div>
    <h2>{selectedTeam?.name || 'No Team Selected'}</h2>
    <p>{selectedTeam?.members.length ?? 0} members</p>
    <p>
      <span className={`connection-dot ${connected ? 'online' : ''}`} />
      {connected ? 'Connected' : 'Connecting...'}
    </p>
  </div>
  <div className="chat-header-tag">Team chat</div>
</header>

            <div className="messages-area">
              {messages.length === 0 ? (
                <div className="empty-state"><h3>No messages yet</h3><p>Start the conversation with your team.</p></div>
              ) : messages.map(message => {
                const mine = message.senderId === userId
                const seen = message.reads.some(read => read.userId !== userId)
                return (
                  <div key={message.id} className={`message-row ${mine ? 'mine' : ''}`}>
                    {!mine && <div className="message-avatar">{message.sender.name.charAt(0).toUpperCase()}</div>}
                    <div className="message-content">
                      <div className="message-meta">
                        <strong>{mine ? 'You' : message.sender.name}</strong>
                        <span>{new Date(message.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                      </div>
                      <div className={`message-bubble ${mine ? 'own-bubble' : ''}`}>
                        {message.deletedAt ? <em className="deleted-message">This message was deleted</em> :
                          editingId === message.id ? (
                            <div className="edit-box">
                              <textarea value={editingContent} onChange={e => setEditingContent(e.target.value)} autoFocus />
                              <div className="edit-actions">
                                <button onClick={() => saveEdit(message.id)}>Save</button>
                                <button onClick={() => setEditingId(null)}>Cancel</button>
                              </div>
                            </div>
                          ) : <>
                            <p>{message.content}</p>
                            {message.editedAt && <small className="edited-label">edited</small>}
                          </>}
                      </div>
                      {mine && !message.deletedAt && (
                        <div className="message-actions">
                          <button onClick={() => { setEditingId(message.id); setEditingContent(message.content) }}>Edit</button>
                          <button onClick={() => deleteMessage(message.id)}>Delete</button>
                          <span className={`read-status ${seen ? 'read' : ''}`}>{seen ? 'Seen' : 'Unseen'}</span>
                        </div>
                      )}
                    </div>
                  </div>
                )
              })}
              <div ref={bottomRef} />
            </div>
            <form className="message-form" onSubmit={sendMessage}>
              <input enterKeyHint="send" aria-label="Message" value={messageInput} onChange={e => setMessageInput(e.target.value)} placeholder={connected ? 'Write a message...' : 'Connecting to chat...'} maxLength={5000} disabled={!connected} />
              <button className="send-button" onPointerDown={e => e.preventDefault()} disabled={!connected || !messageInput.trim()}>Send</button>
            </form>
            <div className="composer-hint">Press Send to share with your team</div>
          </>
        )}
      </section>
    )
  }

  const currentTitle = navigation.find(item => item.id === activeView)?.label || 'Overview'

  return (
    <main className="app-shell">
      <DialogHost />
      {menuOpen && <div className="menu-backdrop" onClick={closeMenu} />}
      <aside className={`sidebar ${menuOpen ? 'open' : ''}`}>
        <button type="button" className="menu-close" aria-label="Close menu" onClick={closeMenu}><X size={22} /></button>
        <div className="sidebar-brand">
          <div className="brand-mark">T</div>
          <span>TeamFlow</span>
        </div>

        <div className="sidebar-heading">WORKSPACES</div>
        <div className="team-list">
          {teams.map(team => (
            <button key={team.id} className={`team-button ${selectedTeam?.id === team.id ? 'active' : ''}`} onClick={() => { setSelectedTeam(team); goTo('dashboard') }}>
              <span className="team-avatar">{team.name.charAt(0).toUpperCase()}</span>
              <span className="team-name">{team.name}</span>
            </button>
          ))}
        </div>

        {['WORKSPACE', 'MANAGE', 'COMMUNICATION'].map(section => (
          <div className="nav-section" key={section}>
            <div className="sidebar-heading">{section}</div>
            {navigation.filter(item => item.section === section).map(item => (
              <button key={item.id} className={`nav-button ${activeView === item.id ? 'active' : ''}`} onClick={() => goTo(item.id)}>
                <span className="nav-indicator">{navIcons[item.id]}</span>
                {item.label}
              </button>
            ))}
          </div>
        ))}

        <div className="sidebar-bottom">
          <div className="user-info">
            <div className="user-avatar">{email.charAt(0).toUpperCase() || 'U'}</div>
            <div><strong>My account</strong><small>{email}</small></div>
          </div>
          <button className="logout-button" onClick={logout}>Log out</button>
        </div>
      </aside>

      <section className="main-panel">
        <header className="topbar">
          <div>
            <button type="button" className="menu-button" aria-label="Open menu" onClick={openMenu}><Menu size={22} /></button>
            <span className="breadcrumb">Workspace /</span>
            <strong>{currentTitle}</strong>
          </div>
          <div className="topbar-team">{selectedTeam?.name || 'No team selected'}</div>
        </header>

        {error && <div className="global-error">{error}<button onClick={() => setError('')}>Dismiss</button></div>}

        {activeView === 'chat' ? renderChat() : (
          <div className="page-content" key={activeView}>
            {pageLoading && <div className="loading-line">Loading workspace data...</div>}
            {!selectedTeam ? (
              activeView === 'team' ? renderTeam() :
              <div className="empty-state"><h2>Welcome to TeamFlow</h2><p>Create or join a team to get started.</p><button onClick={() => goTo('team')}>Open Team Management</button></div>
            ) : (
              <>
                {activeView === 'dashboard' && renderDashboard()}
                {activeView === 'projects' && renderProjects()}
                {activeView === 'tasks' && renderTasks()}
                {activeView === 'calendar' && renderCalendar()}
                {activeView === 'team' && renderTeam()}
                {activeView === 'workload' && renderWorkload()}
                {activeView === 'time' && renderTime()}
              </>
            )}
          </div>
        )}

        <nav className="tab-bar" aria-label="Main">
          {(['dashboard', 'projects', 'tasks', 'chat'] as View[]).map(view => (
            <button key={view} type="button" className={activeView === view ? 'active' : ''} onClick={() => goTo(view)}>
              {navIcons[view]}
              <span>{view === 'dashboard' ? 'Home' : view === 'chat' ? 'Chat' : view === 'tasks' ? 'Tasks' : 'Projects'}</span>
            </button>
          ))}
          <button type="button" className={['calendar', 'team', 'workload', 'time'].includes(activeView) ? 'active' : ''} onClick={openMenu}>
            <Menu size={20} />
            <span>More</span>
          </button>
        </nav>
      </section>
    </main>
  )
}

const navIcons: Record<View, ReactNode> = {
  dashboard: <LayoutDashboard size={20} />,
  projects: <FolderKanban size={20} />,
  tasks: <ListChecks size={20} />,
  calendar: <CalendarDays size={20} />,
  team: <Users size={20} />,
  workload: <BarChart3 size={20} />,
  time: <Clock size={20} />,
  chat: <MessageCircle size={20} />,
}

function PageHeading({ title, subtitle }: { title: string; subtitle: string }) {
  return <div className="page-heading"><div><h1>{title}</h1><p>{subtitle}</p></div></div>
}

function StatCard({ label, value, detail }: { label: string; value: number; detail?: string }) {
  return <div className="stat-card"><span>{label}</span><strong>{value}</strong>{detail && <small>{detail}</small>}</div>
}

function EmptyText({ text }: { text: string }) {
  return <div className="empty-text">{text}</div>
}

function StatusPill({ value }: { value: string }) {
  return <span className={`status-pill ${value?.toLowerCase().replace(/_/g, '-')}`}>{titleCase(value)}</span>
}

function TaskRow({ task }: { task: Task }) {
  return (
    <div className="task-row">
      <div className="task-row-main">
        <strong>{task.title}</strong>
        <small>{task.project?.name || 'No project'} · Due {formatDate(task.dueDate)}</small>
      </div>
      <StatusPill value={task.status} />
    </div>
  )
}

function ProjectGrid({ items }: { items: Project[] }) {
  return (
    <div className="project-grid">
      {items.map(project => (
        <article className="project-card" key={project.id}>
          <div className="project-card-top">
            <span className="project-symbol">{project.name.charAt(0).toUpperCase()}</span>
            <StatusPill value={project.status} />
          </div>
          <h3>{project.name}</h3>
          <p>{project.description || 'No project description provided.'}</p>
          <div className="project-card-footer">
            <span>{project._count?.tasks ?? project.tasks?.length ?? 0} tasks</span>
            <span>{formatDate(project.endDate)}</span>
          </div>
        </article>
      ))}
    </div>
  )
}

export default App

