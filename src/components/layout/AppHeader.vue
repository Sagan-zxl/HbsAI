<!-- frontend/src/components/layout/AppHeader.vue -->
<!-- 顶部栏：当前页面标题 + 全局提示 + 用户信息 -->
<template>
  <header class="app-header">
    <!-- 左：页面标题 -->
    <div class="header-left">
      <h1 class="page-title">
        <el-icon class="page-icon">
          <ChatDotRound v-if="route.path === '/chat'" />
          <Reading v-else-if="route.path === '/knowledge'" />
          <Cpu v-else-if="route.path === '/agent'" />
          <Operation v-else-if="route.path === '/workflow'" />
          <Tickets v-else-if="route.path === '/erp'" />
          <EditPen v-else-if="route.path === '/prompt'" />
          <DataAnalysis v-else-if="route.path.startsWith('/monitor')" />
          <Grid v-else />
        </el-icon>
        {{ currentMeta.title }}
      </h1>
      <span v-if="currentMeta.desc" class="page-desc">{{ currentMeta.desc }}</span>
    </div>

    <!-- 右：通知 + 用户 -->
    <div class="header-right">
      <!-- 预算预警 -->
      <div v-if="budgetAlert" class="budget-alert">
        <el-icon><Warning /></el-icon>
        <span>今日用量已达 {{ budgetAlert }}，请注意控制</span>
      </div>

      <!-- 用户信息 -->
      <el-dropdown trigger="click" @command="handleUserCommand">
        <div class="user-info">
          <div class="user-avatar">{{ userAvatarText }}</div>
          <div class="user-details">
            <span class="user-name">{{ authStore.user?.name || '用户' }}</span>
            <span class="user-role">{{ authStore.user?.role === 'admin' ? '管理员' : '普通用户' }}</span>
          </div>
          <el-icon class="dropdown-arrow"><ArrowDown /></el-icon>
        </div>
        <template #dropdown>
          <el-dropdown-menu>
            <el-dropdown-item command="profile">个人设置</el-dropdown-item>
            <el-dropdown-item command="logout" divided>退出登录</el-dropdown-item>
          </el-dropdown-menu>
        </template>
      </el-dropdown>
    </div>
  </header>
</template>

<script setup>
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import {
  ArrowDown,
  ChatDotRound,
  Reading,
  Cpu,
  Operation,
  Tickets,
  EditPen,
  DataAnalysis,
  Grid,
  Warning
} from '@element-plus/icons-vue'
import { useMonitorStore } from '@/stores/monitor.js'
import { useAuthStore } from '@/stores/auth.js'

const route = useRoute()
const router = useRouter()
const monitorStore = useMonitorStore()
const authStore = useAuthStore()

const pageMeta = {
  '/chat':      { title: '智能对话助手',    icon: ChatDotRound,  desc: '多轮对话，流式输出，记住你的偏好' },
  '/knowledge': { title: '知识库问答',      icon: Reading,       desc: '上传文档，基于内容精准回答' },
  '/agent':     { title: '任务执行 Agent',  icon: Cpu,           desc: '复杂任务自动拆解，工具调用可视化' },
  '/workflow':  { title: '内容生成工作流',  icon: Operation,     desc: '周报、纪要、邮件、PRD 一键生成' },
  '/erp':       { title: 'ERP 报销与请假',  icon: Tickets,       desc: '智能填单，AI 模拟审批流程' },
  '/prompt':    { title: 'Prompt 调试工具', icon: EditPen,       desc: 'A/B 测试，版本管理，效果对比' },
  '/monitor':   { title: '用量与成本看板',  icon: DataAnalysis,  desc: 'Token 消耗、费用、缓存命中率' },
}

const currentMeta = computed(() => {
  const path = route.path
  return pageMeta[path] || pageMeta[Object.keys(pageMeta).find(k => path.startsWith(k))] || { title: 'HBS.AI', icon: Grid }
})

const budgetAlert = computed(() => monitorStore.budgetWarning)

const userAvatarText = computed(() => {
  const name = authStore.user?.name || '用'
  return name.length > 2 ? name.slice(-2) : name
})

function handleUserCommand(command) {
  if (command === 'logout') {
    authStore.logout()
    router.push('/login')
  } else if (command === 'profile') {
    // TODO: 个人设置页面
  }
}
</script>

<style scoped>
.app-header {
  height: var(--header-height);
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 var(--space-xl);
  background: var(--color-surface);
  border-bottom: 1px solid var(--color-border-light);
  flex-shrink: 0;
}

.header-left {
  display: flex;
  align-items: center;
  gap: var(--space-md);
  min-width: 0;
}

.page-title {
  display: flex;
  align-items: center;
  gap: 10px;
  font-size: var(--text-lg);
  font-weight: 700;
  color: var(--color-text);
  white-space: nowrap;
}

.page-icon {
  font-size: 20px;
  color: var(--color-primary);
}

.page-desc {
  font-size: var(--text-sm);
  color: var(--color-text-muted);
  padding-left: var(--space-md);
  border-left: 1px solid var(--color-border-light);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.header-right {
  display: flex;
  align-items: center;
  gap: var(--space-lg);
  flex-shrink: 0;
}

.budget-alert {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: var(--text-sm);
  color: var(--color-warning);
  background: var(--color-warning-bg);
  border: 1px solid rgba(143, 71, 0, 0.15);
  padding: 6px 14px;
  border-radius: var(--radius-full);
  animation: fadeIn 0.3s ease;
}

.user-info {
  display: flex;
  align-items: center;
  gap: 12px;
  cursor: pointer;
  padding: 6px 12px;
  border-radius: var(--radius-md);
  transition: background var(--transition);
}
.user-info:hover { background: var(--color-surface-hover); }

.user-avatar {
  width: 36px;
  height: 36px;
  border-radius: 50%;
  background: linear-gradient(135deg, var(--color-primary-light), var(--color-primary));
  color: #fff;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 14px;
  font-weight: 700;
  flex-shrink: 0;
  box-shadow: 0 2px 8px rgba(36, 56, 156, 0.25);
}

.user-details {
  display: flex;
  flex-direction: column;
  gap: 1px;
}

.user-name {
  font-size: var(--text-sm);
  font-weight: 600;
  color: var(--color-text);
  line-height: 1.2;
}

.user-role {
  font-size: 11px;
  color: var(--color-text-muted);
  line-height: 1.2;
}

.dropdown-arrow {
  font-size: 12px;
  color: var(--color-text-muted);
  margin-left: 4px;
}

@keyframes fadeIn {
  from { opacity: 0; transform: translateY(-4px); }
  to   { opacity: 1; transform: none; }
}

/* Dark mode adjustments */
[data-theme="dark"] .budget-alert {
  background: rgba(143, 71, 0, 0.15);
  border-color: rgba(143, 71, 0, 0.25);
}
</style>
