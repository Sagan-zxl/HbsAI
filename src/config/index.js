// server/src/config/index.js
// 统一配置入口：所有环境变量从这里读取，业务代码不直接用 process.env
import 'dotenv/config'

export const config = {
  app: {
    port: Number(process.env.PORT) || 3000,
    env:  process.env.NODE_ENV || 'development',
    allowedOrigins: process.env.ALLOWED_ORIGINS?.split(',') || ['http://localhost:5173'],
  },
  ai: {
    deepseekKey:   process.env.DEEPSEEK_API_KEY,
    openaiKey:     process.env.OPENAI_API_KEY,
    primaryModel:  process.env.PRIMARY_MODEL  || 'deepseek-chat',
    embedModel:    process.env.EMBED_MODEL    || 'BAAI/bge-m3',
    baseURL:       'https://api.deepseek.com/v1',
    embedBaseURL:  process.env.EMBED_BASE_URL || 'https://api.siliconflow.cn/v1',
  },
  chroma: {
    url: process.env.CHROMA_URL || 'http://localhost:8000',
  },
  cache: {
    ttl: Number(process.env.CACHE_TTL) || 1800000,  // 30 分钟
  },
  supabase: {
    url:       process.env.SUPABASE_URL,
    publicKey: process.env.SUPABASE_PUBLIC_KEY,
    secretKey: process.env.SUPABASE_SECRET_KEY,
  },
  auth: {
    jwtSecret:    process.env.JWT_SECRET || 'hbs-ai-dev-secret-change-in-prod',
    jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  },
}

export function validateConfig() {
  if (!config.ai.deepseekKey) {
    console.error('❌ 缺少 DEEPSEEK_API_KEY，请在 .env 文件中配置')
    process.exit(1)
  }
  if (!config.auth.jwtSecret || config.auth.jwtSecret.includes('change-in-production')) {
    console.error('❌ JWT_SECRET 未配置或仍为默认值，请在 .env 中设置一个随机字符串')
    process.exit(1)
  }
  console.log('✓ 配置校验通过')
}
