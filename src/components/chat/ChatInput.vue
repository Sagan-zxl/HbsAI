<!-- frontend/src/components/chat/ChatInput.vue -->
<!-- 消息输入框：支持多行、Ctrl+Enter 发送、停止生成 -->
<template>
  <div class="chat-input-area">
    <div class="input-wrapper" :class="{ focused }">
      <textarea
        ref="textareaEl"
        v-model="inputText"
        @focus="focused = true"
        @blur="focused = false"
        @keydown="handleKeydown"
        @input="autoResize"
        placeholder="输入消息... (Enter 发送，Shift+Enter 换行)"
        :disabled="chatStore.loading"
        rows="1"
        class="message-textarea"
      />
      <div class="input-actions">
        <!-- 字数提示 -->
        <span class="char-count" :class="{ warn: inputText.length > 3500 }">
          {{ inputText.length }}/4000
        </span>
        <!-- 停止生成 -->
        <button
          v-if="chatStore.loading"
          class="btn-stop"
          @click="stopGenerate"
        >
          <svg width="10" height="10" viewBox="0 0 12 12" fill="currentColor">
            <rect x="2" y="2" width="8" height="8" rx="2"/>
          </svg>
          停止
        </button>
        <!-- 发送 -->
        <button
          v-else
          class="btn-send"
          @click="send"
          :disabled="!inputText.trim()"
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
            <line x1="22" y1="2" x2="11" y2="13"/>
            <polygon points="22 2 15 22 11 13 2 9 22 2"/>
          </svg>
          发送
        </button>
      </div>
    </div>
    <div class="input-tips">
      <span>Enter 发送 · Shift+Enter 换行</span>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { useChatStore } from '@/stores/chat.js'

const chatStore  = useChatStore()
const inputText  = ref('')
const focused    = ref(false)
const textareaEl = ref(null)

async function send() {
  const text = inputText.value.trim()
  if (!text || chatStore.loading) return
  inputText.value = ''
  resetHeight()
  await chatStore.sendMessage(text)
}

function handleKeydown(e) {
  if (e.key === 'Enter' && !e.shiftKey) {
    e.preventDefault()
    send()
  }
}

function autoResize() {
  const el = textareaEl.value
  if (!el) return
  el.style.height = 'auto'
  el.style.height = Math.min(el.scrollHeight, 130) + 'px'
}

function resetHeight() {
  if (textareaEl.value) {
    textareaEl.value.style.height = 'auto'
  }
}

function stopGenerate() {
  chatStore.loading = false
}
</script>

<style scoped>
.chat-input-area {
  padding: var(--space-md) var(--space-xl);
  background: var(--color-surface);
  border-top: 1px solid var(--color-border-light);
  flex-shrink: 0;
}

.input-wrapper {
  display: flex;
  align-items: flex-end;
  gap: var(--space-sm);
  background: var(--color-bg);
  border: 1.5px solid var(--color-border);
  border-radius: var(--radius-lg);
  padding: 10px 14px;
  transition: all var(--transition);
  box-shadow: var(--shadow-xs);
}
.input-wrapper.focused {
  border-color: var(--color-primary);
  box-shadow: 0 0 0 3px var(--color-primary-wash), var(--shadow-sm);
}

.message-textarea {
  flex: 1;
  background: transparent;
  border: none;
  resize: none;
  font-size: var(--text-sm);
  line-height: 1.7;
  color: var(--color-text);
  min-height: 24px;
  max-height: 130px;
  padding: 0;
  overflow-y: auto;
}
.message-textarea::placeholder { color: var(--color-text-muted); }
.message-textarea:disabled { opacity: .7; cursor: not-allowed; }

.input-actions {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-shrink: 0;
}

.char-count {
  font-size: 11px;
  color: var(--color-text-muted);
  font-weight: 500;
}
.char-count.warn { color: var(--color-warning); }

.btn-send, .btn-stop {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 8px 16px;
  border-radius: var(--radius-md);
  font-size: 13px;
  font-weight: 600;
  transition: all var(--transition);
  border: none;
}

.btn-send {
  background: linear-gradient(135deg, var(--color-primary), var(--color-primary-light));
  color: #fff;
  box-shadow: var(--shadow-primary);
}
.btn-send:hover:not(:disabled) {
  background: var(--color-primary-light);
  box-shadow: 0 6px 20px rgba(36, 56, 156, 0.35);
  transform: translateY(-1px);
}
.btn-send:active:not(:disabled) {
  transform: translateY(0);
}
.btn-send:disabled {
  opacity: .4;
  cursor: not-allowed;
  box-shadow: none;
}

.btn-stop {
  background: var(--color-danger-bg);
  color: var(--color-danger);
  border: 1px solid rgba(186, 26, 26, 0.2);
}
.btn-stop:hover {
  background: #ffc9c6;
}

.input-tips {
  margin-top: 8px;
  font-size: 11px;
  color: var(--color-text-muted);
  text-align: center;
}
</style>
