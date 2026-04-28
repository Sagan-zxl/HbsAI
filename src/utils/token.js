// Token 管理器：独立模块，避免 http.js 和 auth.js 循环依赖
// 只负责读写 localStorage 中的 token
const TOKEN_KEY = 'hbs_token'

export function getStoredToken() {
  return localStorage.getItem(TOKEN_KEY) || ''
}

export function setStoredToken(token) {
  if (token) {
    localStorage.setItem(TOKEN_KEY, token)
  } else {
    localStorage.removeItem(TOKEN_KEY)
  }
}
