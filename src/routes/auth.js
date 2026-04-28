// 认证路由：登录、注册、登出、获取当前用户
import express from 'express'
import { z } from 'zod'
import {
  registerUser,
  validateCredentials,
  findUserById,
  updateUser,
  signToken,
} from '../services/auth.js'
import { authMiddleware } from '../middleware/auth.js'
import { logger } from '../utils/logger.js'

export const authRouter = express.Router()

const LoginSchema = z.object({
  email:    z.string().email('请输入有效的邮箱地址'),
  password: z.string().min(1, '密码不能为空'),
})

const RegisterSchema = z.object({
  email:    z.string().email('请输入有效的邮箱地址'),
  password: z.string().min(6, '密码至少 6 位'),
  name:     z.string().min(1, '姓名不能为空').max(50),
})

// ── POST /api/auth/login ──────────────────────────────────────
authRouter.post('/login', async (req, res) => {
  const result = LoginSchema.safeParse(req.body)
  if (!result.success) {
    return res.status(400).json({ error: { message: result.error.errors[0].message } })
  }

  const { email, password } = result.data

  try {
    const user = await validateCredentials(email, password)
    const token = signToken(user.id)

    logger.info('auth: login success', { userId: user.id, email })
    res.json({
      token,
      user: {
        id:    user.id,
        email: user.email,
        name:  user.name,
        role:  user.role || 'user',
      },
    })
  } catch (err) {
    if (err.code === 'INVALID_CREDENTIALS') {
      return res.status(401).json({ error: { message: '邮箱或密码错误' } })
    }
    logger.error('auth: login error', { error: err.message })
    res.status(500).json({ error: { message: '登录失败，请稍后重试' } })
  }
})

// ── POST /api/auth/register ───────────────────────────────────
authRouter.post('/register', async (req, res) => {
  const result = RegisterSchema.safeParse(req.body)
  if (!result.success) {
    return res.status(400).json({ error: { message: result.error.errors[0].message } })
  }

  const { email, password, name } = result.data

  try {
    const user = await registerUser({ email, password, name })
    const token = signToken(user.id)

    logger.info('auth: register success', { userId: user.id, email })
    res.json({
      token,
      user: {
        id:    user.id,
        email: user.email,
        name:  user.name,
        role:  user.role || 'user',
      },
    })
  } catch (err) {
    if (err.code === 'EMAIL_EXISTS') {
      return res.status(409).json({ error: { message: '该邮箱已被注册' } })
    }
    logger.error('auth: register error', { error: err.message })
    res.status(500).json({ error: { message: '注册失败，请稍后重试' } })
  }
})

// ── GET /api/auth/me ─────────────────────────────────────────
authRouter.get('/me', authMiddleware, async (req, res) => {
  try {
    const user = await findUserById(req.user.userId)
    if (!user) {
      return res.status(404).json({ error: { message: '用户不存在' } })
    }
    res.json({
      user: {
        id:    user.id,
        email: user.email,
        name:  user.name,
        role:  user.role || 'user',
      },
    })
  } catch (err) {
    logger.error('auth: get me error', { error: err.message })
    res.status(500).json({ error: { message: '获取用户信息失败' } })
  }
})

// ── PATCH /api/auth/profile ──────────────────────────────────
authRouter.patch('/profile', authMiddleware, async (req, res) => {
  const { name } = req.body
  if (!name?.trim()) {
    return res.status(400).json({ error: { message: '姓名不能为空' } })
  }
  try {
    const user = await updateUser(req.user.userId, { name: name.trim() })
    res.json({ user: { id: user.id, email: user.email, name: user.name, role: user.role } })
  } catch (err) {
    logger.error('auth: update profile error', { error: err.message })
    res.status(500).json({ error: { message: '更新失败' } })
  }
})
