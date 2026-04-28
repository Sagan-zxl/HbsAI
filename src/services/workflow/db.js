// server/src/services/workflow/db.js
// Workflow 执行历史持久化层：workflow_runs 表操作
// Phase 3 替换 workflow.js 中的 activeWorkflows Map
import { supabaseAdmin } from '../supabase.js'
import { logger } from '../../utils/logger.js'

/**
 * 列出用户的 Workflow 执行历史
 * @param {string} userId
 * @param {{ limit?: number, status?: string }} options
 * @returns {Promise<Array>}
 */
export async function listWorkflowRuns(userId, { limit = 20, status } = {}) {
  let query = supabaseAdmin
    .from('workflow_runs')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })

  if (limit)  query = query.limit(limit)
  if (status) query = query.eq('status', status)

  const { data, error } = await query

  if (error) {
    logger.error('db: listWorkflowRuns error', { error: error.message })
    return []
  }

  return data.map(r => ({
    id:         r.id,
    userId:     r.user_id,
    workflowId: r.workflow_id,
    inputData:  r.input_data,
    result:     r.result,
    stateData:  r.state_data,
    status:     r.status,
    threadId:   r.thread_id,
    durationMs: r.duration_ms,
    createdAt:  r.created_at,
    updatedAt:  r.updated_at,
  }))
}

/**
 * 获取单次 Workflow 执行
 * @param {string} runId
 * @returns {Promise<object|null>}
 */
export async function getWorkflowRun(runId) {
  const { data, error } = await supabaseAdmin
    .from('workflow_runs')
    .select('*')
    .eq('id', runId)
    .single()

  if (error || !data) return null

  return {
    id:         data.id,
    userId:     data.user_id,
    workflowId: data.workflow_id,
    inputData:  data.input_data,
    result:     data.result,
    stateData:  data.state_data,
    status:     data.status,
    threadId:   data.thread_id,
    durationMs: data.duration_ms,
    createdAt:  data.created_at,
    updatedAt:  data.updated_at,
  }
}

/**
 * 通过 threadId 查询 Workflow（用于 resume）
 * @param {string} threadId
 * @returns {Promise<object|null>}
 */
export async function getWorkflowRunByThreadId(threadId) {
  const { data, error } = await supabaseAdmin
    .from('workflow_runs')
    .select('*')
    .eq('thread_id', threadId)
    .single()

  if (error || !data) return null

  return {
    id:         data.id,
    userId:     data.user_id,
    workflowId: data.workflow_id,
    inputData:  data.input_data,
    result:     data.result,
    stateData:  data.state_data,
    status:     data.status,
    threadId:   data.thread_id,
    durationMs: data.duration_ms,
    createdAt:  data.created_at,
    updatedAt:  data.updated_at,
  }
}

/**
 * 创建 Workflow 执行记录
 * @param {string} userId
 * @param {string} workflowId
 * @param {string} threadId
 * @param {object} inputData
 * @returns {Promise<string>}  run UUID
 */
export async function createWorkflowRun(userId, workflowId, threadId, inputData = {}) {
  const { data, error } = await supabaseAdmin
    .from('workflow_runs')
    .insert({
      user_id:     userId,
      workflow_id: workflowId,
      thread_id:   threadId,
      input_data:  inputData,
      status:      'running',
    })
    .select('id')
    .single()

  if (error) {
    logger.error('db: createWorkflowRun error', { error: error.message })
    return null
  }
  return data.id
}

/**
 * 更新 Workflow 执行状态
 * @param {string} threadId
 * @param {{ status?: string, result?: string, stateData?: object, durationMs?: number }} updates
 */
export async function updateWorkflowRun(threadId, updates = {}) {
  const { error } = await supabaseAdmin
    .from('workflow_runs')
    .update({
      status:     updates.status || undefined,
      result:     updates.result || undefined,
      state_data: updates.stateData || undefined,
      duration_ms: updates.durationMs || undefined,
      updated_at: new Date().toISOString(),
    })
    .eq('thread_id', threadId)

  if (error) {
    logger.error('db: updateWorkflowRun error', { error: error.message })
  }
}

/**
 * 查询处于 paused 状态的 workflow_runs（用于页面刷新后恢复）
 * @param {string} userId
 * @returns {Promise<Array>}
 */
export async function listPausedWorkflows(userId) {
  return listWorkflowRuns(userId, { status: 'paused' })
}
