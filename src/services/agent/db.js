// server/src/services/agent/db.js
// Agent 执行历史持久化层：agent_runs 表操作
// Phase 3
import { supabaseAdmin } from '../supabase.js'
import { logger } from '../../utils/logger.js'

/**
 * 列出用户的 Agent 执行历史
 * @param {string} userId
 * @param {{ limit?: number }} options
 * @returns {Promise<Array>}
 */
export async function listAgentRuns(userId, { limit = 20 } = {}) {
  const { data, error } = await supabaseAdmin
    .from('agent_runs')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(limit)

  if (error) {
    logger.error('db: listAgentRuns error', { error: error.message })
    return []
  }

  return data.map(r => ({
    id:         r.id,
    userId:     r.user_id,
    task:       r.task,
    steps:      r.steps || [],
    result:     r.result,
    status:     r.status,
    tokensUsed: r.tokens_used,
    durationMs: r.duration_ms,
    createdAt:  r.created_at,
    updatedAt:  r.updated_at,
  }))
}

/**
 * 获取单次 Agent 执行
 * @param {string} runId
 * @returns {Promise<object|null>}
 */
export async function getAgentRun(runId) {
  const { data, error } = await supabaseAdmin
    .from('agent_runs')
    .select('*')
    .eq('id', runId)
    .single()

  if (error || !data) return null

  return {
    id:         data.id,
    userId:     data.user_id,
    task:       data.task,
    steps:      data.steps || [],
    result:     data.result,
    status:     data.status,
    tokensUsed: data.tokens_used,
    durationMs: data.duration_ms,
    createdAt:  data.created_at,
    updatedAt:  data.updated_at,
  }
}

/**
 * 创建一条 Agent 执行记录（开始时调用）
 * @param {string} userId
 * @param {string} task
 * @returns {Promise<string>}  run UUID
 */
export async function createAgentRun(userId, task) {
  const { data, error } = await supabaseAdmin
    .from('agent_runs')
    .insert({ user_id: userId, task, steps: [], status: 'running' })
    .select('id')
    .single()

  if (error) {
    logger.error('db: createAgentRun error', { error: error.message })
    return null
  }
  return data.id
}

/**
 * 追加执行步骤（每次 tool_result 时调用）
 * @param {string} runId
 * @param {object} step  { toolName, label, args, result, durationMs }
 */
export async function appendAgentStep(runId, step) {
  const { data, error } = await supabaseAdmin
    .from('agent_runs')
    .select('steps')
    .eq('id', runId)
    .single()

  if (error || !data) return

  const steps = [...(data.steps || []), step]

  await supabaseAdmin
    .from('agent_runs')
    .update({ steps, updated_at: new Date().toISOString() })
    .eq('id', runId)
}

/**
 * 更新 Agent 执行结果
 * @param {string} runId
 * @param {{ status?: string, result?: string, tokensUsed?: number, durationMs?: number }} updates
 */
export async function updateAgentRun(runId, updates = {}) {
  const { error } = await supabaseAdmin
    .from('agent_runs')
    .update({
      status:     updates.status || undefined,
      result:     updates.result || undefined,
      tokens_used: updates.tokensUsed || undefined,
      duration_ms: updates.durationMs || undefined,
      updated_at: new Date().toISOString(),
    })
    .eq('id', runId)

  if (error) {
    logger.error('db: updateAgentRun error', { error: error.message })
  }
}
