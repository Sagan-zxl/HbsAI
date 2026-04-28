// server/src/services/chat/profileDb.js
// 用户画像持久化层：profiles 表操作
// Phase 3 替换 memory.js 中的 profileStore Map
import { supabaseAdmin } from '../supabase.js'
import { logger } from '../../utils/logger.js'

/**
 * 获取用户画像
 * @param {string} userId
 * @returns {Promise<object>}
 */
export async function getProfile(userId) {
  const { data, error } = await supabaseAdmin
    .from('profiles')
    .select('*')
    .eq('user_id', userId)
    .single()

  if (error || !data) return {}

  return {
    name:         data.name,
    dept:         data.dept,
    techLevel:    data.tech_level,
    primaryStack: data.primary_stack,
    currentGoal:  data.current_goal,
    prefersShort: data.prefers_short,
    prefersCode:  data.prefers_code,
    rawContext:   data.raw_context,
  }
}

/**
 * 更新用户画像（upsert 语义）
 * @param {string} userId
 * @param {object} profile
 */
export async function upsertProfile(userId, profile) {
  const { error } = await supabaseAdmin
    .from('profiles')
    .upsert(
      {
        user_id:       userId,
        name:          profile.name || null,
        dept:          profile.dept || null,
        tech_level:    profile.techLevel || null,
        primary_stack: profile.primaryStack || null,
        current_goal:  profile.currentGoal || null,
        prefers_short: profile.prefersShort !== undefined ? profile.prefersShort : null,
        prefers_code:  profile.prefersCode !== undefined ? profile.prefersCode : null,
        raw_context:   profile.rawContext || null,
        updated_at:    new Date().toISOString(),
      },
      { onConflict: 'user_id' }
    )

  if (error) {
    logger.error('db: upsertProfile error', { error: error.message })
  }
}
