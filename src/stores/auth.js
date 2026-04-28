// 认证状态管理：登录、注册、登出、当前用户
import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { setStoredToken } from '@/utils/token.js'

const USER_KEY = 'hbs_user'

export const useAuthStore = defineStore('auth', () => {
  // ── 状态 ──────────────────────────────────────────────────
  const token = ref('')
  const user  = ref(JSON.parse(localStorage.getItem(USER_KEY) || 'null'))

  const isLoggedIn = computed(() => !!token.value && !!user.value)

  // ── 恢复登录状态（页面刷新时调用）──────────────────────────
  function rehydrate() {
    token.value = localStorage.getItem('hbs_token') || ''
    user.value  = JSON.parse(localStorage.getItem(USER_KEY) || 'null')
  }

  // ── 持久化 ───────────────────────────────────────────────
  function persist() {
    setStoredToken(token.value)
    if (user.value) {
      localStorage.setItem(USER_KEY, JSON.stringify(user.value))
    } else {
      localStorage.removeItem(USER_KEY)
    }
  }

  async function login(email, password) {
    const http = (await import('@/utils/http.js')).default
    const data = await http.post('/auth/login', { email, password })
    token.value = data.token
    user.value  = data.user
    persist()
    return data.user
  }

  // ── 注册 ─────────────────────────────────────────────────
  async function register(email, password, name) {
    const http = (await import('@/utils/http.js')).default
    const data = await http.post('/auth/register', { email, password, name })
    token.value = data.token
    user.value  = data.user
    persist()
    return data.user
  }

  // ── 登出 ─────────────────────────────────────────────────
  function logout() {
    token.value = ''
    user.value  = null
    persist()
  }

  // ── 获取当前用户信息 ──────────────────────────────────────
  async function fetchMe() {
    if (!token.value) return null
    try {
      const http = (await import('@/utils/http.js')).default
      const data = await http.get('/auth/me')
      user.value = data.user
      persist()
      return data.user
    } catch {
      logout()
      return null
    }
  }

  // ── 更新个人资料 ──────────────────────────────────────────
  async function updateProfile(name) {
    const http = (await import('@/utils/http.js')).default
    const data = await http.patch('/auth/profile', { name })
    user.value = data.user
    persist()
    return data.user
  }

  return {
    token,
    user,
    isLoggedIn,
    rehydrate,
    login,
    register,
    logout,
    fetchMe,
    updateProfile,
  }
})
