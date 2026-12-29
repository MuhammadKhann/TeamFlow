import { Request, Response } from 'express'
import { prisma } from '../../config/database'
import {
  registerSchema,
  loginSchema,
  refreshSchema,
  logoutSchema
} from './auth.validation'

import {
  registerUser,
  loginUser,
  refreshSession,
  logoutUser
} from './auth.service'

import {
  forgotPasswordSchema,
  resetPasswordSchema
} from './auth.validation'

import {
  forgotPassword,
  resetPassword
} from './auth.service'


export const register = async (req: Request, res: Response) => {
  try {
    const validation = registerSchema.safeParse(req.body)

    if (!validation.success) {
      return res.status(400).json({
        success: false,
        errors: validation.error.issues,
      })
    }

    const { name, email, password } = validation.data
    const result = await registerUser(name, email, password)

    return res.status(201).json({
      success: true,
      message: 'Account created successfully',
      data: result,
    })
  } catch (error) {
    const message = error instanceof Error ? error.message : ''

    return res.status(message === 'Email already registered' ? 409 : 500).json({
      success: false,
      message: message || 'Registration failed',
    })
  }
}

export const login = async (req: Request, res: Response) => {
  try {
    const validation = loginSchema.safeParse(req.body)

    if (!validation.success) {
      return res.status(400).json({
        success: false,
        errors: validation.error.issues,
      })
    }

    const { email, password } = validation.data
    const result = await loginUser(email, password)

    return res.status(200).json({
      success: true,
      message: 'Login successful',
      data: result,
    })
  } catch (error) {
    const message = error instanceof Error ? error.message : ''

    return res.status(message === 'Invalid email or password' ? 401 : 500).json({
      success: false,
      message: message || 'Login failed',
    })
  }
}
export const getMe = async (req: Request, res: Response) => {
  const user = await prisma.user.findUnique({
    where: { id: res.locals.userId },
    select: {
      id: true,
      name: true,
      email: true,
      createdAt: true,
      globalRole: true,
    },
  })

  if (!user) {
    return res.status(404).json({
      success: false,
      message: 'User not found',
    })
  }

  return res.json({
    success: true,
    data: user,
  })
}
export const refresh = async (req: Request, res: Response) => {
  try {
    const validation = refreshSchema.safeParse(req.body)

    if (!validation.success) {
      return res.status(400).json({
        success: false,
        errors: validation.error.issues,
      })
    }

    const result = await refreshSession(validation.data.refreshToken)

    return res.json({
      success: true,
      message: 'Token refreshed successfully',
      data: result,
    })
  } catch {
    return res.status(401).json({
      success: false,
      message: 'Invalid or expired refresh token',
    })
  }
}

export const logout = async (req: Request, res: Response) => {
  try {
    const validation = logoutSchema.safeParse(req.body)

    if (!validation.success) {
      return res.status(400).json({
        success: false,
        errors: validation.error.issues,
      })
    }

    await logoutUser(validation.data.refreshToken)

    return res.json({
      success: true,
      message: 'Logged out successfully',
    })
  } catch {
    return res.status(500).json({
      success: false,
      message: 'Logout failed',
    })
  }
}

export const forgotPasswordRequest = async (req: Request, res: Response) => {
  try {
    const validation = forgotPasswordSchema.safeParse(req.body)

    if (!validation.success) {
      return res.status(400).json({
        success: false,
        errors: validation.error.issues,
      })
    }

    await forgotPassword(validation.data.email)

    return res.json({
      success: true,
      message: 'If the account exists, a reset email will be sent.',
    })
  } catch {
    return res.status(500).json({
      success: false,
      message: 'Unable to process password reset request',
    })
  }
}

export const resetPasswordRequest = async (req: Request, res: Response) => {
  try {
    const validation = resetPasswordSchema.safeParse(req.body)

    if (!validation.success) {
      return res.status(400).json({
        success: false,
        errors: validation.error.issues,
      })
    }

    await resetPassword(
      validation.data.token,
      validation.data.password
    )

    return res.json({
      success: true,
      message: 'Password reset successfully',
    })
  } catch {
    return res.status(400).json({
      success: false,
      message: 'Invalid or expired reset token',
    })
  }
}