// server/src/services/supabase.js
// Supabase 客户端初始化
// 所有 Supabase 数据操作集中在此文件
import { createClient } from '@supabase/supabase-js'
import { config } from '../config/index.js'

// ── 服务端全权限客户端 ───────────────────────────────────────────
export const supabaseAdmin = createClient(
  config.supabase.url,
  config.supabase.secretKey,
  {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  }
)

// ── 便捷辅助函数 ─────────────────────────────────────────────────

/**
 * 返回指定表是否存在
 */
export async function tableExists(tableName) {
  const { error } = await supabaseAdmin
    .from(tableName)
    .select('id')
    .limit(1)
    .maybeSingle()
  return !error
}

/**
 * 测试连接
 */
export async function testConnection() {
  try {
    const { data, error } = await supabaseAdmin.from('conversations').select('id').limit(1)
    if (error) throw error
    return { ok: true }
  } catch (err) {
    return { ok: false, error: err.message }
  }
}
