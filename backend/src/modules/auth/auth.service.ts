import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import { prisma } from '../../config/database'
import { randomBytes, createHash } from 'crypto'
import { transporter } from '../../config/email'

const JWT_SECRET = process.env.JWT_ACCESS_SECRET!

const createSession = async (userId: string) => {
  const accessToken = jwt.sign(
    { sub: userId },
    JWT_SECRET,
    { expiresIn: '15m' }
  )

  const refreshToken = randomBytes(64).toString('hex')

  const tokenHash = createHash('sha256')
    .update(refreshToken)
    .digest('hex')

  await prisma.refreshToken.create({
    data: {
      userId,
      tokenHash,
      expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
    },
  })

  return { accessToken, refreshToken }
}
export const registerUser = async (
  name: string,
  email: string,
  password: string
) => {
  const normalizedEmail = email.toLowerCase().trim()

  const existingUser = await prisma.user.findUnique({
    where: { email: normalizedEmail },
  })

  if (existingUser) {
    throw new Error('Email already registered')
  }

  const passwordHash = await bcrypt.hash(password, 12)

  const user = await prisma.user.create({
    data: {
      name,
      email: normalizedEmail,
      passwordHash,
      globalRole: 'MANAGER',
    },
    select: {
      id: true,
      name: true,
      email: true,
      globalRole: true,
      createdAt: true,
    },
  })

  await prisma.team.create({
    data: {
      name: `${name}'s Team`,
      ownerId: user.id,
      members: {
        create: {
          userId: user.id,
          role: 'OWNER',
        },
      },
    },
  })

  const session = await createSession(user.id)

  return { user, ...session }
}


export const loginUser = async (
  email: string,
  password: string
) => {
  const user = await prisma.user.findUnique({
    where: { email: email.toLowerCase().trim() },
  })

  if (!user) {
    throw new Error('Invalid email or password')
  }

  const passwordMatch = await bcrypt.compare(
    password,
    user.passwordHash
  )

  if (!passwordMatch) {
    throw new Error('Invalid email or password')
  }

  const session = await createSession(user.id)

  return {
  user: {
    id: user.id,
    name: user.name,
    email: user.email,
    globalRole: user.globalRole,
  },
  ...session,
}
}

export const refreshSession = async (refreshToken: string) => {
  const tokenHash = createHash('sha256')
    .update(refreshToken)
    .digest('hex')

  const storedToken = await prisma.refreshToken.findUnique({
    where: { tokenHash },
  })

  if (
    !storedToken ||
    storedToken.revokedAt ||
    storedToken.expiresAt < new Date()
  ) {
    throw new Error('Invalid or expired refresh token')
  }

  const newRefreshToken = randomBytes(64).toString('hex')

  const newTokenHash = createHash('sha256')
    .update(newRefreshToken)
    .digest('hex')

  const accessToken = jwt.sign(
    { sub: storedToken.userId },
    JWT_SECRET,
    { expiresIn: '15m' }
  )

  await prisma.$transaction(async tx => {
    const revoked = await tx.refreshToken.updateMany({
      where: { id: storedToken.id, revokedAt: null, expiresAt: { gt: new Date() } },
      data: { revokedAt: new Date() },
    })
    if (revoked.count !== 1) throw new Error('Refresh token has already been used')

    await tx.refreshToken.create({
      data: {
        userId: storedToken.userId,
        tokenHash: newTokenHash,
        expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
      },
    })
  })

  return {
    accessToken,
    refreshToken: newRefreshToken,
  }
}
export const logoutUser = async (refreshToken: string) => {
  const tokenHash = createHash('sha256')
    .update(refreshToken)
    .digest('hex')

  await prisma.refreshToken.updateMany({
    where: {
      tokenHash,
      revokedAt: null,
    },
    data: {
      revokedAt: new Date(),
    },
  })

  return { message: 'Logged out successfully' }
}

export const forgotPassword = async (email: string) => {
  if (!process.env.SMTP_HOST || !process.env.SMTP_USER || !process.env.SMTP_PASSWORD) {
    throw new Error('Password reset email is not configured. Set SMTP_HOST, SMTP_USER and SMTP_PASSWORD.')
  }

  const user = await prisma.user.findUnique({
    where: { email: email.toLowerCase().trim() },
  })

  if (!user) {
    return
  }

  const token = randomBytes(32).toString('hex')

  const tokenHash = createHash('sha256')
    .update(token)
    .digest('hex')

  await prisma.user.update({
    where: { id: user.id },
    data: {
      resetTokenHash: tokenHash,
      resetTokenExpiry: new Date(Date.now() + 15 * 60 * 1000),
    },
  })

  const resetUrl = `${process.env.FRONTEND_URL}/reset-password?token=${token}`

  await transporter.sendMail({
    from: process.env.SMTP_USER,
    to: user.email,
    subject: 'TeamFlow Password Reset',
    text: `Reset your password using this link: ${resetUrl}`,
  })
}
export const resetPassword = async (
  token: string,
  password: string
) => {
  const tokenHash = createHash('sha256')
    .update(token)
    .digest('hex')

  const user = await prisma.user.findFirst({
    where: {
      resetTokenHash: tokenHash,
      resetTokenExpiry: {
        gt: new Date(),
      },
    },
  })

  if (!user) {
    throw new Error('Invalid or expired reset token')
  }

  const passwordHash = await bcrypt.hash(password, 12)

  await prisma.$transaction([
    prisma.user.update({
      where: { id: user.id },
      data: {
        passwordHash,
        resetTokenHash: null,
        resetTokenExpiry: null,
      },
    }),
    prisma.refreshToken.updateMany({
      where: {
        userId: user.id,
        revokedAt: null,
      },
      data: {
        revokedAt: new Date(),
      },
    }),
  ])

  return { message: 'Password reset successfully' }
}

