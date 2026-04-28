<!-- frontend/src/views/ChatView.vue -->
<!-- 对话页面：三栏布局 = 会话列表 | 消息区 | 用户画像 -->
<template>
  <div class="chat-view">
    <!-- 左：会话列表 -->
    <SessionSidebar />

    <!-- 中：消息区域 -->
    <div class="chat-main">
      <!-- 角色选择器 -->
      <RoleSelector />

      <!-- 消息列表 -->
      <div class="message-list" ref="listEl">
        <!-- 空状态 -->
        <div v-if="!chatStore.messages.length" class="empty-state">
          <div class="empty-illustration">
            <svg class="empty-svg" viewBox="0 0 120 120" fill="none" xmlns="http://www.w3.org/2000/svg">
              <circle cx="60" cy="60" r="50" fill="#EEF2FF" stroke="#C7D2FE" stroke-width="2"/>
              <path d="M40 55 Q60 35 80 55 Q60 75 40 55Z" fill="#6366F1" opacity="0.3"/>
              <circle cx="48" cy="52" r="4" fill="#4F46E5"/>
              <circle cx="60" cy="46" r="4" fill="#4F46E5"/>
              <circle cx="72" cy="52" r="4" fill="#4F46E5"/>
              <path d="M42 68 Q60 80 78 68" stroke="#6366F1" stroke-width="2.5" stroke-linecap="round" fill="none"/>
              <circle cx="35" cy="40" r="8" fill="#E0E7FF"/>
              <circle cx="85" cy="40" r="8" fill="#E0E7FF"/>
              <circle cx="30" cy="80" r="6" fill="#E0E7FF"/>
              <circle cx="90" cy="80" r="6" fill="#E0E7FF"/>
            </svg>
          </div>
          <div class="title">{{ currentRoleLabel }}</div>
          <div class="desc">{{ currentRoleDesc }}</div>
          <!-- 快捷问题 -->
          <div class="quick-questions">
            <button
              v-for="q in quickQuestions"
              :key="q"
              class="quick-btn"
              @click="sendQuick(q)"
            >
              {{ q }}
            </button>
          </div>
        </div>

        <!-- 消息列表 -->
        <MessageBubble
          v-for="msg in chatStore.messages"
          :key="msg.id"
          :message="msg"
        />

        <!-- 底部锚点 -->
        <div ref="bottomEl" />
      </div>

      <!-- 输入区 -->
      <ChatInput />
    </div>

    <!-- 右：用户画像 -->
    <ProfilePanel v-if="showProfile" />

    <!-- 折叠/展开画像按钮 -->
    <button class="profile-toggle" @click="showProfile = !showProfile" :title="showProfile ? '收起画像' : '展开画像'">
      {{ showProfile ? '›' : '‹' }}
    </button>
  </div>
</template>

<script setup>
import { ref, computed, watch, onMounted, nextTick } from 'vue'
import { useChatStore } from '@/stores/chat.js'
import SessionSidebar from '@/components/chat/SessionSidebar.vue'
import RoleSelector from '@/components/chat/RoleSelector.vue'
import MessageBubble from '@/components/chat/MessageBubble.vue'
import ChatInput from '@/components/chat/ChatInput.vue'
import ProfilePanel from '@/components/chat/ProfilePanel.vue'

const chatStore  = useChatStore()
const listEl     = ref(null)
const bottomEl   = ref(null)
const showProfile = ref(true)

const currentRole = computed(() =>
  chatStore.roles.find(r => r.id === chatStore.selectedRole) || { label: '通用助手', desc: '日常问答、通用任务' }
)
const currentRoleLabel = computed(() => currentRole.value.label)
const currentRoleDesc  = computed(() => currentRole.value.desc)

const roleIconMap = { default: 'ChatDotRound', tech: 'Monitor', hr: 'User', legal: 'Document' }
const roleIcon = computed(() => roleIconMap[chatStore.selectedRole] || 'ChatDotRound')

const quickQuestionsMap = {
  default: ['今天有什么需要注意的工作？', '帮我写一个工作汇报开头', '如何提高工作效率？'],
  tech:    ['解释一下 Vue3 的响应式原理', '帮我 review 一下代码', 'React 和 Vue 怎么选？'],
  hr:      ['年假怎么计算？', '试用期最长多久？', '绩效考核流程是怎样的？'],
  legal:   ['劳动合同必须包含哪些内容？', '知识产权归属如何约定？', 'NDA 协议要注意什么？'],
}
const quickQuestions = computed(() => quickQuestionsMap[chatStore.selectedRole] || quickQuestionsMap.default)

function sendQuick(q) {
  chatStore.sendMessage(q)
}

watch(
  () => chatStore.messages.length,
  async () => {
    await nextTick()
    bottomEl.value?.scrollIntoView({ behavior: 'smooth' })
  }
)

watch(
  () => {
    const msgs = chatStore.messages
    return msgs[msgs.length - 1]?.content
  },
  async () => {
    await nextTick()
    if (chatStore.loading) {
      bottomEl.value?.scrollIntoView({ behavior: 'instant' })
    }
  }
)

onMounted(async () => {
  await chatStore.loadSessions()  // 从数据库加载会话列表
  await chatStore.loadRoles()
  await chatStore.loadProfile()
  // 如果没有会话，创建新会话
  if (chatStore.sessions.length === 0) {
    chatStore.newSession()
  } else if (chatStore.currentId) {
    // 刷新后自动加载当前选中会话的历史消息
    chatStore.switchSession(chatStore.currentId)
  }
})
</script>

<style scoped>
.chat-view {
  display: flex;
  height: 100%;
  overflow: hidden;
  background: var(--color-bg);
  position: relative;
}

.chat-main {
  flex: 1;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  min-width: 0;
}

.message-list {
  flex: 1;
  overflow-y: auto;
  padding: var(--space-lg) var(--space-xl);
  display: flex;
  flex-direction: column;
  gap: var(--space-md);
}

/* 空状态 */
.empty-state {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 16px;
  padding: var(--space-2xl);
  color: var(--color-text-muted);
  text-align: center;
}

.empty-illustration {
  margin-bottom: 4px;
}

.empty-svg {
  width: 100px;
  height: 100px;
}

.empty-state .title {
  font-size: var(--text-xl);
  font-weight: 700;
  color: var(--color-text);
}
.empty-state .desc {
  font-size: var(--text-sm);
  color: var(--color-text-sub);
  margin-bottom: 8px;
  max-width: 400px;
  line-height: 1.6;
}

.quick-questions {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  justify-content: center;
  max-width: 600px;
}

.quick-btn {
  padding: 10px 18px;
  background: var(--color-surface);
  border: 1.5px solid var(--color-border);
  border-radius: var(--radius-full);
  font-size: 13px;
  color: var(--color-text-sub);
  cursor: pointer;
  transition: all var(--transition);
  box-shadow: var(--shadow-xs);
  font-weight: 500;
}
.quick-btn:hover {
  border-color: var(--color-primary);
  color: var(--color-primary);
  background: var(--color-primary-bg);
  box-shadow: var(--shadow-sm);
  transform: translateY(-1px);
}

/* 画像折叠按钮 */
.profile-toggle {
  position: absolute;
  right: 0;
  top: 50%;
  transform: translateY(-50%);
  width: 22px;
  height: 52px;
  background: var(--color-surface);
  border: 1px solid var(--color-border-light);
  border-right: none;
  border-radius: var(--radius-sm) 0 0 var(--radius-sm);
  color: var(--color-text-muted);
  font-size: 16px;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 10;
  transition: all var(--transition);
}
.profile-toggle:hover {
  color: var(--color-primary);
  background: var(--color-primary-bg);
}
</style>
