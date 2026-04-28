// frontend/src/stores/chat.js
// 对话模块全局状态：会话列表、当前会话消息、角色、用户画像
// Phase 1: loadSessions 对接后端 API（支持数据库持久化）
import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { fetchStream } from '@/utils/http.js'
import http from '@/utils/http.js'
import { useAppStore } from './app.js'
import { useMonitorStore } from './monitor.js'
import { useAuthStore } from './auth.js'

export const useChatStore = defineStore('chat', () => {
  const appStore     = useAppStore()
  const monitorStore = useMonitorStore()
  const authStore    = useAuthStore()

  // ── 会话列表 ──────────────────────────────────────────────────
  const sessions  = ref([])    // { id, title, role, messageCount, createdAt, updatedAt, messages[] }
  const currentId = ref(null)  // 当前会话 ID（conversation UUID）

  const currentSession = computed(() =>
    sessions.value.find(s => s.id === currentId.value) || null
  )

  const messages = computed(() =>
    currentSession.value?.messages || []
  )

  // ── 初始化：加载会话列表 ──────────────────────────────────────
  async function loadSessions() {
    try {
      const data = await http.get('/chat/sessions')
      const loaded = (data.sessions || []).map(s => ({
        id:           s.id,
        title:        s.title,
        role:         s.role,
        messageCount: s.messageCount || 0,
        createdAt:    s.createdAt,
        updatedAt:    s.updatedAt,
        messages:     [],  // 消息列表按需从 API 加载
      }))
      sessions.value = loaded

      // 如果有会话，选中第一个
      if (loaded.length > 0 && !currentId.value) {
        currentId.value = loaded[0].id
      }
    } catch (err) {
      console.error('loadSessions failed:', err)
    }
  }

  function init() {
    if (sessions.value.length === 0) {
      newSession()
    }
  }

  async function newSession() {
    const id = crypto.randomUUID()
    const session = {
      id,
      title: '新对话',
      role: selectedRole.value,
      messageCount: 0,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      messages: [],
    }
    sessions.value = [session, ...sessions.value]
    currentId.value = id
    return id
  }

  async function switchSession(id) {
    const session = sessions.value.find(s => s.id === id)
    if (!session) return

    currentId.value = id

    // 如果没有加载过消息，按需加载最近 N 条
    if (session.messages.length === 0 && session.messageCount > 0) {
      try {
        const data = await http.get(`/chat/sessions/${id}/messages`, {
          params: { limit: 50 },
        })
        session.messages = (data.messages || []).map(m => ({
          id:         m.id,
          role:       m.role,
          content:    m.content,
          fromCache:  m.fromCache || false,
          time:       m.createdAt,
        }))
      } catch (err) {
        console.error('loadMessages failed:', err)
      }
    }
  }

  async function deleteSession(id) {
    let newCurrentId = currentId.value
    if (currentId.value === id) {
      const remaining = sessions.value.filter(s => s.id !== id)
      newCurrentId = remaining[0]?.id || null
      if (!newCurrentId) {
        sessions.value = []
        await newSession()
        try {
          await http.delete(`/chat/sessions/${id}`)
        } catch {}
        return
      }
    }
    sessions.value = sessions.value.filter(s => s.id !== id)
    currentId.value = newCurrentId
    try {
      await http.delete(`/chat/sessions/${id}`)
    } catch {}
  }

  async function updateTitle(sessionId, firstMessage) {
    const newTitle = firstMessage.slice(0, 20) + (firstMessage.length > 20 ? '...' : '')
    sessions.value = sessions.value.map(s =>
      s.id === sessionId && s.title === '新对话'
        ? { ...s, title: newTitle }
        : s
    )
    // 持久化标题到后端
    try {
      await http.patch(`/chat/sessions/${sessionId}`, { title: newTitle })
    } catch {}
  }

  // ── 角色 ──────────────────────────────────────────────────────
  const selectedRole = ref('default')
  const roles        = ref([])

  async function loadRoles() {
    try {
      const data = await http.get('/chat/roles')
      roles.value = data.roles
    } catch {}
  }

  // ── 用户画像 ──────────────────────────────────────────────────
  const profile = ref({})
  const userId  = computed(() => authStore.user?.id || '')

  async function loadProfile() {
    try {
      const data = await http.get('/chat/profile')
      profile.value = data
    } catch {}
  }

  // ── 发送消息（核心）──────────────────────────────────────────
  const loading = ref(false)

  async function sendMessage(text) {
    if (!text.trim() || loading.value) return
    if (!currentId.value) await newSession()

    const cid = currentId.value

    const userMsg = {
      id: `msg_${Date.now()}`, role: 'user',
      content: text, time: new Date().toISOString(),
    }

    sessions.value = sessions.value.map(s =>
      s.id === cid ? { ...s, messages: [...s.messages, userMsg] } : s
    )

    const aiMsg = {
      id: `msg_${Date.now() + 1}`, role: 'assistant',
      content: '', fromCache: false, streaming: true,
      time: new Date().toISOString(),
    }
    sessions.value = sessions.value.map(s =>
      s.id === cid ? { ...s, messages: [...s.messages, aiMsg] } : s
    )

    let aiMsgIndex = -1
    const afterSetup = () => {
      const s = sessions.value.find(x => x.id === cid)
      aiMsgIndex = s ? s.messages.length - 1 : -1
    }
    afterSetup()

    loading.value = true

    await fetchStream(
      '/api/chat/stream',
      { message: text, sessionId: cid, role: selectedRole.value },
      {
        onToken: (token) => {
          sessions.value = sessions.value.map(s => {
            if (s.id !== cid || aiMsgIndex < 0) return s
            const msgs = s.messages.map((m, i) =>
              i === aiMsgIndex ? { ...m, content: m.content + token } : m
            )
            return { ...s, messages: msgs }
          })
        },
        onEvent: (event, data) => {
          sessions.value = sessions.value.map(s => {
            if (s.id !== cid || aiMsgIndex < 0) return s
            const msgs = s.messages.map((m, i) => {
              if (i !== aiMsgIndex) return m
              if (event === 'cache_hit') return { ...m, fromCache: true }
              if (event === 'start')     return { ...m, streaming: true }
              return m
            })
            return { ...s, messages: msgs }
          })
        },
        onDone: (data) => {
          sessions.value = sessions.value.map(s => {
            if (s.id !== cid || aiMsgIndex < 0) return s
            const msgs = s.messages.map((m, i) =>
              i === aiMsgIndex ? { ...m, streaming: false } : m
            )
            return { ...s, messages: msgs }
          })
          updateTitle(cid, text)
          if (!data.fromCache) {
            monitorStore.recordCall({
              inputTokens: data.inputTokens || 0,
              outputTokens: data.outputTokens || 0,
              fromCache: false, feature: 'chat',
            })
          } else {
            monitorStore.recordCall({ fromCache: true, feature: 'chat' })
          }
          loadProfile()
          // 仅增量更新当前 session 的 messageCount，避免 loadSessions 全量覆盖导致消息丢失
          sessions.value = sessions.value.map(s =>
            s.id === cid
              ? { ...s, messageCount: (s.messageCount || 0) + 2, updatedAt: new Date().toISOString() }
              : s
          )
        },
        onError: (err) => {
          sessions.value = sessions.value.map(s => {
            if (s.id !== cid || aiMsgIndex < 0) return s
            const msgs = s.messages.map((m, i) =>
              i === aiMsgIndex
                ? { ...m, streaming: false, content: m.content || '抱歉，出现了一些问题，请重试。' }
                : m
            )
            return { ...s, messages: msgs }
          })
          appStore.toast.error(err.message || '发送失败')
        },
      }
    )

    loading.value = false
  }

  async function regenerate() {
    const msgs = currentSession.value?.messages || []
    const lastUser = [...msgs].reverse().find(m => m.role === 'user')
    if (!lastUser) return
    const cid = currentId.value
    if (!cid) return
    const lastAiIdx = msgs.length - 1
    if (msgs[lastAiIdx]?.role === 'assistant') {
      sessions.value = sessions.value.map(s =>
        s.id === cid
          ? { ...s, messages: s.messages.filter((_, i) => i !== lastAiIdx) }
          : s
      )
    }
    await sendMessage(lastUser.content)
  }

  async function copyMessage(content) {
    await navigator.clipboard.writeText(content)
    appStore.toast.success('已复制到剪贴板')
  }

  return {
    sessions, currentId, currentSession, messages,
    selectedRole, roles,
    profile, userId,
    loading,
    init, newSession, switchSession, deleteSession,
    loadSessions, loadRoles, loadProfile,
    sendMessage, regenerate, copyMessage,
  }
})
