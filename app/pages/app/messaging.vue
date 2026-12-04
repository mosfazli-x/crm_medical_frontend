<template>
  <div class="app-rise">
    <!-- List view -->
    <template v-if="!selected">
      <div class="msg-top">
        <div class="app-seg msg-tabs">
          <button
            type="button"
            class="app-seg__btn"
            :class="{ active: tab === 'inbox' }"
            @click="setTab('inbox')"
          >
            {{ t('messaging.inbox') }}
            <span v-if="unreadTotal" class="msg-badge">{{ pn(unreadTotal) }}</span>
          </button>
          <button
            type="button"
            class="app-seg__btn"
            :class="{ active: tab === 'sent' }"
            @click="setTab('sent')"
          >
            {{ t('messaging.sent') }}
          </button>
        </div>
        <button type="button" class="app-iconbtn" aria-label="پیام جدید" @click="openCompose">
          <Icon name="lucide:plus" size="20" />
        </button>
      </div>

      <div class="app-search app-mt-16">
        <Icon class="app-search__icon" name="lucide:search" size="18" />
        <input
          v-model="query"
          class="app-input"
          type="search"
          inputmode="search"
          :placeholder="t('messaging.searchPlaceholder')"
          aria-label="جستجوی پیام"
        >
      </div>

      <button
        v-if="tab === 'inbox'"
        type="button"
        class="app-pill msg-unread-toggle app-mt-8"
        :class="unreadOnly ? 'app-pill--teal' : 'app-pill--neutral'"
        @click="unreadOnly = !unreadOnly"
      >
        <Icon :name="unreadOnly ? 'lucide:mail-open' : 'lucide:mail'" size="13" />
        {{ t('messaging.statUnread') }}
      </button>

      <!-- Loading -->
      <div v-if="loading" class="app-list app-mt-16" aria-busy="true">
        <div v-for="i in 5" :key="i" class="app-skel" style="height: 76px;" />
      </div>

      <!-- Error -->
      <div v-else-if="loadError" class="app-empty app-mt-16">
        <span class="app-empty__icon"><Icon name="lucide:triangle-alert" size="26" /></span>
        <p>{{ t('messaging.fetchError') }}</p>
        <button type="button" class="app-btn app-btn--ghost" style="width: auto;" @click="loadMessages()">
          <Icon name="lucide:refresh-cw" size="16" />
          {{ t('appointments.refresh') }}
        </button>
      </div>

      <!-- Empty -->
      <AppEmpty
        v-else-if="!filteredList.length"
        icon="lucide:mail"
        :text="hasQuery ? t('messaging.emptySearchTitle') : (tab === 'inbox' ? t('messaging.emptyInbox') : t('messaging.emptySent'))"
      />

      <!-- Rows -->
      <div v-else class="app-list app-mt-16">
        <button
          v-for="m in filteredList"
          :key="m.id"
          type="button"
          class="app-row msg-row"
          :class="{ 'msg-row--unread': tab === 'inbox' && !m.isRead }"
          @click="openMessage(m)"
        >
          <span class="app-avatar msg-avatar">{{ initialsOf(counterpartName(m)) }}</span>
          <span class="app-row__body">
            <span class="msg-row__top">
              <span class="app-row__title">{{ counterpartName(m) }}</span>
              <span class="msg-row__time">{{ listTime(m.createdAt) }}</span>
            </span>
            <span class="msg-row__subject">
              <Icon v-if="m.isConfidential" name="lucide:lock" size="12" />
              {{ headline(m) }}
            </span>
            <span class="app-row__sub">{{ preview(m) }}</span>
          </span>
          <span v-if="tab === 'inbox' && !m.isRead" class="msg-dot" aria-hidden="true" />
        </button>
      </div>
    </template>

    <!-- Reader view -->
    <template v-else>
      <div class="msg-reader-top">
        <button type="button" class="app-iconbtn" aria-label="بازگشت به فهرست" @click="selectedId = null">
          <Icon name="lucide:arrow-right" size="20" />
        </button>
        <span class="msg-reader-top__label">{{ t('messaging.readerLabel') }}</span>
      </div>

      <article class="app-card app-pad msg-reader app-mt-16">
        <div class="msg-reader__head">
          <h2 class="msg-reader__subject">{{ headline(selected) }}</h2>
          <span v-if="selected.isConfidential" class="app-pill app-pill--rose">
            <Icon name="lucide:lock" size="11" />
            {{ t('messaging.statConfidential') }}
          </span>
        </div>

        <div class="msg-reader__meta">
          <span class="app-avatar msg-avatar" style="width: 38px; height: 38px; font-size: 12px;">
            {{ initialsOf(counterpartName(selected)) }}
          </span>
          <span class="msg-reader__who">
            <span class="msg-reader__name">{{ counterpartName(selected) }}</span>
            <span class="msg-reader__role">{{ counterpartRole(selected) }}</span>
          </span>
          <span class="msg-reader__time">{{ formatFull(selected.createdAt) }}</span>
        </div>

        <div class="msg-reader__body">{{ selected.body }}</div>
      </article>

      <div class="msg-reader__actions">
        <button type="button" class="app-btn app-btn--primary" @click="startReply(selected)">
          <Icon name="lucide:reply" size="16" />
          {{ t('messaging.reply') }}
        </button>
        <div class="msg-reader__secondary">
          <button type="button" class="app-btn app-btn--ghost" @click="copyBody">
            <Icon name="lucide:copy" size="16" />
            {{ t('messaging.copyBody') }}
          </button>
          <button type="button" class="app-btn app-btn--danger" @click="askDelete(selected)">
            <Icon name="lucide:trash-2" size="16" />
            {{ t('messaging.deleteMessage') }}
          </button>
        </div>
      </div>

      <NuxtLink
        v-if="selected.patientId && selectedPatientCard"
        :to="`/app/patients/${selected.patientId}`"
        class="app-card app-pad msg-patient app-mt-16"
      >
        <span class="app-avatar msg-avatar" style="width: 38px; height: 38px; font-size: 12px;">
          {{ initialsOf(fullName(selectedPatientCard)) }}
        </span>
        <span class="app-row__body">
          <span class="app-row__title">{{ fullName(selectedPatientCard) }}</span>
          <span class="app-row__sub" dir="ltr">{{ patientSubtitle(selectedPatientCard) }}</span>
        </span>
        <Icon class="app-muted" name="lucide:chevron-left" size="18" />
      </NuxtLink>
    </template>

    <!-- Compose sheet -->
    <AppSheet v-model="composeOpen" :title="t('messaging.composeTitle')" :subtitle="t('messaging.composeDesc')">
      <div class="msg-compose">
        <!-- Patient recipient (doctor/admin only) -->
        <AppField v-if="canPickPatient" :label="t('messaging.recipientModePatient')">
          <div v-if="selectedPatient" class="msg-chip">
            <Icon name="lucide:user-round" size="14" />
            <span>{{ fullName(selectedPatient) }}</span>
            <button type="button" class="msg-chip__x" :aria-label="t('messaging.removePatient')" @click="selectedPatient = null">
              <Icon name="lucide:x" size="13" />
            </button>
          </div>
          <button v-else type="button" class="app-btn app-btn--ghost" @click="patientSearchOpen = true">
            <Icon name="lucide:search" size="15" />
            {{ t('messaging.searchAndSelectPatient') }}
          </button>
        </AppField>

        <!-- Staff recipient -->
        <AppField :label="t('messaging.recipientModeStaff')">
          <div v-if="compose.staff" class="msg-chip">
            <Icon name="lucide:user-round" size="14" />
            <span>{{ compose.staff.fullName }}</span>
            <button type="button" class="msg-chip__x" aria-label="حذف" @click="compose.staff = null">
              <Icon name="lucide:x" size="13" />
            </button>
          </div>
          <template v-else>
            <input
              v-model="staffQuery"
              class="msg-input"
              type="search"
              :placeholder="t('messaging.chooseStaff')"
            >
            <div v-if="filteredStaff.length" class="msg-staff-list">
              <button
                v-for="s in filteredStaff"
                :key="s.id"
                type="button"
                class="msg-staff"
                @click="compose.staff = s"
              >
                <span class="app-avatar msg-avatar" style="width: 30px; height: 30px; font-size: 11px;">
                  {{ initialsOf(s.fullName) }}
                </span>
                <span class="msg-staff__name">{{ s.fullName }}</span>
                <span class="msg-staff__role">{{ roleValue(s.role) }}</span>
              </button>
            </div>
            <p v-else class="msg-hint">{{ t('messaging.noStaffFound') }}</p>
          </template>
        </AppField>

        <AppField :label="t('messaging.subject')">
          <input v-model="compose.subject" class="msg-input" type="text" :placeholder="t('messaging.subjectPlaceholder')">
        </AppField>

        <AppField :label="t('messaging.messageBody')" required>
          <textarea
            v-model="compose.body"
            class="msg-textarea"
            rows="6"
            :placeholder="t('messaging.messageBodyPlaceholder')"
          />
        </AppField>

        <label class="msg-confidential">
          <input v-model="compose.confidential" type="checkbox">
          <span>
            <b>{{ t('messaging.confidentialLabel') }}</b>
            <span class="msg-hint">{{ t('messaging.confidentialDesc') }}</span>
          </span>
        </label>
      </div>

      <template #footer>
        <button type="button" class="app-btn app-btn--ghost" @click="composeOpen = false">
          {{ t('common.close') }}
        </button>
        <button type="button" class="app-btn app-btn--primary" :disabled="sending" @click="sendMessage">
          <Icon v-if="sending" name="lucide:loader-2" size="16" class="app-spin" />
          {{ t('messaging.sendMessage') }}
        </button>
      </template>
    </AppSheet>

    <!-- Delete sheet -->
    <AppSheet v-model="deleteOpen" :title="t('messaging.deleteTitle')">
      <p class="msg-confirm-text">{{ t('messaging.deleteWarning') }}</p>
      <template #footer>
        <button type="button" class="app-btn app-btn--ghost" @click="deleteOpen = false">
          {{ t('common.close') }}
        </button>
        <button type="button" class="app-btn app-btn--danger" :disabled="deleting" @click="confirmDelete">
          <Icon v-if="deleting" name="lucide:loader-2" size="16" class="app-spin" />
          {{ t('messaging.deleteMessage') }}
        </button>
      </template>
    </AppSheet>

    <PatientSearchDialog v-model="patientSearchOpen" @select="onPatientSelected" />
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch, onMounted } from 'vue'
import moment from 'moment-jalaali'

definePageMeta({ layout: 'app', appTitle: 'پیام‌ها', appSubtitle: 'پیام‌رسان داخلی کلینیک' })

interface MessageRow {
  id: string
  senderId: string
  senderRole: string
  senderFullName?: string | null
  receiverId?: string | null
  receiverRole?: string | null
  receiverFullName?: string | null
  patientId?: string | null
  subject?: string | null
  body: string
  isRead: boolean
  isConfidential: boolean
  createdAt: string
}

interface StaffMember {
  id: string
  fullName: string
  role: string
}

interface PatientRef {
  id: string
  firstName?: string | null
  lastName?: string | null
  nationalId?: string | null
  phone?: string | null
  mobile?: string | null
}

const { t, locale } = useI18n()
const { toPersianNum } = useLang()
const { apiFetch } = useApi()
const { $toast } = useNuxtApp()
const { user } = useAuth()

const tab = ref<'inbox' | 'sent'>('inbox')
const inbox = ref<MessageRow[]>([])
const sent = ref<MessageRow[]>([])
const loading = ref(false)
const loadError = ref(false)
const selectedId = ref<string | null>(null)
const query = ref('')
const unreadOnly = ref(false)

const patientMap = ref<Record<string, PatientRef | null>>({})
const inflight = new Map<string, Promise<PatientRef | null>>()

const composeOpen = ref(false)
const patientSearchOpen = ref(false)
const selectedPatient = ref<PatientRef | null>(null)
const staffList = ref<StaffMember[]>([])
const staffQuery = ref('')
const compose = ref<{ staff: StaffMember | null; subject: string; body: string; confidential: boolean }>({
  staff: null,
  subject: '',
  body: '',
  confidential: false,
})
const sending = ref(false)

const deleteOpen = ref(false)
const pendingDelete = ref<MessageRow | null>(null)
const deleting = ref(false)

const userId = computed(() => user.value?.id ?? null)
const isPatientUser = computed(() => user.value?.role === 'patient')
const canPickPatient = computed(() => ['doctor', 'admin_doctor'].includes(user.value?.role || ''))

const activeList = computed(() => (tab.value === 'inbox' ? inbox.value : sent.value))
const selected = computed(() => activeList.value.find((m) => m.id === selectedId.value) ?? null)
const hasQuery = computed(() => query.value.trim().length > 0)
const unreadTotal = computed(() => inbox.value.filter((m) => !m.isRead).length)
const selectedPatientCard = computed<PatientRef | null>(() => patientOf(selected.value?.patientId))

const filteredList = computed(() => {
  const q = query.value.trim().toLowerCase()
  return activeList.value.filter((m) => {
    if (unreadOnly.value && m.isRead && m.id !== selectedId.value) return false
    if (!q) return true
    return [m.subject, m.body, m.senderFullName, m.receiverFullName].some(
      (v) => typeof v === 'string' && v.toLowerCase().includes(q),
    )
  })
})

const filteredStaff = computed(() => {
  const q = staffQuery.value.trim().toLowerCase()
  return staffList.value
    .filter((s) => s.id !== userId.value)
    .filter((s) => !q || s.fullName.toLowerCase().includes(q))
    .slice(0, 8)
})

// ── Formatting ────────────────────────────────────────────────
const pn = (value: number | string) => (locale.value === 'fa' ? toPersianNum(value) : String(value))

function toDate(value?: string | null): Date | null {
  if (!value) return null
  const d = new Date(value)
  return Number.isNaN(d.getTime()) ? null : d
}

function listTime(value?: string | null): string {
  const date = toDate(value)
  if (!date) return '—'
  const now = new Date()
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime()
  const day = new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime()
  const diff = Math.round((today - day) / 86_400_000)
  if (diff === 0) return pn(moment(date).format('HH:mm'))
  if (diff === 1) return t('common.yesterday')
  return pn(moment(date).format('jDD jMMM'))
}

function formatFull(value?: string | null): string {
  const date = toDate(value)
  if (!date) return '—'
  const m = moment(date)
  return `${pn(m.format('jDD jMMMM jYYYY'))} — ${pn(m.format('HH:mm'))}`
}

function roleValue(role?: string | null): string {
  if (!role) return t('messaging.unknownUser')
  const key = `users.roles.${role}`
  const translated = t(key)
  return translated === key ? role : translated
}

function initialsOf(name?: string | null): string {
  const parts = (name || '').trim().split(/\s+/).filter(Boolean)
  if (!parts.length) return '?'
  if (parts.length === 1) return parts[0].slice(0, 2)
  return parts[0][0] + parts[parts.length - 1][0]
}

function fullName(p: PatientRef): string {
  return [p.firstName, p.lastName].filter(Boolean).join(' ').trim() || t('messaging.patient')
}

function patientSubtitle(p: PatientRef): string {
  return p.nationalId || p.phone || p.mobile || t('messaging.patientRecord')
}

function headline(m: MessageRow | null): string {
  return m?.subject?.trim() || t('messaging.noSubject')
}

function preview(m: MessageRow): string {
  const body = (m.body || '').replace(/\s+/g, ' ').trim()
  return body.length > 120 ? `${body.slice(0, 120)}…` : body
}

function errorMessage(err: unknown, fallback: string): string {
  const e = err as { data?: { error?: string }; response?: { data?: { error?: string } } } | null
  return e?.data?.error || e?.response?.data?.error || fallback
}

// ── Counterpart ───────────────────────────────────────────────
function patientOf(id?: string | null): PatientRef | null {
  return id ? patientMap.value[id] ?? null : null
}

function patientLabel(m: MessageRow): string {
  return fullName(patientOf(m.patientId) ?? { id: m.patientId ?? '' })
}

function recipientLabel(m: MessageRow): string {
  if (m.receiverFullName) return m.receiverFullName
  if (m.patientId) return patientLabel(m)
  if (m.receiverRole) return t('messaging.allOfRole', { role: roleValue(m.receiverRole) })
  return t('messaging.unknownUser')
}

function counterpartName(m: MessageRow | null): string {
  if (!m) return ''
  if (tab.value === 'sent') return recipientLabel(m)
  return m.senderFullName || t('messaging.unknownUser')
}

function counterpartRole(m: MessageRow | null): string {
  if (!m) return ''
  if (tab.value === 'sent') return m.receiverRole ? roleValue(m.receiverRole) : (m.patientId ? t('users.roles.patient') : t('messaging.unknownUser'))
  return roleValue(m.senderRole)
}

// ── Data ─────────────────────────────────────────────────────
async function resolvePatient(id: string): Promise<PatientRef | null> {
  if (!id || !canPickPatient.value) return null
  if (Object.prototype.hasOwnProperty.call(patientMap.value, id)) return patientMap.value[id]
  const pending = inflight.get(id)
  if (pending) return pending

  const task = (async () => {
    try {
      const res = await apiFetch<{ success: boolean; data: PatientRef }>(`/api/patients/${id}`)
      const data = res?.data ?? null
      patientMap.value = { ...patientMap.value, [id]: data }
      return data
    } catch {
      patientMap.value = { ...patientMap.value, [id]: null }
      return null
    } finally {
      inflight.delete(id)
    }
  })()

  inflight.set(id, task)
  return task
}

async function loadMessages() {
  loading.value = true
  loadError.value = false
  try {
    const [inboxRes, sentRes] = await Promise.all([
      apiFetch<{ success: boolean; data: MessageRow[] }>('/api/messaging/inbox'),
      apiFetch<{ success: boolean; data: MessageRow[] }>('/api/messaging/sent'),
    ])
    inbox.value = Array.isArray(inboxRes?.data) ? inboxRes.data : []
    sent.value = Array.isArray(sentRes?.data) ? sentRes.data : []
  } catch {
    loadError.value = true
  } finally {
    loading.value = false
  }
}

function setTab(next: 'inbox' | 'sent') {
  if (tab.value === next) return
  tab.value = next
  selectedId.value = null
  query.value = ''
  unreadOnly.value = false
}

async function openMessage(m: MessageRow) {
  selectedId.value = m.id
  if (m.patientId) resolvePatient(m.patientId)
  if (isPatientUser.value || m.isRead) return
  if (m.receiverId !== userId.value) return

  m.isRead = true
  try {
    await apiFetch(`/api/messaging/${m.id}/read`, { method: 'PATCH' })
  } catch {
    m.isRead = false
  }
}

async function copyBody() {
  if (!selected.value) return
  try {
    await navigator.clipboard.writeText(selected.value.body || '')
    $toast.success(t('messaging.copied'))
  } catch {
    $toast.error(t('messaging.copyFailed'))
  }
}

function askDelete(m: MessageRow) {
  pendingDelete.value = m
  deleteOpen.value = true
}

async function confirmDelete() {
  const target = pendingDelete.value
  if (!target) return
  deleting.value = true
  try {
    await apiFetch(`/api/messaging/${target.id}`, { method: 'DELETE' })
    inbox.value = inbox.value.filter((m) => m.id !== target.id)
    sent.value = sent.value.filter((m) => m.id !== target.id)
    if (selectedId.value === target.id) selectedId.value = null
    $toast.success(t('messaging.deleteSuccess'))
  } catch (err) {
    $toast.error(errorMessage(err, t('messaging.deleteError')))
  } finally {
    deleting.value = false
    deleteOpen.value = false
    pendingDelete.value = null
  }
}

// ── Compose ──────────────────────────────────────────────────
function resetCompose() {
  compose.value = { staff: null, subject: '', body: '', confidential: false }
  selectedPatient.value = null
  staffQuery.value = ''
}

async function loadStaff() {
  if (staffList.value.length) return
  try {
    const res = await apiFetch<{ success: boolean; data: StaffMember[] }>('/api/users/doctors')
    staffList.value = Array.isArray(res?.data) ? res.data : []
  } catch {
    staffList.value = []
  }
}

function openCompose() {
  resetCompose()
  composeOpen.value = true
  void loadStaff()
}

function onPatientSelected(patient: Partial<PatientRef> & { id: string }) {
  selectedPatient.value = {
    id: patient.id,
    firstName: patient.firstName,
    lastName: patient.lastName,
    nationalId: patient.nationalId,
    phone: patient.phone,
    mobile: patient.mobile,
  }
  patientMap.value = { ...patientMap.value, [patient.id]: selectedPatient.value }
}

async function startReply(m: MessageRow) {
  resetCompose()
  const subject = m.subject?.trim()
  compose.value.subject = subject ? (/^re:/i.test(subject) ? subject : `Re: ${subject}`) : ''
  compose.value.confidential = m.isConfidential
  compose.value.body = `\n\n———\n${counterpartName(m)} · ${formatFull(m.createdAt)}\n${m.body}`

  if (m.patientId) {
    selectedPatient.value = patientOf(m.patientId) ?? { id: m.patientId }
    resolvePatient(m.patientId)
  }

  await loadStaff()
  const counterpartId = tab.value === 'inbox' ? m.senderId : m.receiverId
  if (counterpartId) compose.value.staff = staffList.value.find((s) => s.id === counterpartId) ?? null

  composeOpen.value = true
}

async function sendMessage() {
  const { staff, subject, body, confidential } = compose.value
  if (!selectedPatient.value && !staff) {
    $toast.error(t('messaging.chooseRecipientError'))
    return
  }
  const trimmed = body.trim()
  if (!trimmed) {
    $toast.error(t('messaging.enterBodyError'))
    return
  }

  sending.value = true
  try {
    const payload: Record<string, unknown> = {
      body: trimmed,
      subject: subject.trim() || undefined,
      is_confidential: !!confidential,
    }
    if (selectedPatient.value) payload.patient_id = selectedPatient.value.id
    if (staff) payload.receiver_id = staff.id

    await apiFetch('/api/messaging/send', { method: 'POST', body: payload })
    $toast.success(t('messaging.sendSuccess'))
    composeOpen.value = false
    resetCompose()
    setTab('sent')
    await loadMessages()
  } catch (err) {
    $toast.error(errorMessage(err, t('messaging.sendError')))
  } finally {
    sending.value = false
  }
}

watch(filteredList, (list) => {
  if (!canPickPatient.value) return
  list.slice(0, 6).forEach((m) => {
    if (m.patientId && !Object.prototype.hasOwnProperty.call(patientMap.value, m.patientId)) resolvePatient(m.patientId)
  })
})

onMounted(() => loadMessages())
</script>

<style scoped>
.msg-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}

.msg-tabs {
  flex: 0 1 auto;
}

.msg-badge {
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

.msg-unread-toggle {
  border: none;
  cursor: pointer;
}

.msg-row {
  text-align: start;
  cursor: pointer;
}

.msg-row--unread {
  border-color: var(--app-brand);
}

.msg-avatar {
  width: 44px;
  height: 44px;
}

.msg-row__top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.msg-row__time {
  flex: 0 0 auto;
  font-size: 11px;
  color: var(--app-muted);
}

.msg-row__subject {
  display: flex;
  align-items: center;
  gap: 4px;
  margin-top: 2px;
  font-size: 12.5px;
  font-weight: 600;
  color: var(--app-text-2);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.msg-dot {
  flex: 0 0 auto;
  width: 9px;
  height: 9px;
  border-radius: 50%;
  background: var(--app-brand);
}

/* Reader */
.msg-reader-top {
  display: flex;
  align-items: center;
  gap: 10px;
}

.msg-reader-top__label {
  font-size: 14px;
  font-weight: 700;
  color: var(--app-text);
}

.msg-reader__head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 10px;
}

.msg-reader__subject {
  margin: 0;
  font-size: 17px;
  font-weight: 800;
  color: var(--app-text);
  line-height: 1.4;
}

.msg-reader__meta {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-top: 14px;
  padding-bottom: 14px;
  border-bottom: 1px solid var(--app-border);
}

.msg-reader__who {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
  flex: 1 1 auto;
}

.msg-reader__name {
  font-size: 13.5px;
  font-weight: 700;
  color: var(--app-text);
}

.msg-reader__role {
  font-size: 11.5px;
  color: var(--app-muted);
}

.msg-reader__time {
  flex: 0 0 auto;
  font-size: 11px;
  color: var(--app-muted);
}

.msg-reader__body {
  margin-top: 16px;
  font-size: 14.5px;
  line-height: 1.9;
  color: var(--app-text);
  white-space: pre-wrap;
  word-break: break-word;
}

.msg-reader__actions {
  display: flex;
  flex-direction: column;
  gap: 10px;
  margin-top: 16px;
}

.msg-reader__secondary {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 10px;
}

.msg-patient {
  display: flex;
  align-items: center;
  gap: 12px;
}

/* Compose */
.msg-compose {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.msg-input {
  width: 100%;
  padding: 11px 13px;
  border-radius: 12px;
  border: 1px solid var(--app-border);
  background: var(--app-surface);
  color: var(--app-text);
  font-family: inherit;
  font-size: 14px;
  outline: none;
  transition: border-color 0.15s ease, box-shadow 0.15s ease;
}

.msg-textarea {
  width: 100%;
  padding: 12px 14px;
  border-radius: 12px;
  border: 1px solid var(--app-border);
  background: var(--app-surface);
  color: var(--app-text);
  font-family: inherit;
  font-size: 14.5px;
  line-height: 1.8;
  outline: none;
  resize: vertical;
  transition: border-color 0.15s ease, box-shadow 0.15s ease;
}

.msg-input:focus,
.msg-textarea:focus {
  border-color: var(--app-brand);
  box-shadow: 0 0 0 3px var(--app-brand-soft);
}

.msg-chip {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  padding: 9px 12px;
  border-radius: 12px;
  background: var(--app-brand-soft);
  color: var(--app-brand-deep);
  font-size: 13px;
  font-weight: 700;
}

.msg-chip__x {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border: none;
  background: transparent;
  color: inherit;
  cursor: pointer;
}

.msg-staff-list {
  display: flex;
  flex-direction: column;
  gap: 6px;
  margin-top: 8px;
}

.msg-staff {
  display: flex;
  align-items: center;
  gap: 9px;
  padding: 8px 10px;
  border-radius: 12px;
  border: 1px solid var(--app-border);
  background: var(--app-surface);
  cursor: pointer;
  font-family: inherit;
  text-align: start;
}

.msg-staff:active {
  transform: scale(0.98);
}

.msg-staff__name {
  flex: 1 1 auto;
  font-size: 13px;
  font-weight: 700;
  color: var(--app-text);
}

.msg-staff__role {
  font-size: 11px;
  color: var(--app-muted);
}

.msg-hint {
  display: block;
  font-size: 11.5px;
  color: var(--app-muted);
}

.msg-confidential {
  display: flex;
  align-items: flex-start;
  gap: 9px;
  font-size: 13px;
  color: var(--app-text);
  cursor: pointer;
}

.msg-confidential input {
  margin-top: 2px;
  width: 17px;
  height: 17px;
  accent-color: var(--app-brand);
}

.msg-confirm-text {
  margin: 0;
  font-size: 14px;
  line-height: 1.7;
  color: var(--app-text-2);
}
</style>
