<!-- frontend/src/views/ErpView.vue -->
<template>
  <div class="erp-view">
    <aside class="erp-sidebar">
      <div class="type-tabs">
        <button class="type-tab" :class="{ active: erpStore.formType === 'expense' }" @click="switchType('expense')" :disabled="erpStore.approving"><el-icon><Coin /></el-icon> 报销申请</button>
        <button class="type-tab" :class="{ active: erpStore.formType === 'leave' }" @click="switchType('leave')" :disabled="erpStore.approving"><el-icon><Calendar /></el-icon> 请假申请</button>
      </div>
      <div class="sidebar-scroll">
        <SmartFormParser @submit="startApproval" />
      </div>
      <div class="record-section">
        <div class="record-header" @click="showRecords = !showRecords">
          <span><el-icon><List /></el-icon> 申请记录 ({{ erpStore.applications.length }})</span>
          <el-icon><component :is="showRecords ? 'ArrowUp' : 'ArrowDown'" /></el-icon>
        </div>
        <div v-if="showRecords" class="record-list">
          <div v-if="!erpStore.applications.length" class="record-empty">暂无申请记录</div>
          <div v-for="app in erpStore.applications" :key="app.id" class="record-item">
            <div class="record-top">
              <el-icon class="record-type"><component :is="app.formType === 'expense' ? 'Coin' : 'Calendar'" /></el-icon>
              <span class="record-id">{{ app.id }}</span>
              <span class="record-status" :class="app.status">{{ statusLabel(app.status) }}</span>
            </div>
            <div class="record-desc">{{ app.reason || (app.formType === 'leave' ? `请假 ${app.days} 天` : '') }}</div>
            <div class="record-meta">{{ app.formType === 'expense' ? `¥${app.amount}` : `${app.days}天` }} · {{ formatTime(app.createdAt) }}</div>
          </div>
        </div>
      </div>
    </aside>

    <main class="erp-main">
      <div v-if="!erpStore.approving && !erpStore.approvalMessages.length && !erpStore.finalResult" class="main-empty">
        <div class="empty-illustration">
          <svg class="empty-svg" viewBox="0 0 120 120" fill="none">
            <circle cx="60" cy="60" r="50" fill="#EEF2FF" stroke="#C7D2FE" stroke-width="2"/>
            <rect x="30" y="35" width="60" height="50" rx="6" fill="#6366F1" opacity="0.15" stroke="#6366F1" stroke-width="1.5"/>
            <rect x="38" y="43" width="30" height="4" rx="2" fill="#6366F1" opacity="0.7"/>
            <rect x="38" y="51" width="44" height="4" rx="2" fill="#818CF8" opacity="0.6"/>
            <rect x="38" y="59" width="20" height="4" rx="2" fill="#A5B4FC" opacity="0.5"/>
            <rect x="38" y="67" width="35" height="4" rx="2" fill="#818CF8" opacity="0.6"/>
            <circle cx="78" cy="55" r="8" fill="#6366F1" opacity="0.8"/>
            <path d="M75 55 L77 57 L81 53" stroke="white" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
          </svg>
        </div>
        <div class="empty-title">ERP 智能报销与请假</div>
        <div class="empty-desc">在左侧用自然语言描述，AI 自动填表后提交，多个 Agent 模拟真实审批流程</div>
        <div class="feature-list">
          <div class="feature-item"><el-icon><EditPen /></el-icon> 自然语言填单，告别繁琐表格</div>
          <div class="feature-item"><el-icon><Cpu /></el-icon> 多 Agent 模拟真实审批对话</div>
          <div class="feature-item"><el-icon><Warning /></el-icon> 自动检测不合规费用</div>
        </div>
      </div>
      <div v-else class="approval-area">
        <div class="app-summary">
          <span class="app-type">
            <el-icon><component :is="erpStore.formType === 'expense' ? 'Coin' : 'Calendar'" /></el-icon>
            {{ erpStore.formType === 'expense' ? '报销申请' : '请假申请' }}
          </span>
          <span v-if="erpStore.formType === 'expense' && erpStore.parsedForm">{{ erpStore.parsedForm.reason }} · ¥{{ erpStore.parsedForm.totalAmount }}</span>
          <span v-if="erpStore.formType === 'leave' && erpStore.parsedForm">{{ erpStore.parsedForm.reason }} · {{ erpStore.parsedForm.workdays }} 个工作日</span>
          <span class="app-id">{{ erpStore.currentAppId }}</span>
        </div>
        <ApprovalTimeline class="timeline-area" />
        <div v-if="erpStore.finalResult" class="done-actions">
          <button class="btn btn-ghost" @click="erpStore.reset()">开始新申请</button>
        </div>
      </div>
    </main>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useErpStore } from '@/stores/erp.js'
import SmartFormParser from '@/components/erp/SmartFormParser.vue'
import ApprovalTimeline from '@/components/erp/ApprovalTimeline.vue'

const erpStore    = useErpStore()
const showRecords = ref(false)

function switchType(type) { erpStore.formType = type; erpStore.reset() }
async function startApproval() { await erpStore.submitApproval('申请人') }
function statusLabel(s) { return { pending: '审批中', approved: '已通过', rejected: '已驳回' }[s] || s }
function formatTime(iso) {
  if (!iso) return ''
  const d = new Date(iso)
  return `${d.getMonth()+1}/${d.getDate()} ${d.getHours()}:${String(d.getMinutes()).padStart(2,'0')}`
}
onMounted(() => erpStore.loadApplications())
</script>

<style scoped>
.erp-view { display:flex; height:100%; overflow:hidden; background:var(--color-bg); }
.erp-sidebar { width:360px; flex-shrink:0; background:var(--color-surface); border-right:1px solid var(--color-border); display:flex; flex-direction:column; overflow:hidden; }
.type-tabs { display:flex; border-bottom:1px solid var(--color-border); flex-shrink:0; }
.type-tab { display:inline-flex; align-items:center; justify-content:center; gap:5px; flex:1; padding:13px; background:transparent; border:none; font-size:13px; font-weight:600; color:var(--color-text-sub); cursor:pointer; transition:all var(--transition); border-bottom:2px solid transparent; }
.type-tab .el-icon { font-size:15px; }
.type-tab:hover { color:var(--color-text); background:var(--color-bg); }
.type-tab.active { color:var(--color-primary); border-bottom-color:var(--color-primary); }
.type-tab:disabled { opacity:.5; cursor:not-allowed; }
.sidebar-scroll { flex:1; overflow-y:auto; padding:var(--space-lg); }
.record-section { border-top:1px solid var(--color-border); flex-shrink:0; }
.record-header { display:flex; align-items:center; justify-content:space-between; padding:13px 16px; font-size:12px; font-weight:600; color:var(--color-text-sub); cursor:pointer; transition:background var(--transition); }
.record-header:hover { background:var(--color-border-light); }
.record-list { max-height:200px; overflow-y:auto; }
.record-empty { padding:12px 16px; font-size:12px; color:var(--color-text-muted); text-align:center; }
.record-item { padding:10px 16px; border-bottom:1px solid var(--color-border-light); }
.record-top { display:flex; align-items:center; gap:6px; margin-bottom:3px; }
.record-type { font-size:14px; color:var(--color-text-sub); }
.record-id   { font-size:10px; color:var(--color-text-muted); font-family:var(--font-mono); flex:1; }
.record-status { font-size:10px; font-weight:600; padding:2px 8px; border-radius:var(--radius-full); }
.record-status.pending  { background:#dbeafe; color:#1d4ed8; }
.record-status.approved { background:#dcfce7; color:#166534; }
.record-status.rejected { background:#fee2e2; color:#991b1b; }
.record-desc { font-size:12px; color:var(--color-text); margin-bottom:2px; }
.record-meta { font-size:10px; color:var(--color-text-muted); }
.erp-main { flex:1; overflow:hidden; display:flex; flex-direction:column; }
.main-empty { flex:1; display:flex; flex-direction:column; align-items:center; justify-content:center; gap:12px; color:var(--color-text-muted); text-align:center; padding:var(--space-2xl); }
.empty-illustration { margin-bottom: 8px; }
.empty-svg { width: 100px; height: 100px; }
.empty-title { font-size:18px; font-weight:700; color:var(--color-text); }
.empty-desc { font-size:13px; max-width:360px; line-height:1.7; }
.feature-list { display:flex; flex-direction:column; gap:8px; margin-top:8px; text-align:left; }
.feature-item { display:flex; align-items:center; gap:8px; font-size:13px; color:var(--color-text-sub); }
.feature-item .el-icon { color:var(--color-primary); flex-shrink:0; }
.approval-area { flex:1; display:flex; flex-direction:column; overflow:hidden; }
.app-summary { display:flex; align-items:center; gap:var(--space-md); padding:11px var(--space-xl); background:var(--color-surface); border-bottom:1px solid var(--color-border); font-size:13px; color:var(--color-text-sub); flex-shrink:0; }
.app-type { display:inline-flex; align-items:center; gap:4px; font-weight:700; color:var(--color-text); }
.app-id   { font-size:11px; font-family:var(--font-mono); margin-left:auto; color:var(--color-text-muted); }
.timeline-area { flex:1; overflow:hidden; }
.done-actions { padding:var(--space-md) var(--space-xl); border-top:1px solid var(--color-border); display:flex; justify-content:flex-end; background:var(--color-surface); flex-shrink:0; }
</style>
