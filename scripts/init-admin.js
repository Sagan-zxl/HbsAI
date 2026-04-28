#!/usr/bin/env node
/**
 * 初始化管理员账号
 * 用法：node scripts/init-admin.js <邮箱> <密码>
 * 示例：node scripts/init-admin.js admin@hbs.com admin123
 */
import bcrypt from 'bcryptjs'
import { createClient } from '@supabase/supabase-js'
import 'dotenv/config'

const email = process.argv[2]
const password = process.argv[3]

if (!email || !password) {
  console.error('用法: node scripts/init-admin.js <邮箱> <密码>')
  console.error('示例: node scripts/init-admin.js admin@hbs.com admin123')
  process.exit(1)
}

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SECRET_KEY
)

async function main() {
  console.log(`正在为 ${email} 创建管理员账号...`)

  const passwordHash = await bcrypt.hash(password, 10)

  const { data, error } = await supabase
    .from('users')
    .upsert(
      { email: email.toLowerCase(), password_hash: passwordHash, name: '管理员', role: 'admin' },
      { onConflict: 'email' }
    )
    .select('id, email, name, role')
    .single()

  if (error) {
    console.error('创建失败:', error.message)
    process.exit(1)
  }

  console.log('管理员账号创建成功:')
  console.log(`  邮箱: ${data.email}`)
  console.log(`  姓名: ${data.name}`)
  console.log(`  角色: ${data.role}`)
  console.log('\n请立即登录并修改密码！')
}

main()
