// 认证中间件：验证 JWT token，设置 req.user
import { verifyToken } from '../services/auth.js'

export function authMiddleware(req, res, next) {
  const authHeader = req.headers.authorization
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: { code: 'UNAUTHORIZED', message: '请先登录' } })
  }

  const token = authHeader.slice(7)
  const payload = verifyToken(token)
  if (!payload) {
    return res.status(401).json({ error: { code: 'TOKEN_INVALID', message: '登录已过期，请重新登录' } })
  }

  req.user = { userId: payload.userId }
  next()
}
