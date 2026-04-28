// server/src/services/chat/cacheDb.js
// 精确缓存持久化层：exact_cache 表操作
// Phase 1 替换 cache.js 中的 Map 存储
import crypto from 'crypto'
import { supabaseAdmin } from '../supabase.js'
import { config } from '../../config/index.js'
import { logger } from '../../utils/logger.js'

const TTL_MS = config.cache.ttl || 1800000  // 毫秒，默认 30 分钟

class ExactCacheDb {
  constructor() {
    this.stats = { hits: 0, misses: 0, savedTokens: 0 }
  }

  _key(systemPrompt, message) {
    return crypto
      .createHash('md5')
      .update(`${systemPrompt || ''}||${message}`)
      .digest('hex')
  }

  /**
   * 查询缓存
   * @returns {null | { content: string, tokens: number }}
   */
  async get(systemPrompt, message) {
    const k = this._key(systemPrompt, message)
    const ttlAgo = new Date(Date.now() - TTL_MS).toISOString()

    const { data, error } = await supabaseAdmin
      .from('exact_cache')
      .select('content, tokens, hit_count')
      .eq('cache_key', k)
      .gt('updated_at', ttlAgo)
      .single()

    if (error || !data) {
      this.stats.misses++
      return null
    }

    this.stats.hits++
    this.stats.savedTokens += data.tokens || 0

    // 异步更新命中计数（不阻塞返回）
    const newHitCount = (data.hit_count || 1) + 1
    supabaseAdmin
      .from('exact_cache')
      .update({ hit_count: newHitCount, updated_at: new Date().toISOString() })
      .eq('cache_key', k)
      .then(({ error }) => {
        if (error) logger.warn('cache: update hit_count failed', { error: error.message })
      })
      .catch(() => {})

    return { content: data.content, tokens: data.tokens }
  }

  /**
   * 写入缓存
   */
  async set(systemPrompt, message, { content, tokens = 0 }) {
    const k = this._key(systemPrompt, message)

    const { error } = await supabaseAdmin
      .from('exact_cache')
      .upsert(
        {
          cache_key:     k,
          system_prompt: systemPrompt,
          message,
          content,
          tokens,
          updated_at:    new Date().toISOString(),
        },
        { onConflict: 'cache_key' }
      )

    if (error) {
      logger.error('cache: set error', { error: error.message })
    }

    // 异步清理过期条目（超过 500 条时）
    await this._cleanup()
  }

  /**
   * 清理超过 TTL 的旧条目，以及超出数量上限的旧条目
   */
  async _cleanup() {
    try {
      const ttlAgo = new Date(Date.now() - TTL_MS).toISOString()

      // 删除过期条目
      await supabaseAdmin
        .from('exact_cache')
        .delete()
        .lt('updated_at', ttlAgo)

      // 如果总量超过 500，删除最老的 50 条
      const { count } = await supabaseAdmin
        .from('exact_cache')
        .select('*', { count: 'exact', head: true })

      if (count > 500) {
        const toDelete = count - 450  // 保留 450 条，删除最老的
        const { data } = await supabaseAdmin
          .from('exact_cache')
          .select('cache_key')
          .order('updated_at', { ascending: true })
          .limit(toDelete)

        if (data?.length) {
          await supabaseAdmin
            .from('exact_cache')
            .delete()
            .in('cache_key', data.map(r => r.cache_key))
        }
      }
    } catch (e) {
      logger.warn('cache: cleanup error', { error: e.message })
    }
  }

  get hitRate() {
    const total = this.stats.hits + this.stats.misses
    return total === 0 ? '0%' : `${(this.stats.hits / total * 100).toFixed(1)}%`
  }

  getStats() {
    return {
      hits:        this.stats.hits,
      misses:      this.stats.misses,
      hitRate:     this.hitRate,
      savedTokens: this.stats.savedTokens,
    }
  }
}

// 全局单例
export const cacheDb = new ExactCacheDb()
