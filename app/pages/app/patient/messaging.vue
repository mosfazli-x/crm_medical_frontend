<template>
  <div class="app-rise">
    <!-- Reader -->
    <template v-if="selected">
      <div class="pm-top">
        <button type="button" class="app-iconbtn" aria-label="بازگشت" @click="selected = null">
          <Icon name="lucide:arrow-right" size="20" />
        </button>
        <span class="pm-top__label">متن پیام</span>
        <button type="button" class="app-iconbtn" aria-label="حذف" @click="remove(selected)">
          <Icon name="lucide:trash-2" size="16" />
        </button>
      </div>
      <article class="app-card app-pad pm-reader app-mt-16">
        <h2 class="pm-reader__subject">{{ selected.subject || 'بدون موضوع' }}</h2>
        <div class="pm-reader__meta">
          <span class="pm-reader__who">{{ counterpart(selected) }}</span>
          <span class="pm-reader__time">{{ formatFull(selected.createdAt) }}</span>
        </div>
        <div class="pm-reader__body">{{ selected.body }}</div>
      </article>
      <button type="button" class="app-btn app-btn--primary app-mt-16" @click="reply(selected)">
        <Icon name="lucide:reply" size="16" /> پاسخ
      </button>
    </template>

    <!-- List -->
    <template v-else>
      <div class="pm-top">
        <div class="app-seg pm-tabs">
          <button type="button" class="app-seg__btn" :class="{ active: tab === 'inbox' }" @click="setTab('inbox')">
            دریافتی
            <span v-if="unread" class="pm-badge">{{ pn(unread) }}</span>
          </button>
          <button type="button" class="app-seg__btn" :class="{ active: tab === 'sent' }" @click="setTab('sent')">
            ارسالی
          </button>
        </div>
        <button type="button" class="app-iconbtn" aria-label="پیام جدید" @click="openCompose">
          <Icon name="lucide:plus" size="20" />
        </button>
      </div>

      <div v-if="loading" class="app-list app-mt-16" aria-busy="true">
        <div v-for="i in 5" :key="i" class="app-skel" style="height: 76px;" />
      </div>

      <AppEmpty v-else-if="!messages.length" icon="lucide:mail" :text="tab === 'inbox' ? 'پیامی ندارید' : 'پیامی ارسال نکرده‌اید'" />

      <div v-else class="app-list app-mt-16">
        <button v-for="m in messages" :key="m.id" type="button" class="app-row pm-row" @click="openMessage(m)">
          <span class="app-row__body">
            <span class="pm-row__top">
              <span class="app-row__title">{{ counterpart(m) }}</span>
              <span class="pm-row__time">{{ listTime(m.createdAt) }}</span>
            </span>
            <span class="pm-row__subject">{{ m.subject || 'بدون موضوع' }}</span>
            <span class="app-row__sub">{{ preview(m.body) }}</span>
          </span>
          <span v-if="tab === 'inbox' && !m.isRead" class="pm-dot" aria-hidden="true" />
        </button>
      </div>
    </template>

    <!-- Compose -->
    <AppSheet v-model="composeOpen" title="پیام جدید" subtitle="ارسال به کادر درمان">
      <div class="pm-form">
        <AppField label="پزشک" required>
          <select v-model="form.doctor_id" class="pm-input">
            <option :value="null" disabled>انتخاب پزشک…</option>
            <option v-for="d in doctors" :key="d.id" :value="d.id">{{ d.fullName }}</option>
          </select>
        </AppField>
        <AppField label="موضوع" required>
          <input v-model="form.subject" class="pm-input" type="text" placeholder="موضوع پیام">
        </AppField>
        <AppField label="متن پیام" required>
          <textarea v-model="form.body" class="pm-textarea" rows="5" placeholder="متن پیام…" />
        </AppField>
      </div>
      <template #footer>
        <button type="button" class="app-btn app-btn--ghost" @click="composeOpen = false">انصراف</button>
        <button type="button" class="app-btn app-btn--primary" :disabled="sending" @click="send">
          <Icon v-if="sending" name="lucide:loader-2" size="16" class="app-spin" /> ارسال
        </button>
      </template>
    </AppSheet>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import moment from 'moment-jalaali'

definePageMeta({ layout: 'app', appTitle: 'پیام‌ها', appSubtitle: 'گفتگو با کادر درمان' })

interface MessageRow {
  id: string
  senderId: string
  senderFullName?: string | null
  receiverId?: string | null
  receiverFullName?: string | null
  subject?: string | null
  body: string
  isRead: boolean
  createdAt: string
}
interface Doctor { id: string; fullName: string; specialty?: string | null }

const { apiFetch } = useApi()
const { $toast } = useNuxtApp()
const { pn } = useLang()

const tab = ref<'inbox' | 'sent'>('inbox')
const messages = ref<MessageRow[]>([])
const loading = ref(false)
const unread = ref(0)
const selected = ref<MessageRow | null>(null)

const doctors = ref<Doctor[]>([])
const composeOpen = ref(false)
const sending = ref(false)
const form = ref<{ doctor_id: string | null; subject: string; body: string }>({ doctor_id: null, subject: '', body: '' })

const counterpart = (m: MessageRow) =>
  tab.value === 'sent' ? (m.receiverFullName || 'پزشک') : (m.senderFullName || 'پزشک')

function listTime(value?: string | null): string {
  if (!value) return '—'
  const d = new Date(value)
  if (Number.isNaN(d.getTime())) return '—'
  return pn(moment(d).format('jMM/jDD HH:mm'))
}
function formatFull(value?: string | null): string {
  if (!value) return '—'
  const d = new Date(value)
  if (Number.isNaN(d.getTime())) return '—'
  return pn(moment(d).format('jDD jMMMM jYYYY HH:mm'))
}
const preview = (body: string) => {
  const t = (body || '').replace(/\s+/g, ' ').trim()
  return t.length > 110 ? `${t.slice(0, 110)}…` : t
}

async function load() {
  loading.value = true
  try {
    const endpoint = tab.value === 'inbox' ? '/api/messaging/inbox' : '/api/messaging/sent'
    const res = await apiFetch<{ success: boolean; data: MessageRow[] }>(endpoint)
    messages.value = res?.success ? (res.data || []) : []
  } catch {
    messages.value = []
    $toast.error('دریافت پیام‌ها ناموفق بود')
  } finally {
    loading.value = false
  }
  void loadUnread()
}

async function loadUnread() {
  try {
    const res = await apiFetch<{ success: boolean; data: number }>('/api/messaging/unread-count')
    unread.value = res?.success ? (res.data || 0) : 0
  } catch {
    unread.value = 0
  }
}

function setTab(next: 'inbox' | 'sent') {
  if (tab.value === next) return
  tab.value = next
  selected.value = null
  void load()
}

async function openMessage(m: MessageRow) {
  selected.value = m
  if (tab.value === 'inbox' && !m.isRead) {
    m.isRead = true
    unread.value = Math.max(0, unread.value - 1)
    try {
      await apiFetch(`/api/messaging/${m.id}/read`, { method: 'PATCH' })
    } catch {
      /* ignore */
    }
  }
}

async function remove(m: MessageRow) {
  if (!window.confirm('این پیام حذف شود؟')) return
  try {
    const res = await apiFetch<{ success: boolean }>(`/api/messaging/${m.id}`, { method: 'DELETE' })
    if (res?.success) {
      messages.value = messages.value.filter((x) => x.id !== m.id)
      if (selected.value?.id === m.id) selected.value = null
      $toast.success('حذف شد')
    }
  } catch {
    $toast.error('حذف ناموفق بود')
  }
}

function openCompose() {
  form.value = { doctor_id: doctors.value.length === 1 ? doctors.value[0]!.id : null, subject: '', body: '' }
  composeOpen.value = true
}

function reply(m: MessageRow) {
  const subject = m.subject?.trim()
  openCompose()
  form.value.subject = subject ? (/^re:/i.test(subject) ? subject : `Re: ${subject}`) : ''
  const doctorId = tab.value === 'inbox' ? m.senderId : m.receiverId
  if (doctorId) form.value.doctor_id = doctorId
  form.value.body = `\n\n———\n${m.body}`
}

async function send() {
  if (!form.value.doctor_id || !form.value.subject.trim() || !form.value.body.trim()) {
    $toast.error('پزشک، موضوع و متن الزامی است')
    return
  }
  sending.value = true
  try {
    const res = await apiFetch<{ success: boolean }>('/api/messaging/send', {
      method: 'POST',
      body: {
        receiver_id: form.value.doctor_id,
        subject: form.value.subject.trim(),
        body: form.value.body.trim(),
      },
    })
    if (res?.success) {
      $toast.success('پیام ارسال شد')
      composeOpen.value = false
      setTab('sent')
    }
  } catch (err) {
    const e = err as { data?: { error?: string } }
    $toast.error(e.data?.error || 'ارسال ناموفق بود')
  } finally {
    sending.value = false
  }
}

onMounted(async () => {
  await load()
  try {
    const res = await apiFetch<{ success: boolean; data: Doctor[] }>('/api/patient/doctors')
    doctors.value = res?.success ? (res.data || []) : []
  } catch {
    doctors.value = []
  }
})
</script>

<style scoped>
.pm-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}

.pm-top__label {
  flex: 1 1 auto;
  font-size: 14px;
  font-weight: 700;
  color: var(--app-text);
}

.pm-tabs {
  flex: 0 1 auto;
}

.pm-badge {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 17px;
  height: 17px;
  margin-inline-start: 5px;
  padding: 0 4px;
  border-radius: 999px;
  background: var(--app-brand);
  color: #fff;
  font-size: 10px;
  font-weight: 800;
}

.pm-row {
  width: 100%;
  text-align: start;
  cursor: pointer;
}

.pm-row__top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.pm-row__time {
  font-size: 11px;
  color: var(--app-muted);
}

.pm-row__subject {
  display: block;
  margin-top: 2px;
  font-size: 12.5px;
  font-weight: 600;
  color: var(--app-text-2);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.pm-dot {
  flex: 0 0 auto;
  width: 9px;
  height: 9px;
  border-radius: 50%;
  background: var(--app-brand);
}

.pm-reader__subject {
  margin: 0;
  font-size: 17px;
  font-weight: 800;
  color: var(--app-text);
}

.pm-reader__meta {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-top: 8px;
  padding-bottom: 12px;
  border-bottom: 1px solid var(--app-border);
  font-size: 12px;
  color: var(--app-muted);
}

.pm-reader__body {
  margin-top: 14px;
  font-size: 14.5px;
  line-height: 1.9;
  color: var(--app-text);
  white-space: pre-wrap;
  word-break: break-word;
}

.pm-form {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.pm-input,
.pm-textarea {
  width: 100%;
  padding: 11px 12px;
  border-radius: 12px;
  border: 1px solid var(--app-border);
  background: var(--app-surface);
  color: var(--app-text);
  font-family: inherit;
  font-size: 14px;
  outline: none;
}

.pm-textarea {
  line-height: 1.7;
  resize: vertical;
}

.pm-input:focus,
.pm-textarea:focus {
  border-color: var(--app-brand);
  box-shadow: 0 0 0 3px var(--app-brand-soft);
}
</style>
