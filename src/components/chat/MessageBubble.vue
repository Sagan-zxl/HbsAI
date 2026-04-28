<!-- frontend/src/components/chat/MessageBubble.vue -->
<!-- 消息气泡：支持 Markdown 渲染、代码高亮、操作按钮 -->
<template>
  <div class="message-wrap" :class="message.role">
    <!-- 用户消息 -->
    <div v-if="message.role === 'user'" class="user-msg">
      <div class="user-avatar">我</div>
      <div class="bubble user-bubble">
        <span class="bubble-text">{{ message.content }}</span>
      </div>
    </div>

    <!-- AI 消息 -->
    <div v-else class="ai-msg">
      <div class="ai-avatar">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
          <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-1 17.93c-3.95-.49-7-3.85-7-7.93 0-.62.08-1.21.21-1.79L9 15v1c0 1.1.9 2 2 2v1.93zm6.9-2.54c-.26-.81-1-1.39-1.9-1.39h-1v-3c0-.55-.45-1-1-1H8v-2h2c.55 0 1-.45 1-1V7h2c1.1 0 2-.9 2-2v-.41c2.93 1.19 5 4.06 5 7.41 0 2.08-.8 3.97-2.1 5.39z"/>
        </svg>
      </div>
      <div class="ai-content">
        <!-- 消息内容（Markdown 渲染） -->
        <div
          class="bubble ai-bubble markdown-body"
          v-html="renderedContent"
        />

        <!-- 流式输出时的光标 -->
        <span v-if="message.streaming" class="cursor-blink" />
        
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import { marked } from 'marked'
import hljs from 'highlight.js'
import 'highlight.js/styles/github-dark.css'
import { useChatStore } from '@/stores/chat.js'
import { CopyDocument, CaretTop, CaretBottom } from '@element-plus/icons-vue'

const props = defineProps({
  message: { type: Object, required: true },
})

const chatStore = useChatStore()
const copied    = ref(false)
const liked     = ref(false)
const disliked  = ref(false)

// 配置 marked：代码块自动高亮
marked.setOptions({
  highlight(code, lang) {
    if (lang && hljs.getLanguage(lang)) {
      return hljs.highlight(code, { language: lang }).value
    }
    return hljs.highlightAuto(code).value
  },
  breaks: true,
  gfm: true,
})

const renderedContent = computed(() => {
  if (!props.message.content) return ''
  try {
    return marked(props.message.content)
  } catch {
    return props.message.content
  }
})

async function copy() {
  await chatStore.copyMessage(props.message.content)
  copied.value = true
  setTimeout(() => { copied.value = false }, 2000)
}

function like() {
  liked.value = !liked.value
  disliked.value = false
}

function dislike() {
  disliked.value = !disliked.value
  liked.value = false
}
</script>

<style scoped>
.message-wrap { display: flex; flex-direction: column; }

/* ── User Message ── */
.user-msg {
  display: flex;
  align-items: flex-start;
  justify-content: flex-end;
  gap: 12px;
  animation: slideIn 0.2s ease;
}

.user-avatar {
  width: 36px;
  height: 36px;
  border-radius: 50%;
  background: linear-gradient(135deg, var(--color-success), #388e3c);
  color: #fff;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 12px;
  font-weight: 700;
  flex-shrink: 0;
  box-shadow: 0 2px 8px rgba(46, 125, 50, 0.3);
}

.user-bubble {
  background: linear-gradient(135deg, var(--color-primary), var(--color-primary-light));
  color: var(--color-text-invert);
  border-radius: var(--radius-lg) var(--radius-xs) var(--radius-lg) var(--radius-lg);
  padding: 12px 16px;
  max-width: 72%;
  box-shadow: var(--shadow-md);
}

.bubble-text {
  font-size: var(--text-sm);
  line-height: 1.7;
  word-break: break-word;
}

/* ── AI Message ── */
.ai-msg {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  animation: slideIn 0.2s ease;
}

.ai-avatar {
  width: 36px;
  height: 36px;
  border-radius: 50%;
  background: linear-gradient(135deg, var(--color-primary-light), var(--color-primary));
  color: #fff;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  box-shadow: 0 2px 8px rgba(36, 56, 156, 0.3);
}

.ai-content {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.ai-bubble {
  background: var(--color-surface);
  border: 1px solid var(--color-border-light);
  border-radius: var(--radius-xs) var(--radius-lg) var(--radius-lg) var(--radius-lg);
  padding: 14px 18px;
  font-size: var(--text-sm);
  line-height: 1.8;
  word-break: break-word;
  max-width: 78%;
  box-shadow: var(--shadow-sm);
}

/* ── Action Buttons ── */
.msg-actions {
  display: none;
  align-items: center;
  gap: 4px;
  padding-left: 4px;
  margin-top: 2px;
}
.ai-content:hover .msg-actions { display: flex; }

.action-btn {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 5px 10px;
  border-radius: var(--radius-md);
  background: var(--color-surface);
  border: 1px solid var(--color-border-light);
  color: var(--color-text-muted);
  font-size: 12px;
  cursor: pointer;
  transition: all var(--transition);
  white-space: nowrap;
  line-height: 1;
}
.action-btn:hover {
  background: var(--color-surface-hover);
  color: var(--color-text);
  border-color: var(--color-border);
}
.action-btn.active {
  background: var(--color-primary-bg);
  color: var(--color-primary);
  border-color: var(--color-primary);
}
.action-btn .el-icon {
  font-size: 13px;
  flex-shrink: 0;
}

@keyframes slideIn {
  from { opacity: 0; transform: translateY(8px); }
  to   { opacity: 1; transform: none; }
}
</style>

<!-- Markdown 渲染全局样式（非 scoped） -->
<style>
.markdown-body {
  color: var(--color-text);
}
.markdown-body h1, .markdown-body h2, .markdown-body h3 {
  margin: 0.8em 0 0.4em;
  font-weight: 600;
  line-height: 1.4;
  color: var(--color-text);
}
.markdown-body h1 { font-size: 1.35em; }
.markdown-body h2 { font-size: 1.2em; border-bottom: 1px solid var(--color-border-light); padding-bottom: 0.3em; }
.markdown-body h3 { font-size: 1.08em; }
.markdown-body p  { margin: 0.6em 0; }
.markdown-body ul, .markdown-body ol {
  padding-left: 1.4em;
  margin: 0.5em 0;
}
.markdown-body li { margin: 0.3em 0; }
.markdown-body strong { font-weight: 600; color: var(--color-text); }
.markdown-body em { color: var(--color-text-sub); }
.markdown-body a { color: var(--color-primary); }
.markdown-body a:hover { color: var(--color-primary-light); text-decoration: underline; }
.markdown-body table {
  width: 100%;
  border-collapse: collapse;
  margin: 0.75em 0;
  font-size: 13px;
  border-radius: var(--radius-md);
  overflow: hidden;
  border: 1px solid var(--color-border-light);
}
.markdown-body th, .markdown-body td {
  padding: 8px 14px;
  border: 1px solid var(--color-border-light);
  text-align: left;
}
.markdown-body th {
  background: var(--color-surface-container);
  font-weight: 600;
  font-size: 12px;
  text-transform: uppercase;
  letter-spacing: 0.03em;
}
.markdown-body tr:hover td { background: var(--color-surface-hover); }
.markdown-body blockquote {
  border-left: 3px solid var(--color-primary);
  background: var(--color-primary-bg);
  padding: 8px 14px;
  border-radius: 0 var(--radius-md) var(--radius-md) 0;
  color: var(--color-text-sub);
  margin: 0.6em 0;
}
.markdown-body hr {
  border: none;
  border-top: 1px solid var(--color-border-light);
  margin: 1.2em 0;
}
.markdown-body img {
  max-width: 100%;
  border-radius: var(--radius-md);
  margin: 0.5em 0;
}
</style>
