<!-- frontend/src/components/chat/SessionSidebar.vue -->
<!-- 会话列表侧边栏：新建会话、切换会话、删除会话 -->
<template>
  <div class="session-sidebar">
    <div class="sidebar-header">
      <span class="sidebar-title">对话记录</span>
      <button class="btn-new" @click="chatStore.newSession()" title="新建对话">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round">
          <line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>
        </svg>
      </button>
    </div>

    <div class="session-list">
      <div
        v-for="session in chatStore.sessions"
        :key="session.id"
        class="session-item"
        :class="{ active: session.id === chatStore.currentId }"
        @click="chatStore.switchSession(session.id)"
      >
        <el-icon class="session-icon"><ChatDotRound /></el-icon>
        <div class="session-info">
          <div class="session-title">{{ session.title }}</div>
          <div class="session-meta">{{ session.messages.length }} 条消息</div>
        </div>
        <button
          class="btn-delete"
          @click.stop="deleteSession(session.id)"
          title="删除会话"
        >
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
            <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
          </svg>
        </button>
      </div>

      <div v-if="!chatStore.sessions.length" class="empty-hint">
        <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" class="empty-icon">
          <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
        </svg>
        <span>还没有对话记录</span>
      </div>
    </div>
  </div>
</template>

<script setup>
import { useChatStore } from '@/stores/chat.js'
import { useAppStore } from '@/stores/app.js'
import { ChatDotRound } from '@element-plus/icons-vue'

const chatStore = useChatStore()
const appStore  = useAppStore()

function deleteSession(id) {
  if (chatStore.sessions.length <= 1) {
    appStore.toast.warning('至少保留一个会话')
    return
  }
  chatStore.deleteSession(id)
}
</script>

<style scoped>
.session-sidebar {
  width: 220px;
  background: var(--color-surface);
  border-right: 1px solid var(--color-border-light);
  display: flex;
  flex-direction: column;
  flex-shrink: 0;
}

.sidebar-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 14px 14px 12px;
  border-bottom: 1px solid var(--color-border-light);
}

.sidebar-title {
  font-size: 11px;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: .08em;
  color: var(--color-text-muted);
}

.btn-new {
  width: 28px;
  height: 28px;
  border-radius: var(--radius-md);
  background: var(--color-primary-bg);
  color: var(--color-primary);
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all var(--transition);
}
.btn-new:hover {
  background: var(--color-primary);
  color: #fff;
  box-shadow: var(--shadow-primary);
}

.session-list {
  flex: 1;
  overflow-y: auto;
  padding: 8px;
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.session-item {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 10px;
  border-radius: var(--radius-md);
  cursor: pointer;
  transition: all var(--transition);
  position: relative;
}
.session-item:hover {
  background: var(--color-surface-hover);
}
.session-item:hover .btn-delete {
  opacity: 1;
}
.session-item.active {
  background: var(--color-primary-bg);
}
.session-item.active .session-title {
  color: var(--color-primary);
  font-weight: 600;
}
.session-item.active .session-icon {
  color: var(--color-primary);
}

.session-icon {
  font-size: 15px;
  color: var(--color-text-muted);
  flex-shrink: 0;
  transition: color var(--transition);
}

.session-info {
  flex: 1;
  min-width: 0;
}

.session-title {
  font-size: 13px;
  font-weight: 500;
  color: var(--color-text);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  line-height: 1.3;
}

.session-meta {
  font-size: 11px;
  color: var(--color-text-muted);
  margin-top: 2px;
}

.btn-delete {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 22px;
  height: 22px;
  border-radius: var(--radius-sm);
  background: transparent;
  color: var(--color-text-muted);
  flex-shrink: 0;
  opacity: 0;
  transition: all var(--transition);
}
.btn-delete:hover {
  background: var(--color-danger-bg);
  color: var(--color-danger);
}

.empty-hint {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 10px;
  padding: var(--space-xl) var(--space-md);
  color: var(--color-text-muted);
  font-size: 12px;
  text-align: center;
}
.empty-icon {
  opacity: 0.4;
}
</style>
