<!-- 登录/注册页面 -->
<template>
  <div class="login-page">
    <div class="login-card">
      <!-- Logo + 标题 -->
      <div class="login-header">
        <div class="logo-area">
          <svg class="logo-icon" viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg">
            <rect width="48" height="48" rx="12" fill="#24389c"/>
            <path d="M14 34V18L24 14L34 18V34L24 38L14 34Z" stroke="white" stroke-width="2.5" stroke-linejoin="round"/>
            <path d="M24 26L24 32" stroke="white" stroke-width="2.5" stroke-linecap="round"/>
            <path d="M20 28L24 24L28 28" stroke="white" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>
          </svg>
          <div class="logo-text">
            <h1>HBS.AI</h1>
            <span>苏州汇柏烁 AI 智能办公平台</span>
          </div>
        </div>
      </div>

      <!-- 切换标签 -->
      <div class="tab-bar">
        <button
          class="tab-btn"
          :class="{ active: mode === 'login' }"
          @click="switchMode('login')"
        >登录</button>
        <button
          class="tab-btn"
          :class="{ active: mode === 'register' }"
          @click="switchMode('register')"
        >注册</button>
      </div>

      <!-- 登录表单 -->
      <form v-if="mode === 'login'" class="auth-form" @submit.prevent="handleLogin">
        <div class="form-group">
          <label>邮箱</label>
          <div class="input-wrapper">
            <svg class="input-icon" viewBox="0 0 20 20" fill="none">
              <path d="M2.5 5.5A1.5 1.5 0 0 1 4 4h12a1.5 1.5 0 0 1 1.5 1.5v9A1.5 1.5 0 0 1 16 16H4a1.5 1.5 0 0 1-1.5-1.5v-9Z" stroke="currentColor" stroke-width="1.5"/>
              <path d="M2.5 6.5l7.27 4.57a1 1 0 0 0 1.06 0L17.5 6.5" stroke="currentColor" stroke-width="1.5"/>
            </svg>
            <input
              v-model="loginForm.email"
              type="email"
              class="form-input"
              placeholder="请输入邮箱"
              autocomplete="email"
            />
          </div>
        </div>

        <div class="form-group">
          <label>密码</label>
          <div class="input-wrapper">
            <svg class="input-icon" viewBox="0 0 20 20" fill="none">
              <rect x="3.5" y="9" width="13" height="9" rx="1.5" stroke="currentColor" stroke-width="1.5"/>
              <path d="M6.5 9V6a3.5 3.5 0 0 1 7 0v3" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
            </svg>
            <input
              v-model="loginForm.password"
              :type="showPassword ? 'text' : 'password'"
              class="form-input"
              placeholder="请输入密码"
              autocomplete="current-password"
            />
            <button type="button" class="password-toggle" @click="showPassword = !showPassword">
              <svg v-if="!showPassword" viewBox="0 0 20 20" fill="none">
                <path d="M2.5 10s2.5-5 7.5-5 7.5 5 7.5 5-2.5 5-7.5 5-7.5-5-7.5-5Z" stroke="currentColor" stroke-width="1.5"/>
                <circle cx="10" cy="10" r="2" stroke="currentColor" stroke-width="1.5"/>
              </svg>
              <svg v-else viewBox="0 0 20 20" fill="none">
                <path d="M3 3l14 14M8.5 8.5A2 2 0 0 1 10 8M5.2 5.7C3.5 6.9 2.5 8.5 2.5 10s2.5 5 7.5 5a12.5 12.5 0 0 0 5.3-1.7M8.4 4.3C8.1 4.1 7.7 4 7.3 4a7 7 0 0 0-2.6 1.3" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
              </svg>
            </button>
          </div>
        </div>

        <button type="submit" class="submit-btn" :class="{ loading: loading }" :disabled="loading">
          <span v-if="!loading">登录</span>
          <span v-else class="btn-spinner"></span>
        </button>
      </form>

      <!-- 注册表单 -->
      <form v-else class="auth-form" @submit.prevent="handleRegister">
        <div class="form-group">
          <label>姓名</label>
          <div class="input-wrapper">
            <svg class="input-icon" viewBox="0 0 20 20" fill="none">
              <circle cx="10" cy="6.5" r="3" stroke="currentColor" stroke-width="1.5"/>
              <path d="M3.5 17.5c0-3.314 2.91-6 6.5-6s6.5 2.686 6.5 6" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
            </svg>
            <input
              v-model="registerForm.name"
              type="text"
              class="form-input"
              placeholder="请输入姓名"
              autocomplete="name"
            />
          </div>
        </div>

        <div class="form-group">
          <label>邮箱</label>
          <div class="input-wrapper">
            <svg class="input-icon" viewBox="0 0 20 20" fill="none">
              <path d="M2.5 5.5A1.5 1.5 0 0 1 4 4h12a1.5 1.5 0 0 1 1.5 1.5v9A1.5 1.5 0 0 1 16 16H4a1.5 1.5 0 0 1-1.5-1.5v-9Z" stroke="currentColor" stroke-width="1.5"/>
              <path d="M2.5 6.5l7.27 4.57a1 1 0 0 0 1.06 0L17.5 6.5" stroke="currentColor" stroke-width="1.5"/>
            </svg>
            <input
              v-model="registerForm.email"
              type="email"
              class="form-input"
              placeholder="请输入邮箱"
              autocomplete="email"
            />
          </div>
        </div>

        <div class="form-group">
          <label>密码</label>
          <div class="input-wrapper">
            <svg class="input-icon" viewBox="0 0 20 20" fill="none">
              <rect x="3.5" y="9" width="13" height="9" rx="1.5" stroke="currentColor" stroke-width="1.5"/>
              <path d="M6.5 9V6a3.5 3.5 0 0 1 7 0v3" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
            </svg>
            <input
              v-model="registerForm.password"
              :type="showRegisterPassword ? 'text' : 'password'"
              class="form-input"
              placeholder="至少 6 位"
              autocomplete="new-password"
            />
            <button type="button" class="password-toggle" @click="showRegisterPassword = !showRegisterPassword">
              <svg v-if="!showRegisterPassword" viewBox="0 0 20 20" fill="none">
                <path d="M2.5 10s2.5-5 7.5-5 7.5 5 7.5 5-2.5 5-7.5 5-7.5-5-7.5-5Z" stroke="currentColor" stroke-width="1.5"/>
                <circle cx="10" cy="10" r="2" stroke="currentColor" stroke-width="1.5"/>
              </svg>
              <svg v-else viewBox="0 0 20 20" fill="none">
                <path d="M3 3l14 14M8.5 8.5A2 2 0 0 1 10 8M5.2 5.7C3.5 6.9 2.5 8.5 2.5 10s2.5 5 7.5 5a12.5 12.5 0 0 0 5.3-1.7M8.4 4.3C8.1 4.1 7.7 4 7.3 4a7 7 0 0 0-2.6 1.3" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
              </svg>
            </button>
          </div>
        </div>

        <div class="form-group">
          <label>确认密码</label>
          <div class="input-wrapper">
            <svg class="input-icon" viewBox="0 0 20 20" fill="none">
              <rect x="3.5" y="9" width="13" height="9" rx="1.5" stroke="currentColor" stroke-width="1.5"/>
              <path d="M6.5 9V6a3.5 3.5 0 0 1 7 0v3" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
            </svg>
            <input
              v-model="registerForm.confirmPassword"
              :type="showConfirmPassword ? 'text' : 'password'"
              class="form-input"
              placeholder="请再次输入密码"
              autocomplete="new-password"
            />
            <button type="button" class="password-toggle" @click="showConfirmPassword = !showConfirmPassword">
              <svg v-if="!showConfirmPassword" viewBox="0 0 20 20" fill="none">
                <path d="M2.5 10s2.5-5 7.5-5 7.5 5 7.5 5-2.5 5-7.5 5-7.5-5-7.5-5Z" stroke="currentColor" stroke-width="1.5"/>
                <circle cx="10" cy="10" r="2" stroke="currentColor" stroke-width="1.5"/>
              </svg>
              <svg v-else viewBox="0 0 20 20" fill="none">
                <path d="M3 3l14 14M8.5 8.5A2 2 0 0 1 10 8M5.2 5.7C3.5 6.9 2.5 8.5 2.5 10s2.5 5 7.5 5a12.5 12.5 0 0 0 5.3-1.7M8.4 4.3C8.1 4.1 7.7 4 7.3 4a7 7 0 0 0-2.6 1.3" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
              </svg>
            </button>
          </div>
        </div>

        <button type="submit" class="submit-btn" :class="{ loading: loading }" :disabled="loading">
          <span v-if="!loading">注册</span>
          <span v-else class="btn-spinner"></span>
        </button>
      </form>
    </div>

    <!-- 背景装饰 -->
    <div class="bg-decoration">
      <div class="orb orb-1"></div>
      <div class="orb orb-2"></div>
      <div class="orb orb-3"></div>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth.js'
import { useAppStore } from '@/stores/app.js'

const router = useRouter()
const authStore = useAuthStore()
const appStore = useAppStore()

const mode = ref('login')
const loading = ref(false)
const showPassword = ref(false)
const showRegisterPassword = ref(false)
const showConfirmPassword = ref(false)

const loginForm = reactive({ email: '', password: '' })
const registerForm = reactive({ name: '', email: '', password: '', confirmPassword: '' })

function switchMode(newMode) {
  mode.value = newMode
  loading.value = false
  loginForm.email = ''
  loginForm.password = ''
  registerForm.name = ''
  registerForm.email = ''
  registerForm.password = ''
  registerForm.confirmPassword = ''
  showPassword.value = false
  showRegisterPassword.value = false
  showConfirmPassword.value = false
}

async function handleLogin() {
  if (!loginForm.email || !loginForm.password) {
    appStore.toast.warning('请填写邮箱和密码')
    return
  }
  loading.value = true
  try {
    await authStore.login(loginForm.email, loginForm.password)
    appStore.toast.success('登录成功')
    router.push('/chat')
  } catch (err) {
    // 错误已在 http 拦截器中处理
  } finally {
    loading.value = false
  }
}

async function handleRegister() {
  if (!registerForm.name || !registerForm.email || !registerForm.password) {
    appStore.toast.warning('请填写所有必填项')
    return
  }
  if (registerForm.password !== registerForm.confirmPassword) {
    appStore.toast.warning('两次密码输入不一致')
    return
  }
  if (registerForm.password.length < 6) {
    appStore.toast.warning('密码至少 6 位')
    return
  }
  loading.value = true
  try {
    await authStore.register(registerForm.email, registerForm.password, registerForm.name)
    appStore.toast.success('注册成功，欢迎使用')
    router.push('/chat')
  } catch (err) {
    // 错误已在 http 拦截器中处理
  } finally {
    loading.value = false
  }
}
</script>

<style scoped>
.login-page {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  background: linear-gradient(135deg, #e8edfc 0%, #dde5f7 50%, #f0e8fc 100%);
  position: relative;
  overflow: hidden;
  padding: 20px;
}

.login-card {
  position: relative;
  z-index: 10;
  width: 100%;
  max-width: 420px;
  background: #fff;
  border-radius: 20px;
  box-shadow: 0 20px 60px rgba(36, 56, 156, 0.12), 0 4px 16px rgba(0, 0, 0, 0.06);
  padding: 40px;
  animation: slideUp 0.4s ease;
}

@keyframes slideUp {
  from { opacity: 0; transform: translateY(24px); }
  to   { opacity: 1; transform: translateY(0); }
}

.login-header {
  margin-bottom: 32px;
}

.logo-area {
  display: flex;
  align-items: center;
  gap: 14px;
}

.logo-icon {
  width: 48px;
  height: 48px;
  flex-shrink: 0;
}

.logo-text h1 {
  font-size: 24px;
  font-weight: 800;
  color: #1a1b22;
  margin: 0;
  line-height: 1.1;
  letter-spacing: -0.5px;
}

.logo-text span {
  font-size: 12px;
  color: #757684;
  font-weight: 500;
}

.tab-bar {
  display: flex;
  background: #f3f4f6;
  border-radius: 10px;
  padding: 4px;
  margin-bottom: 28px;
}

.tab-btn {
  flex: 1;
  padding: 10px;
  border: none;
  background: transparent;
  border-radius: 8px;
  font-size: 14px;
  font-weight: 600;
  color: #6b7280;
  cursor: pointer;
  transition: all 0.2s ease;
  font-family: inherit;
}

.tab-btn.active {
  background: #fff;
  color: #24389c;
  box-shadow: 0 2px 8px rgba(36, 56, 156, 0.12);
}

.auth-form {
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.form-group {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.form-group label {
  font-size: 13px;
  font-weight: 600;
  color: #374151;
}

.input-wrapper {
  position: relative;
  display: flex;
  align-items: center;
}

.input-icon {
  position: absolute;
  left: 14px;
  width: 18px;
  height: 18px;
  color: #9ca3af;
  pointer-events: none;
  flex-shrink: 0;
}

.form-input {
  width: 100%;
  padding: 12px 14px 12px 44px;
  border: 1.5px solid #e3e1ea;
  border-radius: 10px;
  font-size: 14px;
  font-family: inherit;
  color: #1a1b22;
  background: #fff;
  transition: border-color 0.2s, box-shadow 0.2s;
  outline: none;
}

.form-input::placeholder {
  color: #9ca3af;
}

.form-input:focus {
  border-color: #24389c;
  box-shadow: 0 0 0 3px rgba(36, 56, 156, 0.08);
}

.form-input:focus + .input-icon,
.input-wrapper:focus-within .input-icon {
  color: #24389c;
}

.password-toggle {
  position: absolute;
  right: 12px;
  background: none;
  border: none;
  padding: 4px;
  cursor: pointer;
  color: #9ca3af;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: color 0.2s;
}

.password-toggle:hover {
  color: #6b7280;
}

.password-toggle svg {
  width: 18px;
  height: 18px;
}

.submit-btn {
  width: 100%;
  height: 46px;
  background: linear-gradient(135deg, #24389c, #3f51b5);
  color: #fff;
  border: none;
  border-radius: 10px;
  font-size: 15px;
  font-weight: 700;
  font-family: inherit;
  cursor: pointer;
  margin-top: 4px;
  transition: all 0.2s ease;
  box-shadow: 0 4px 16px rgba(36, 56, 156, 0.25);
  display: flex;
  align-items: center;
  justify-content: center;
}

.submit-btn:hover:not(:disabled) {
  background: linear-gradient(135deg, #1a237e, #24389c);
  box-shadow: 0 6px 20px rgba(36, 56, 156, 0.35);
  transform: translateY(-1px);
}

.submit-btn:active:not(:disabled) {
  transform: translateY(0);
  box-shadow: 0 4px 16px rgba(36, 56, 156, 0.25);
}

.submit-btn:disabled {
  opacity: 0.7;
  cursor: not-allowed;
}

.btn-spinner {
  width: 20px;
  height: 20px;
  border: 2px solid rgba(255, 255, 255, 0.35);
  border-top-color: #fff;
  border-radius: 50%;
  animation: spin 0.7s linear infinite;
}

@keyframes spin {
  to { transform: rotate(360deg); }
}

/* 背景装饰 */
.bg-decoration {
  position: fixed;
  inset: 0;
  pointer-events: none;
}

.orb {
  position: absolute;
  border-radius: 50%;
  filter: blur(80px);
  opacity: 0.4;
}

.orb-1 {
  width: 500px;
  height: 500px;
  background: #c7d2fe;
  top: -200px;
  right: -100px;
  animation: float1 8s ease-in-out infinite;
}

.orb-2 {
  width: 400px;
  height: 400px;
  background: #ddd6fe;
  bottom: -150px;
  left: -100px;
  animation: float2 10s ease-in-out infinite;
}

.orb-3 {
  width: 300px;
  height: 300px;
  background: #fbcfe8;
  top: 40%;
  left: 30%;
  animation: float3 12s ease-in-out infinite;
}

@keyframes float1 {
  0%, 100% { transform: translate(0, 0) scale(1); }
  50%       { transform: translate(-40px, 40px) scale(1.1); }
}
@keyframes float2 {
  0%, 100% { transform: translate(0, 0) scale(1); }
  50%       { transform: translate(30px, -30px) scale(1.05); }
}
@keyframes float3 {
  0%, 100% { transform: translate(0, 0) scale(1); }
  50%       { transform: translate(-20px, -20px) scale(0.95); }
}
</style>
