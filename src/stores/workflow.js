// frontend/src/stores/workflow.js
// 工作流模块状态：模板选择、节点执行状态、人工审核、结果
// Phase 3: currentThreadId 持久化到 sessionStorage
import { defineStore } from 'pinia'
import { ref, reactive, watch } from 'vue'
import { fetchStream } from '@/utils/http.js'
import http from '@/utils/http.js'
import { useAppStore } from './app.js'

const SESSION_KEY = 'wf_thread_id'

export const useWorkflowStore = defineStore('workflow', () => {
  const appStore = useAppStore()

  // ── 模板列表（默认值保证始终可见）────────────────────────
  const templates = ref([
    {
      id: 'weekly_report', title: '周报生成', icon: 'DataAnalysis',
      desc: '输入本周工作要点，自动提炼亮点、识别风险，生成规范周报',
      inputLabel: '本周工作要点', inputPlaceholder: '请简单描述本周完成的主要工作，一条一行...',
      extraField: { key: 'dept', label: '部门名称', placeholder: '如：前端研发组' },
      nodes: [
        { id: 'extract_highlights', label: '提炼工作亮点' },
        { id: 'identify_risks',     label: '识别风险阻塞' },
        { id: 'human_review',       label: '人工审核', isHuman: true },
        { id: 'generate_report',    label: '生成周报' },
      ],
      resultKey: 'report',
    },
    {
      id: 'meeting_minutes', title: '会议纪要', icon: 'Document',
      desc: '粘贴会议原始记录，自动提取结论和 Action Items，生成正式纪要',
      inputLabel: '会议原始记录', inputPlaceholder: '粘贴会议记录，包括讨论内容、发言摘要等...',
      extraField: { key: 'meetingTitle', label: '会议名称', placeholder: '如：产品周会 2024-03' },
      nodes: [
        { id: 'extract_attendees',   label: '提取参会人与议题' },
        { id: 'extract_conclusions', label: '提取会议结论' },
        { id: 'extract_actions',     label: '整理 Action Items' },
        { id: 'human_review',        label: '人工审核', isHuman: true },
        { id: 'generate_minutes',    label: '生成纪要' },
      ],
      resultKey: 'minutes',
    },
    {
      id: 'email_polish', title: '邮件润色', icon: 'Message',
      desc: '输入邮件草稿，AI 分析语气和问题，润色成正式邮件',
      inputLabel: '邮件草稿', inputPlaceholder: '粘贴你的邮件草稿...',
      extraField: { key: 'recipient', label: '收件人/场景', placeholder: '如：客户、上级、合作方' },
      nodes: [
        { id: 'analyze_intent', label: '分析写作意图' },
        { id: 'check_issues',   label: '检查问题' },
        { id: 'human_review',   label: '人工审核', isHuman: true },
        { id: 'polish_email',   label: '生成润色版本' },
      ],
      resultKey: 'polished',
    },
    {
      id: 'prd_skeleton', title: 'PRD 骨架', icon: 'Tickets',
      desc: '输入需求描述，自动提取功能点和约束，生成结构化 PRD 文档',
      inputLabel: '需求描述', inputPlaceholder: '用自然语言描述你的产品需求...',
      nodes: [
        { id: 'extract_features',     label: '提取功能点' },
        { id: 'identify_constraints', label: '识别约束条件' },
        { id: 'human_review',         label: '人工审核', isHuman: true },
        { id: 'generate_prd',         label: '生成 PRD' },
      ],
      resultKey: 'prd',
    },
  ])

  async function loadTemplates() {
    try {
      const data = await http.get('/workflow/templates')
      if (data.templates?.length) templates.value = data.templates
    } catch {}
  }

  // ── 当前工作流运行状态 ─────────────────────────────────────
  const selectedTemplate = ref('')
  const nodeStates  = reactive({})
  const nodeOutputs = reactive({})
  const running  = ref(false)
  const paused   = ref(false)
  const currentThreadId = ref(sessionStorage.getItem(SESSION_KEY) || '')
  const intermediates = ref([])
  const result   = ref('')
  const streamBuffer = ref('')

  // threadId 变化时同步到 sessionStorage
  watch(currentThreadId, (val) => {
    if (val) {
      sessionStorage.setItem(SESSION_KEY, val)
    } else {
      sessionStorage.removeItem(SESSION_KEY)
    }
  })

  // ── 重置状态 ────────────────────────────────────────────────
  function reset() {
    const templateMeta = templates.value.find(t => t.id === selectedTemplate.value)
    if (templateMeta) {
      templateMeta.nodes.forEach(n => {
        nodeStates[n.id]  = 'idle'
        nodeOutputs[n.id] = ''
      })
    }
    running.value       = false
    paused.value        = false
    // 不重置 currentThreadId（跨刷新保持）
    intermediates.value = []
    result.value        = ''
    streamBuffer.value  = ''
  }

  function selectTemplate(id) {
    selectedTemplate.value = id
    reset()
  }

  // ── 启动工作流 ─────────────────────────────────────────────
  async function startWorkflow(input) {
    if (running.value) return
    running.value = true
    reset()

    await fetchStream(
      '/api/workflow/start/stream',
      { workflowId: selectedTemplate.value, input },
      {
        onEvent: (event, data) => {
          if (event === 'start') {
            currentThreadId.value = data.threadId
          }

          if (event === 'node_start') {
            nodeStates[data.nodeId] = 'running'
          }

          if (event === 'node_done') {
            nodeStates[data.nodeId] = 'done'
            if (data.preview) nodeOutputs[data.nodeId] = data.preview
          }

          if (event === 'paused') {
            currentThreadId.value   = data.threadId
            intermediates.value     = data.intermediates || []
            paused.value            = true
            running.value           = false
            nodeStates['human_review'] = 'waiting'
          }

          if (event === 'completed') {
            result.value  = data.result
            running.value = false
          }
        },
        onDone: () => {
          running.value = false
        },
        onError: (err) => {
          running.value = false
          appStore.toast.error(err.message || '工作流执行失败')
        },
      }
    )
  }

  // ── 恢复工作流 ─────────────────────────────────────────────
  async function resumeWorkflow(feedback = '') {
    if (!currentThreadId.value || running.value) return
    running.value = true
    paused.value  = false
    nodeStates['human_review'] = 'done'
    streamBuffer.value = ''

    await fetchStream(
      '/api/workflow/resume/stream',
      { threadId: currentThreadId.value, feedback },
      {
        onToken: (token) => {
          streamBuffer.value += token
        },
        onEvent: (event, data) => {
          if (event === 'node_start') {
            nodeStates[data.nodeId] = 'running'
          }
          if (event === 'node_done') {
            nodeStates[data.nodeId] = 'done'
          }
          if (event === 'completed') {
            result.value       = data.result || streamBuffer.value
            streamBuffer.value = ''
            running.value      = false
            currentThreadId.value = ''  // 完成，清除 sessionStorage
          }
        },
        onDone: () => {
          if (streamBuffer.value && !result.value) {
            result.value = streamBuffer.value
          }
          running.value = false
        },
        onError: (err) => {
          running.value = false
          appStore.toast.error(err.message || '恢复失败')
        },
      }
    )
  }

  return {
    templates, selectedTemplate,
    nodeStates, nodeOutputs, running, paused,
    currentThreadId, intermediates, result, streamBuffer,
    loadTemplates, selectTemplate, startWorkflow, resumeWorkflow, reset,
  }
})
