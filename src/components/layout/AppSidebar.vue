<!-- frontend/src/components/layout/AppSidebar.vue -->
<!-- 左侧导航栏：Logo + 7个模块菜单 + 底部主题切换 -->
<template>
  <aside class="sidebar">
    <!-- Logo 区域 -->
    <div class="sidebar-logo">
      <div class="logo-icon-wrap">
        <svg class="logo-svg" viewBox="0 0 36 36" fill="none" xmlns="http://www.w3.org/2000/svg">
          <rect width="36" height="36" rx="9" fill="url(#logo-grad)"/>
          <path d="M9 27V9l9 5.5 9-5.5v18l-9-5.5-9 5.5z" fill="white" opacity="0.95"/>
          <path d="M9 9l9 5.5v12.5l-9-5.5V9z" fill="white" opacity="0.65"/>
          <path d="M27 9l-9 5.5 9 5.5 9-5.5-9-5.5z" fill="white" opacity="0.8"/>
          <circle cx="18" cy="18" r="3.5" fill="#1a1b22"/>
          <defs>
            <linearGradient id="logo-grad" x1="0" y1="0" x2="36" y2="36">
              <stop offset="0%" stop-color="#3f51b5"/>
              <stop offset="100%" stop-color="#24389c"/>
            </linearGradient>
          </defs>
        </svg>
      </div>
      <div class="logo-text-wrap">
        <span class="logo-brand">HBS.AI</span>
        <span class="logo-sub">汇柏烁智能平台</span>
      </div>
    </div>

    <!-- 副标题 -->
    <div class="sidebar-tagline">
      <span>苏州汇柏烁信息技术有限公司</span>
    </div>

    <!-- 主菜单 -->
    <nav class="sidebar-nav">
      <RouterLink
        v-for="item in navItems"
        :key="item.path"
        :to="item.path"
        class="nav-item"
        :class="{ active: currentPath.startsWith(item.path) }"
      >
        <el-icon class="nav-icon"><component :is="item.icon" /></el-icon>
        <span class="nav-label">{{ item.label }}</span>
        <span v-if="item.badge" class="nav-badge">{{ item.badge }}</span>
      </RouterLink>
    </nav>

    <!-- 底部：主题切换 + 版本号 -->
    <div class="sidebar-footer">
      <button class="theme-toggle" @click="toggleTheme" :title="isDark ? '切换浅色' : '切换深色'">
        <el-icon><component :is="isDark ? 'Sunny' : 'Moon'" /></el-icon>
        <span>{{ isDark ? '浅色模式' : '深色模式' }}</span>
      </button>
      <div class="version">v2.0.0</div>
    </div>
  </aside>
</template>

<script setup>
import { computed } from 'vue'
import { useRoute, RouterLink } from 'vue-router'
import { useAppStore } from '@/stores/app.js'

const route = useRoute()
const appStore = useAppStore()

const currentPath = computed(() => route.path)
const isDark = computed(() => appStore.theme === 'dark')

const navItems = [
  { path: '/chat',      icon: 'ChatDotRound',  label: '智能对话' },
  { path: '/knowledge', icon: 'Reading',        label: '知识库问答' },
  { path: '/agent',     icon: 'Cpu',            label: '任务 Agent' },
  { path: '/workflow',  icon: 'Operation',      label: '内容工作流' },
  { path: '/erp',       icon: 'Tickets',         label: '报销请假',  badge: 'ERP' },
  { path: '/prompt',    icon: 'EditPen',         label: 'Prompt 调试' },
  { path: '/monitor',   icon: 'DataAnalysis',    label: '用量看板' },
]

function toggleTheme() {
  appStore.toggleTheme()
}
</script>

<style scoped>
.sidebar {
  width: var(--sidebar-width);
  height: 100vh;
  background: var(--sidebar-bg);
  display: flex;
  flex-direction: column;
  flex-shrink: 0;
  overflow: hidden;
  position: relative;
  border-right: 1px solid var(--sidebar-border);
}

/* Logo */
.sidebar-logo {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 20px 20px 18px;
  border-bottom: 1px solid var(--sidebar-border);
}

.logo-icon-wrap {
  flex-shrink: 0;
}

.logo-svg {
  width: 36px;
  height: 36px;
  display: block;
  filter: drop-shadow(0 2px 8px rgba(63, 81, 181, 0.3));
}

.logo-text-wrap {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.logo-brand {
  font-size: 16px;
  font-weight: 800;
  color: #ffffff;
  letter-spacing: .04em;
  line-height: 1;
  font-family: var(--font-sans);
}

.logo-sub {
  font-size: 10px;
  font-weight: 500;
  color: var(--sidebar-text);
  letter-spacing: .02em;
}

/* Tagline */
.sidebar-tagline {
  padding: 10px 20px 12px;
  border-bottom: 1px solid var(--sidebar-border);
}

.sidebar-tagline span {
  font-size: 9px;
  font-weight: 600;
  color: var(--sidebar-text);
  letter-spacing: .08em;
  text-transform: uppercase;
  opacity: 0.6;
}

/* Navigation */
.sidebar-nav {
  flex: 1;
  padding: 12px 10px;
  display: flex;
  flex-direction: column;
  gap: 2px;
  overflow-y: auto;
}

.nav-item {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 11px 14px;
  border-radius: var(--radius-md);
  color: var(--sidebar-text);
  font-size: 13px;
  font-weight: 500;
  transition: all var(--transition);
  text-decoration: none;
  position: relative;
}

.nav-item:hover {
  background: var(--sidebar-hover);
  color: var(--sidebar-text-active);
}

.nav-item.active {
  background: var(--sidebar-active);
  color: #ffffff;
}
.nav-item.active::before {
  content: '';
  position: absolute;
  left: 0;
  top: 50%;
  transform: translateY(-50%);
  width: 3px;
  height: 20px;
  background: var(--sidebar-accent);
  border-radius: 0 2px 2px 0;
}

.nav-icon {
  font-size: 18px;
  width: 20px;
  height: 20px;
  flex-shrink: 0;
  opacity: 0.8;
  transition: opacity var(--transition);
}

.nav-item:hover .nav-icon,
.nav-item.active .nav-icon {
  opacity: 1;
}

.nav-label {
  flex: 1;
  white-space: nowrap;
}

.nav-badge {
  font-size: 9px;
  font-weight: 700;
  background: var(--color-warning);
  color: #fff;
  padding: 2px 7px;
  border-radius: var(--radius-full);
  letter-spacing: .04em;
}

/* Footer */
.sidebar-footer {
  padding: 12px 10px;
  border-top: 1px solid var(--sidebar-border);
}

.theme-toggle {
  display: flex;
  align-items: center;
  gap: 10px;
  width: 100%;
  padding: 10px 14px;
  border-radius: var(--radius-md);
  background: transparent;
  border: none;
  color: var(--sidebar-text);
  font-size: 12px;
  font-weight: 500;
  cursor: pointer;
  transition: all var(--transition);
}
.theme-toggle:hover {
  background: var(--sidebar-hover);
  color: var(--sidebar-text-active);
}
.theme-toggle .el-icon {
  font-size: 16px;
  width: 20px;
}

.version {
  text-align: center;
  font-size: 11px;
  color: var(--sidebar-text);
  margin-top: 10px;
  letter-spacing: .04em;
  opacity: 0.5;
}

/* Dark mode sidebar adjustments */
[data-theme="dark"] .nav-item.active::before {
  background: var(--color-violet-light);
}
</style>
