<!-- frontend/src/components/chat/ProfilePanel.vue -->
<!-- 用户画像面板：展示 AI 从对话中学到的用户信息 -->
<template>
  <div class="profile-panel">
    <div class="panel-header">
      <span class="panel-title">用户画像</span>
      <button class="btn-icon" @click="chatStore.loadProfile()" title="刷新">
        <el-icon><Refresh /></el-icon>
      </button>
    </div>

    <div class="panel-body">
      <!-- 画像为空时的提示 -->
      <div v-if="isEmpty" class="empty-state">
        <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" class="empty-icon">
          <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/>
          <circle cx="12" cy="7" r="4"/>
        </svg>
        <div class="empty-text">多聊几句，AI 会自动记住你的偏好和背景</div>
      </div>

      <!-- 画像内容 -->
      <div v-else class="profile-items">
        <ProfileItem v-if="p.name"        label="姓名"     :value="p.name"       icon="User" />
        <ProfileItem v-if="p.dept"        label="部门"     :value="p.dept"       icon="OfficeBuilding" />
        <ProfileItem v-if="p.techLevel"   label="技术水平" :value="p.techLevel"  icon="Star" />
        <ProfileItem v-if="p.currentGoal" label="当前目标" :value="p.currentGoal" icon="Aim" />

        <div v-if="p.primaryStack?.length" class="profile-section">
          <div class="section-header">
            <el-icon class="section-icon"><Monitor /></el-icon>
            <span>技术栈</span>
          </div>
          <div class="section-tags">
            <span v-for="s in p.primaryStack" :key="s" class="tag tag-primary">{{ s }}</span>
          </div>
        </div>

        <div class="profile-section" v-if="p.prefersShort || p.prefersCode">
          <div class="section-header">
            <el-icon class="section-icon"><Setting /></el-icon>
            <span>偏好设置</span>
          </div>
          <div class="section-tags">
            <span v-if="p.prefersShort" class="tag tag-info">简短回答</span>
            <span v-if="p.prefersCode"  class="tag tag-success">代码示例</span>
          </div>
        </div>
      </div>

      <!-- 清除画像按钮 -->
      <button v-if="!isEmpty" class="btn-clear" @click="clearProfile">
        <el-icon><Delete /></el-icon>
        <span>清除记忆</span>
      </button>
    </div>
  </div>
</template>

<script setup>
import { computed, h } from 'vue'
import { useChatStore } from '@/stores/chat.js'

const chatStore = useChatStore()
const p = computed(() => chatStore.profile)

const isEmpty = computed(() => {
  const profile = p.value
  if (!profile) return true
  return !profile.name && !profile.dept && !profile.techLevel &&
         !profile.currentGoal && !profile.primaryStack?.length &&
         !profile.prefersShort && !profile.prefersCode
})

function clearProfile() {
  chatStore.profile = {}
}

// ProfileItem 作为内联组件
const ProfileItem = {
  props: ['label', 'value', 'icon'],
  setup(props) {
    return () => (
      h('div', { class: 'profile-item' }, [
        h('div', { class: 'item-header' }, [
          h('el-icon', { class: 'item-icon' }, () => h(props.icon)),
          h('span', { class: 'item-label' }, props.label),
        ]),
        h('div', { class: 'item-value' }, props.value),
      ])
    )
  },
}
</script>

<style scoped>
.profile-panel {
  width: 220px;
  background: var(--color-surface);
  border-left: 1px solid var(--color-border-light);
  display: flex;
  flex-direction: column;
  flex-shrink: 0;
}

.panel-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 14px 14px 12px;
  border-bottom: 1px solid var(--color-border-light);
}

.panel-title {
  font-size: 11px;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: .08em;
  color: var(--color-text-muted);
}

.btn-icon {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  border-radius: var(--radius-md);
  background: transparent;
  border: none;
  color: var(--color-text-muted);
  cursor: pointer;
  transition: all var(--transition);
}
.btn-icon:hover {
  background: var(--color-surface-hover);
  color: var(--color-primary);
}

.panel-body {
  flex: 1;
  padding: var(--space-md);
  display: flex;
  flex-direction: column;
  gap: var(--space-md);
  overflow-y: auto;
}

.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--space-md);
  padding: var(--space-xl) 0;
  color: var(--color-text-muted);
}
.empty-icon { opacity: 0.4; }
.empty-text {
  font-size: 12px;
  line-height: 1.6;
  text-align: center;
  max-width: 160px;
}

.profile-items {
  display: flex;
  flex-direction: column;
  gap: var(--space-md);
}

.profile-item {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.item-header {
  display: flex;
  align-items: center;
  gap: 6px;
}

.item-icon {
  font-size: 13px;
  color: var(--color-text-muted);
}

.item-label {
  font-size: 10px;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: .06em;
  color: var(--color-text-muted);
}

.item-value {
  font-size: 13px;
  color: var(--color-text);
  font-weight: 500;
  padding-left: 19px;
  line-height: 1.4;
}

.profile-section {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.section-header {
  display: flex;
  align-items: center;
  gap: 6px;
}

.section-icon {
  font-size: 13px;
  color: var(--color-text-muted);
}

.section-header span {
  font-size: 10px;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: .06em;
  color: var(--color-text-muted);
}

.section-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  padding-left: 19px;
}

.btn-clear {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  margin-top: auto;
  padding: 9px 0;
  width: 100%;
  background: transparent;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  color: var(--color-text-muted);
  font-size: 12px;
  font-weight: 500;
  cursor: pointer;
  transition: all var(--transition);
}
.btn-clear:hover {
  border-color: var(--color-danger);
  color: var(--color-danger);
  background: var(--color-danger-bg);
}
</style>
