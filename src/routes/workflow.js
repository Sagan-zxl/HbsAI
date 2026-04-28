// server/src/routes/workflow.js
// 工作流路由：启动/查询/推进/获取结果
// Phase 3: Workflow 实例持久化到 Supabase（替换 activeWorkflows Map）
import express from 'express'
import { WORKFLOW_BUILDERS, WORKFLOW_META } from '../services/workflow/workflows.js'
import {
  createWorkflowRun,
  updateWorkflowRun,
  getWorkflowRunByThreadId,
  listWorkflowRuns,
  listPausedWorkflows,
} from '../services/workflow/db.js'
import { rateLimiter } from '../middleware/index.js'
import { authMiddleware } from '../middleware/auth.js'
import { sendSseError } from '../utils/errors.js'
import { logger } from '../utils/logger.js'

export const workflowRouter = express.Router()

// ── GET /api/workflow/templates ────────────────────────────────
workflowRouter.get('/templates', (req, res) => {
  res.json({ templates: Object.values(WORKFLOW_META) })
})

// ── GET /api/workflow/history ──────────────────────────────────
workflowRouter.get('/history', authMiddleware, async (req, res) => {
  const userId = req.user.userId
  const { limit = 20 } = req.query
  try {
    const runs = await listWorkflowRuns(userId, { limit: Number(limit) })
    res.json({ runs })
  } catch (err) {
    logger.error('workflow: list history error', { error: err.message })
    res.json({ runs: [] })
  }
})

// ── GET /api/workflow/paused ───────────────────────────────────
workflowRouter.get('/paused', authMiddleware, async (req, res) => {
  const userId = req.user.userId
  try {
    const runs = await listPausedWorkflows(userId)
    res.json({ runs })
  } catch (err) {
    logger.error('workflow: list paused error', { error: err.message })
    res.json({ runs: [] })
  }
})

// ── GET /api/workflow/status/:threadId ────────────────────────
workflowRouter.get('/status/:threadId', authMiddleware, async (req, res) => {
  try {
    const run = await getWorkflowRunByThreadId(req.params.threadId)
    if (!run) return res.status(404).json({ error: { message: '工作流不存在' } })
    res.json({ run })
  } catch (err) {
    logger.error('workflow: get status error', { error: err.message })
    res.status(500).json({ error: { message: '获取失败' } })
  }
})

// ── POST /api/workflow/start/stream ────────────────────────────
workflowRouter.post('/start/stream', authMiddleware, rateLimiter, async (req, res) => {
  const { workflowId, input } = req.body
  const userId = req.user.userId

  if (!workflowId || !WORKFLOW_BUILDERS[workflowId]) {
    return res.status(400).json({ error: { message: `未知工作流：${workflowId}` } })
  }

  const threadId = `wf_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`
  const config   = { configurable: { thread_id: threadId } }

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
    const builder = WORKFLOW_BUILDERS[workflowId]
    const graph   = builder()
    const meta    = WORKFLOW_META[workflowId]

    // 持久化创建工作流记录
    await createWorkflowRun(userId, workflowId, threadId, input)

    send('start', { threadId, workflowId })
    logger.info('workflow: started', { workflowId, threadId })

    let lastNodeName = null
    for await (const event of graph.streamEvents(input, { ...config, version: 'v2' })) {
      const { event: eventType, name } = event

      if (eventType === 'on_chain_start' && name !== '__start__' && name !== 'LangGraph') {
        const nodeInMeta = meta.nodes.find(n => n.id === name)
        if (nodeInMeta && name !== lastNodeName) {
          lastNodeName = name
          send('node_start', { nodeId: name, label: nodeInMeta.label })
        }
      }

      if (eventType === 'on_chain_end' && name !== '__end__' && name !== 'LangGraph') {
        const nodeInMeta = meta.nodes.find(n => n.id === name)
        if (nodeInMeta) {
          const output = event.data?.output
          let preview = ''
          if (output && typeof output === 'object') {
            const firstVal = Object.values(output)[0]
            if (typeof firstVal === 'string' && firstVal) {
              preview = firstVal.slice(0, 80) + (firstVal.length > 80 ? '...' : '')
            }
          }
          send('node_done', { nodeId: name, preview })
        }
      }
    }

    const state = await graph.getState(config)

    if (state.next?.length > 0) {
      // 暂停在 human_review
      await updateWorkflowRun(threadId, { status: 'paused' })
      send('paused', {
        threadId,
        nextNode:      state.next[0],
        intermediates: getIntermediates(state.values, workflowId),
      })
    } else {
      await updateWorkflowRun(threadId, { status: 'done' })
      const result = state.values[meta.resultKey] || ''
      send('completed', { threadId, result })
    }

  } catch (err) {
    logger.error('workflow: start error', { error: err.message, threadId })
    await updateWorkflowRun(threadId, { status: 'error' }).catch(() => {})
    sendSseError(res, err)
  } finally {
    if (!res.writableEnded) res.end()
  }
})

// ── POST /api/workflow/resume/stream ───────────────────────────
workflowRouter.post('/resume/stream', authMiddleware, rateLimiter, async (req, res) => {
  const { threadId, feedback } = req.body
  const userId = req.user.userId

  const run = await getWorkflowRunByThreadId(threadId)
  if (!run) {
    return res.status(404).json({ error: { message: '工作流不存在或已过期，请重新启动' } })
  }

  const wf = await getWorkflowByIdCached(run.workflow_id)
  if (!wf) {
    return res.status(404).json({ error: { message: '工作流模板不存在' } })
  }

  const { graph, meta } = wf
  const config = { configurable: { thread_id: threadId } }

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
    if (feedback?.trim()) {
      await graph.updateState(config, { humanFeedback: feedback })
    }

    logger.info('workflow: resumed', { threadId, hasFeedback: !!feedback })
    send('resumed', { threadId })

    let lastNode = null
    for await (const event of graph.streamEvents(null, { ...config, version: 'v2' })) {
      const { event: eventType, name } = event

      if (eventType === 'on_chain_start' && name !== '__end__' && name !== 'LangGraph') {
        const nodeInMeta = meta.nodes.find(n => n.id === name)
        if (nodeInMeta && name !== lastNode) {
          lastNode = name
          send('node_start', { nodeId: name, label: nodeInMeta.label })
        }
      }

      if (eventType === 'on_chat_model_stream' && event.data?.chunk?.content) {
        send('token', { token: event.data.chunk.content })
      }

      if (eventType === 'on_chain_end') {
        const nodeInMeta = meta.nodes.find(n => n.id === name)
        if (nodeInMeta) {
          send('node_done', { nodeId: name })
        }
      }
    }

    const finalState = await graph.getState(config)
    const result = finalState.values[meta.resultKey] || ''

    await updateWorkflowRun(threadId, { status: 'done', result })
    send('completed', { threadId, result })
    logger.info('workflow: completed', { threadId })

  } catch (err) {
    logger.error('workflow: resume error', { error: err.message, threadId })
    await updateWorkflowRun(threadId, { status: 'error' }).catch(() => {})
    sendSseError(res, err)
  } finally {
    if (!res.writableEnded) res.end()
  }
})

// ── 工具函数 ───────────────────────────────────────────────────

// 轻量缓存：避免重复构建 graph 实例，最大缓存 20 个条目
const MAX_CACHE_SIZE = 20
const workflowGraphCache = new Map()

async function getWorkflowByIdCached(workflowId) {
  if (workflowGraphCache.has(workflowId)) {
    return workflowGraphCache.get(workflowId)
  }

  if (!WORKFLOW_BUILDERS[workflowId]) return null

  const graph = WORKFLOW_BUILDERS[workflowId]()
  const meta  = WORKFLOW_META[workflowId]
  const result = { graph, meta }

  if (workflowGraphCache.size >= MAX_CACHE_SIZE) {
    const firstKey = workflowGraphCache.keys().next().value
    workflowGraphCache.delete(firstKey)
  }
  workflowGraphCache.set(workflowId, result)
  return result
}

function getIntermediates(values, workflowId) {
  const maps = {
    weekly_report:   { highlights: '提炼的亮点', risks: '风险/阻塞项' },
    meeting_minutes: { attendees: '参会人与议题', conclusions: '会议结论', actionItems: 'Action Items' },
    email_polish:    { purpose: '意图分析', issues: '发现的问题' },
    prd_skeleton:    { features: '功能点', constraints: '约束条件' },
  }

  const fieldMap = maps[workflowId] || {}
  return Object.entries(fieldMap)
    .filter(([key]) => values[key])
    .map(([key, label]) => ({ key, label, value: values[key] }))
}
