// 认证服务：用户注册、登录验证、token 管理
import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import { supabaseAdmin } from './supabase.js'
import { config } from '../config/index.js'

const SALT_ROUNDS = 10

// ── Token 操作 ─────────────────────────────────────────────────

export function signToken(userId) {
  return jwt.sign({ userId }, config.auth.jwtSecret, { expiresIn: config.auth.jwtExpiresIn })
}

export function verifyToken(token) {
  try {
    return jwt.verify(token, config.auth.jwtSecret)
  } catch {
    return null
  }
}

// ── 用户操作 ─────────────────────────────────────────────────

/**
 * 根据邮箱查找用户
 */
export async function findUserByEmail(email) {
  const { data, error } = await supabaseAdmin
    .from('users')
    .select('*')
    .eq('email', email.toLowerCase().trim())
    .maybeSingle()
  if (error) throw error
  return data
}

/**
 * 根据 userId 查找用户
 */
export async function findUserById(userId) {
  const { data, error } = await supabaseAdmin
    .from('users')
    .select('id, email, name, role, created_at')
    .eq('id', userId)
    .maybeSingle()
  if (error) throw error
  return data
}

/**
 * 注册新用户
 */
export async function registerUser({ email, password, name }) {
  const normalizedEmail = email.toLowerCase().trim()

  const existing = await findUserByEmail(normalizedEmail)
  if (existing) {
    throw Object.assign(new Error('该邮箱已被注册'), { code: 'EMAIL_EXISTS' })
  }

  const passwordHash = await bcrypt.hash(password, SALT_ROUNDS)
  const { data, error } = await supabaseAdmin
    .from('users')
    .insert({ email: normalizedEmail, password_hash: passwordHash, name: name || email.split('@')[0] })
    .select('id, email, name, role, created_at')
    .single()
  if (error) throw error
  return data
}

/**
 * 验证用户登录
 */
export async function validateCredentials(email, password) {
  const user = await findUserByEmail(email)
  if (!user) {
    throw Object.assign(new Error('邮箱或密码错误'), { code: 'INVALID_CREDENTIALS' })
  }

  const valid = await bcrypt.compare(password, user.password_hash)
  if (!valid) {
    throw Object.assign(new Error('邮箱或密码错误'), { code: 'INVALID_CREDENTIALS' })
  }

  const { password_hash, ...safeUser } = user
  return safeUser
}

/**
 * 更新用户信息
 */
export async function updateUser(userId, updates) {
  const { data, error } = await supabaseAdmin
    .from('users')
    .update(updates)
    .eq('id', userId)
    .select('id, email, name, role, created_at')
    .single()
  if (error) throw error
  return data
}
