// server/src/routes/chat.js
// 对话路由：流式对话 + 缓存 + 会话管理 + 画像
// Phase 1: 聊天记录 + 缓存持久化到 Supabase
import express from 'express'
import { HumanMessage, AIMessage, SystemMessage } from '@langchain/core/messages'
import { chatModel } from '../services/model.js'
import { cacheDb } from '../services/chat/cacheDb.js'
import { profileToContext, trimHistory } from '../services/chat/memory.js'
import { getProfile, upsertProfile } from '../services/chat/profileDb.js'
import {
  listConversations,
  getOrCreateConversation,
  getMessages,
  saveMessage,
  updateConversation,
  deleteConversation,
} from '../services/chat/db.js'
import { validateChat, rateLimiter, securityCheck } from '../middleware/index.js'
import { authMiddleware } from '../middleware/auth.js'
import { sendSseError } from '../utils/errors.js'
import { logger } from '../utils/logger.js'

export const chatRouter = express.Router()

const ROLES = {
  default: '你是 汇柏烁 AI，一个智能办公助手，回答简洁专业。',
  tech:    '你是资深技术顾问，精通 Vue3、React、Node.js 等前端技术栈。回答要有代码示例，说明清楚原理。',
  hr:      '你是 HR 助理，熟悉劳动法规、公司政策、绩效管理、招聘流程。回答要有温度，兼顾政策合规和员工关怀。',
  legal:   '你是法务助理，熟悉合同法、知识产权、劳动合同。回答要严谨，必要时建议咨询专业律师。',
}

// ── POST /api/chat/stream ──────────────────────────────────────
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

chatRouter.post('/stream',
  authMiddleware,
  rateLimiter,
  validateChat,
  securityCheck,
  async (req, res) => {
    const {
      message,
      sessionId = null,   // 前端 sessionId，即 conversation UUID
      role = 'default',
    } = req.body

    // 优先使用认证中间件设置的 userId，回退到 body 中的 userId（兼容旧调用）
    const userId = req.user?.userId || req.body.userId || 'anonymous'

    // 防御：非 UUID 格式的 sessionId 不传入数据库
    const safeSessionId = (sessionId && UUID_RE.test(sessionId)) ? sessionId : null

    res.setHeader('Content-Type', 'text/event-stream')
    res.setHeader('Cache-Control', 'no-cache')
    res.setHeader('Connection', 'keep-alive')
    res.setHeader('X-Accel-Buffering', 'no')

    const send = (event, data) => {
      if (!res.writableEnded) {
        res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`)
      }
    }

    try {
      const baseSystem = ROLES[role] || ROLES.default
      const profile = await getProfile(userId)
      const profileCtx = profileToContext(profile)
      const systemPrompt = baseSystem + profileCtx

      // 1. 精确缓存检查（异步）
      const cached = await cacheDb.get(systemPrompt, message)
      if (cached) {
        logger.info('cache hit', { userId, msg: message.slice(0, 30) })
        send('cache_hit', {})
        const words = cached.content.split('')
        for (let i = 0; i < words.length; i += 3) {
          send('token', { token: words.slice(i, i + 3).join('') })
          await new Promise(r => setTimeout(r, 6))
        }
        send('done', { fromCache: true })
        return res.end()
      }

      // 2. 获取或创建 conversation（持久化）
      const conversation = await getOrCreateConversation(userId, role, safeSessionId)
      const conversationId = conversation.id

      // 3. 获取消息历史（持久化）
      const history = await getMessages(conversationId)
      const trimmed = trimHistory(history, 2000)

      // 转换为 LangChain 格式
      const langChainMessages = [
        new SystemMessage(systemPrompt),
        ...trimmed.map(m => m.role === 'user'
          ? new HumanMessage(m.content)
          : new AIMessage(m.content)
        ),
        new HumanMessage(message),
      ]

      send('start', { sessionId: conversationId })

      let fullReply = ''
      let inputTokens = 0, outputTokens = 0

      const stream = await chatModel.stream(langChainMessages)

      for await (const chunk of stream) {
        if (chunk.content) {
          fullReply += chunk.content
          send('token', { token: chunk.content })
        }
        if (chunk.usage_metadata) {
          inputTokens  = chunk.usage_metadata.input_tokens  || 0
          outputTokens = chunk.usage_metadata.output_tokens || 0
        }
      }

      // 4. 持久化消息到数据库（异步，不阻塞响应）
        ;(async () => {
          try {
            await saveMessage(conversationId, {
            role: 'user',
            content: message,
            tokens: inputTokens,
            model: 'deepseek-chat',
          })
          await saveMessage(conversationId, {
            role: 'assistant',
            content: fullReply,
            tokens: outputTokens,
            model: 'deepseek-chat',
          })
        } catch (e) {
          logger.error('chat: save message error', { error: e.message })
        }
      })()

      // 5. 写入缓存
      await cacheDb.set(systemPrompt, message, {
        content: fullReply,
        tokens: inputTokens + outputTokens,
      })

      // 6. 异步更新用户画像
      extractAndUpdateProfile(userId, message, fullReply).catch(() => {})

      send('done', { fromCache: false, inputTokens, outputTokens, sessionId: conversationId })
      logger.info('chat done', {
        userId,
        conversationId,
        inputTokens,
        outputTokens,
        replyLen: fullReply.length,
      })
    } catch (err) {
      logger.error('chat error', { error: err.message, traceId: req.traceId })
      sendSseError(res, err)
    } finally {
      if (!res.writableEnded) res.end()
    }
  }
)

// ── GET /api/chat/sessions ─────────────────────────────────────
chatRouter.get('/sessions', authMiddleware, async (req, res) => {
  const userId = req.user.userId
  try {
    const sessions = await listConversations(userId)
    res.json({ sessions })
  } catch (err) {
    logger.error('chat: list sessions error', { error: err.message })
    res.json({ sessions: [] })
  }
})

// ── DELETE /api/chat/sessions/:id ─────────────────────────────
chatRouter.delete('/sessions/:id', authMiddleware, async (req, res) => {
  if (!UUID_RE.test(req.params.id)) return res.status(400).json({ error: { message: '无效的会话 ID' } })
  try {
    await deleteConversation(req.params.id)
    res.json({ success: true })
  } catch (err) {
    logger.error('chat: delete session error', { error: err.message })
    res.status(500).json({ error: { message: '删除失败' } })
  }
})

// ── GET /api/chat/profile ──────────────────────────────────────
chatRouter.get('/profile', authMiddleware, async (req, res) => {
  try {
    const profile = await getProfile(req.user.userId)
    res.json(profile)
  } catch (err) {
    logger.error('chat: get profile error', { error: err.message })
    res.json({})
  }
})

// ── PATCH /api/chat/sessions/:id ─────────────────────────────
chatRouter.patch('/sessions/:id', authMiddleware, async (req, res) => {
  const { title } = req.body
  const userId = req.user.userId
  if (!title) return res.status(400).json({ error: { message: 'title 不能为空' } })
  if (!UUID_RE.test(req.params.id)) return res.status(400).json({ error: { message: '无效的会话 ID' } })
  try {
    await getOrCreateConversation(userId, 'default', req.params.id)
    await updateConversation(req.params.id, { title })
    res.json({ success: true })
  } catch (err) {
    res.status(500).json({ error: { message: '更新失败' } })
  }
})

// ── GET /api/chat/sessions/:id/messages ───────────────────────
chatRouter.get('/sessions/:id/messages', authMiddleware, async (req, res) => {
  const { limit = 50, before } = req.query
  if (!UUID_RE.test(req.params.id)) return res.json({ messages: [] })
  try {
    const messages = await getMessages(req.params.id, { limit: Number(limit), before })
    res.json({ messages })
  } catch (err) {
    logger.error('chat: get messages error', { error: err.message })
    res.json({ messages: [] })
  }
})

// ── GET /api/chat/roles ────────────────────────────────────────
chatRouter.get('/roles', (req, res) => {
  res.json({
    roles: [
      { id: 'default', label: '通用助手',  icon: '🤖', desc: '日常问答、通用任务' },
      { id: 'tech',    label: '技术顾问',  icon: '💻', desc: '代码、架构、技术方案' },
      { id: 'hr',      label: 'HR 助理',   icon: '📋', desc: '人事政策、绩效、招聘' },
      { id: 'legal',   label: '法务助理', icon: '⚖️',  desc: '合同、合规、法律问题' },
    ],
  })
})

// ── 用户画像异步更新（改为异步写入数据库）─────────────────────────
async function extractAndUpdateProfile(userId, userMsg, aiReply) {
  try {
    const current = await getProfile(userId)

    const extractModel = chatModel.withStructuredOutput({
      type: 'object',
      properties: {
        hasInfo: { type: 'boolean' },
        name:    { type: 'string' },
        dept:    { type: 'string' },
        techLevel: { type: 'string', enum: ['初级', '中级', '高级', '架构师'] },
        primaryStack: { type: 'array', items: { type: 'string' } },
        currentGoal:  { type: 'string' },
        prefersShort: { type: 'boolean' },
        prefersCode:  { type: 'boolean' },
      },
      required: ['hasInfo'],
    })

    const result = await extractModel.invoke([
      {
        role: 'system',
        content: `从对话中提取用户信息，只填写有明确依据的字段。\n当前已知画像：${JSON.stringify(current)}\n如果没有新信息，hasInfo 返回 false。`,
      },
      {
        role: 'user',
        content: `用户说：${userMsg}\nAI回复：${aiReply.slice(0, 200)}`,
      },
    ])

    if (!result.hasInfo) return

    const updated = { ...current }
    if (result.name)        updated.name = result.name
    if (result.dept)        updated.dept = result.dept
    if (result.techLevel)   updated.techLevel = result.techLevel
    if (result.currentGoal) updated.currentGoal = result.currentGoal
    if (result.prefersShort !== undefined) updated.prefersShort = result.prefersShort
    if (result.prefersCode  !== undefined) updated.prefersCode  = result.prefersCode
    if (result.primaryStack?.length) {
      updated.primaryStack = [...new Set([...(current.primaryStack || []), ...result.primaryStack])]
    }

    await upsertProfile(userId, updated)
  } catch (e) {
    logger.warn('chat: extract profile error', { error: e.message })
  }
}
