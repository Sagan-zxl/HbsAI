// server/src/services/chat/memory.js
// 会话记忆管理：纯函数层（与存储无关）
// Phase 1 注意：sessionHistory/profile 相关函数已迁移到 db.js / profileDb.js
// 此文件保留的工具函数（不依赖存储）

// ── Token 估算（不调 API，本地估算）────────────────────────────
export function estTokens(text = '') {
  const cn = (text.match(/[\u4e00-\u9fff]/g) || []).length
  return Math.ceil(cn * 0.6 + (text.length - cn) * 0.25)
}

// Token 感知截取：从最新消息往前，塞满为止
// history: LangChain message objects with .content
export function trimHistory(history, maxTokens = 2000) {
  const result = []
  let total = 0

  for (let i = history.length - 1; i >= 0; i--) {
    const t = estTokens(history[i].content || '')
    if (total + t > maxTokens) break
    result.unshift(history[i])
    total += t
  }

  return result
}

// 把画像转成 system 上下文片段
export function profileToContext(profile) {
  if (!profile || !Object.keys(profile).length) return ''

  const parts = []
  if (profile.name)         parts.push(`用户姓名：${profile.name}`)
  if (profile.dept)         parts.push(`部门：${profile.dept}`)
  if (profile.techLevel)    parts.push(`技术水平：${profile.techLevel}`)
  if (profile.primaryStack?.length)
    parts.push(`技术栈：${profile.primaryStack.join(', ')}`)
  if (profile.currentGoal)  parts.push(`当前目标：${profile.currentGoal}`)
  if (profile.prefersShort) parts.push('偏好简短回答')
  if (profile.prefersCode)  parts.push('偏好带代码示例的回答')

  return parts.length ? `\n\n用户背景：\n${parts.map(p => `- ${p}`).join('\n')}` : ''
}
