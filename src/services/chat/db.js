// server/src/services/chat/db.js
// 聊天记录持久化层：conversations + messages 表操作
// Phase 1 替换 memory.js 中的 Map 存储
import { supabaseAdmin } from '../supabase.js'
import { logger } from '../../utils/logger.js'

// ── conversations ───────────────────────────────────────────────

/**
 * 列出用户的所有会话
 * @param {string} userId
 * @returns {Promise<Array>}
 */
export async function listConversations(userId) {
  const { data, error } = await supabaseAdmin
    .from('conversations')
    .select(`
      id,
      user_id,
      title,
      role,
      created_at,
      updated_at,
      messages:messages(count)
    `)
    .eq('user_id', userId)
    .order('updated_at', { ascending: false })

  if (error) {
    logger.error('db: listConversations error', { error: error.message })
    return []
  }

  return data.map(row => ({
    id:          row.id,
    userId:      row.user_id,
    title:       row.title,
    role:        row.role,
    createdAt:   row.created_at,
    updatedAt:   row.updated_at,
    messageCount: row.messages?.[0]?.count || 0,
  }))
}

/**
 * 获取或创建会话
 * @param {string} userId
 * @param {string} role
 * @param {string} conversationId  可选，指定 ID
 * @returns {Promise<{id, title}>}
 */
export async function getOrCreateConversation(userId, role = 'default', conversationId = null) {
  // 指定了 ID，先查是否存在
  if (conversationId) {
    const { data } = await supabaseAdmin
      .from('conversations')
      .select('id, title')
      .eq('id', conversationId)
      .single()
    if (data) return data
    // 不存在 → 用前端传来的 UUID 创建，保证 ID 一致
    const { data: newData, error } = await supabaseAdmin
      .from('conversations')
      .insert({ id: conversationId, user_id: userId, role })
      .select('id, title')
      .single()
    if (error) {
      logger.error('db: createConversation error', { error: error.message })
      throw error
    }
    return newData
  }

  const { data, error } = await supabaseAdmin
    .from('conversations')
    .insert({ user_id: userId, role })
    .select('id, title')
    .single()

  if (error) {
    logger.error('db: createConversation error', { error: error.message })
    throw error
  }
  return data
}

/**
 * 更新会话标题或更新时间
 * @param {string} conversationId
 * @param {{ title?: string }} updates
 */
export async function updateConversation(conversationId, updates = {}) {
  const { error } = await supabaseAdmin
    .from('conversations')
    .update(updates)
    .eq('id', conversationId)

  if (error) {
    logger.error('db: updateConversation error', { error: error.message })
  }
}

/**
 * 删除会话（级联删除 messages）
 * @param {string} conversationId
 */
export async function deleteConversation(conversationId) {
  const { error } = await supabaseAdmin
    .from('conversations')
    .delete()
    .eq('id', conversationId)

  if (error) {
    logger.error('db: deleteConversation error', { error: error.message })
    throw error
  }
}

// ── messages ────────────────────────────────────────────────────

/**
 * 获取会话的消息历史（按时间正序）
 * @param {string} conversationId
 * @param {{ limit?: number, before?: string }} options
 * @returns {Promise<Array>}  LangChain 格式的 HumanMessage / AIMessage
 */
export async function getMessages(conversationId, { limit = 50, before = null } = {}) {
  let query = supabaseAdmin
    .from('messages')
    .select('id, role, content, tokens, model, parent_id, from_cache, created_at, metadata')
    .eq('conversation_id', conversationId)
    .order('created_at', { ascending: true })

  if (limit)  query = query.limit(limit)
  if (before) query = query.lt('id', before)

  const { data, error } = await query

  if (error) {
    logger.error('db: getMessages error', { conversationId, error: error.message })
    return []
  }

  // 转换为 { id, role, content, tokens, model, fromCache, createdAt } 格式
  return (data || []).map(m => ({
    id:         m.id,
    role:       m.role,
    content:    m.content,
    tokens:     m.tokens,
    model:      m.model,
    fromCache:  m.from_cache,
    parentId:   m.parent_id,
    metadata:   m.metadata,
    createdAt:  m.created_at,
  }))
}

/**
 * 写入一条消息
 * @param {string} conversationId
 * @param {object} msg  { role, content, tokens, model, fromCache, parentId, metadata }
 * @returns {Promise<string>}  消息 UUID
 */
export async function saveMessage(conversationId, msg) {
  const { data, error } = await supabaseAdmin
    .from('messages')
    .insert({
      conversation_id: conversationId,
      role:           msg.role,
      content:        msg.content,
      tokens:         msg.tokens || null,
      model:          msg.model || null,
      parent_id:      msg.parentId || null,
      from_cache:     msg.fromCache || false,
      metadata:       msg.metadata || {},
    })
    .select('id')
    .single()

  if (error) {
    logger.error('db: saveMessage error', { conversationId, error: error.message })
    return null
  }

  // 同时更新 conversation 的 updated_at
  await updateConversation(conversationId, {})

  return data.id
}

/**
 * 批量写入消息（用于历史导入）
 * @param {string} conversationId
 * @param {Array} messages
 */
export async function saveMessages(conversationId, messages) {
  const rows = messages.map(m => ({
    conversation_id: conversationId,
    role:           m.role,
    content:        m.content,
    tokens:         m.tokens || null,
    model:          m.model || null,
    parent_id:      m.parentId || null,
    from_cache:     m.fromCache || false,
    metadata:       m.metadata || {},
  }))

  const { error } = await supabaseAdmin
    .from('messages')
    .insert(rows)

  if (error) {
    logger.error('db: saveMessages error', { error: error.message })
  }
}
