// server/src/routes/agent.js
// Agent 路由：流式执行任务，实时推送每一步状态
// Phase 3: Agent 执行历史持久化到 Supabase
import express from 'express'
import { runAgent, getToolList } from '../services/agent/agent.js'
import {
  createAgentRun,
  appendAgentStep,
  updateAgentRun,
  listAgentRuns,
  getAgentRun,
} from '../services/agent/db.js'
import { rateLimiter, securityCheck } from '../middleware/index.js'
import { authMiddleware } from '../middleware/auth.js'
import { sendSseError } from '../utils/errors.js'
import { logger } from '../utils/logger.js'

export const agentRouter = express.Router()

// ── POST /api/agent/run ────────────────────────────────────────
agentRouter.post('/run',
  authMiddleware,
  rateLimiter,
  securityCheck,
  async (req, res) => {
    const { task } = req.body
    const userId = req.user.userId

    if (!task?.trim()) {
      return res.status(400).json({ error: { message: '任务不能为空' } })
    }

    if (task.length > 2000) {
      return res.status(400).json({ error: { message: '任务描述过长，请简洁描述' } })
    }

    res.setHeader('Content-Type', 'text/event-stream')
    res.setHeader('Cache-Control', 'no-cache')
    res.setHeader('Connection', 'keep-alive')
    res.setHeader('X-Accel-Buffering', 'no')

    const send = (event, data) => {
      if (!res.writableEnded) {
        res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`)
      }
    }

    let runId = null
    const startTime = Date.now()

    try {
      // 创建执行记录
      runId = await createAgentRun(userId, task)
      send('start', { task, timestamp: new Date().toISOString(), runId })

      await runAgent(task, (type, data) => {
        send(type, data)

        // 持久化每一步骤
        if (type === 'tool_result' && runId) {
          appendAgentStep(runId, {
            toolName:   data.toolName,
            label:      data.label,
            args:       data.args,
            result:     data.result,
            durationMs: data.durationMs,
          }).catch(e => logger.warn('agent: append step error', { error: e.message }))
        }
      })
    } catch (err) {
      logger.error('agent route error', { error: err.message, traceId: req.traceId })
      sendSseError(res, err)
      if (runId) {
        await updateAgentRun(runId, {
          status: 'error',
          result: err.message,
          durationMs: Date.now() - startTime,
        }).catch(() => {})
      }
    } finally {
      if (!res.writableEnded) res.end()
    }
  }
)

// ── GET /api/agent/history ──────────────────────────────────────
agentRouter.get('/history', authMiddleware, async (req, res) => {
  const userId = req.user.userId
  const { limit = 20 } = req.query
  try {
    const runs = await listAgentRuns(userId, { limit: Number(limit) })
    res.json({ runs })
  } catch (err) {
    logger.error('agent: list history error', { error: err.message })
    res.json({ runs: [] })
  }
})

// ── GET /api/agent/history/:runId ───────────────────────────────
agentRouter.get('/history/:runId', authMiddleware, async (req, res) => {
  try {
    const run = await getAgentRun(req.params.runId)
    if (!run) return res.status(404).json({ error: { message: '执行记录不存在' } })
    res.json({ run })
  } catch (err) {
    logger.error('agent: get run error', { error: err.message })
    res.status(500).json({ error: { message: '获取失败' } })
  }
})

// ── GET /api/agent/tools ───────────────────────────────────────
agentRouter.get('/tools', (req, res) => {
  res.json({ tools: getToolList() })
})

// ── GET /api/agent/examples ────────────────────────────────────
agentRouter.get('/examples', (req, res) => {
  res.json({
    examples: [
      {
        title: '技术调研',
        task: '对比 Vue3 和 React 2024年的最新状态，分别查询它们的最新版本和主要特性，生成一份技术选型报告',
        icon: '🔍',
      },
      {
        title: '费用计算',
        task: '我出差3天，酒店每晚580元，机票往返1200元，餐费每天150元，帮我计算总报销金额，并查询一下公司差旅报销标准',
        icon: '💰',
      },
      {
        title: '工期计算',
        task: '项目计划从2024年3月1日开始，需要45个工作日完成，帮我计算预计完成日期，并生成一份项目时间轴摘要',
        icon: '📅',
      },
      {
        title: '知识查询',
        task: '从知识库查询公司的年假政策，计算一下我今年还剩多少年假（假设今年已用6天，总共15天），并发送结果通知给HR',
        icon: '📚',
      },
    ],
  })
})
