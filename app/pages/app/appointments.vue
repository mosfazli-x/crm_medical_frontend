<template>
  <div class="app-rise">
    <!-- Day navigator -->
    <section class="appt-dayframe app-card">
      <button type="button" class="app-iconbtn" aria-label="روز قبل" @click="stepDay(-1)">
        <Icon name="lucide:chevron-right" size="20" />
      </button>
      <div class="appt-dayframe__label">
        <span>{{ dayLabel }}</span>
        <button
          v-if="!isToday"
          type="button"
          class="app-pill app-pill--teal appt-today"
          @click="jumpToday"
        >
          امروز
        </button>
      </div>
      <button type="button" class="app-iconbtn" aria-label="روز بعد" @click="stepDay(1)">
        <Icon name="lucide:chevron-left" size="20" />
      </button>
    </section>

    <!-- Metrics -->
    <section class="app-grid-2 app-mt-16">
      <div v-for="metric in metrics" :key="metric.key" class="app-stat">
        <span class="app-stat__label">
          <Icon :name="metric.icon" size="15" />
          {{ metric.label }}
        </span>
        <span class="app-stat__value" :class="metric.class">{{ pn(metric.value) }}</span>
      </div>
    </section>

    <!-- Search -->
    <div class="app-search app-mt-16">
      <Icon class="app-search__icon" name="lucide:search" size="18" />
      <input
        v-model="searchQuery"
        class="app-input"
        type="search"
        inputmode="search"
        placeholder="جستجوی نام، کد ملی یا موبایل…"
        aria-label="جستجوی نوبت"
      >
    </div>

    <!-- Status filter -->
    <div class="app-seg appt-filters app-mt-8">
      <button
        v-for="option in statusOptions"
        :key="option.value"
        type="button"
        class="app-seg__btn"
        :class="{ active: statusFilter === option.value }"
        @click="statusFilter = option.value"
      >
        {{ option.label }}
      </button>
    </div>

    <!-- Loading -->
    <div v-if="loading" class="app-list app-mt-16" aria-busy="true">
      <div v-for="i in 4" :key="i" class="app-skel" style="height: 132px;" />
    </div>

    <!-- Error -->
    <div v-else-if="error" class="app-empty app-mt-16">
      <span class="app-empty__icon"><Icon name="lucide:triangle-alert" size="26" /></span>
      <p>دریافت نوبت‌ها ناموفق بود</p>
      <button type="button" class="app-btn app-btn--ghost" style="width: auto;" @click="fetchAppointments">
        <Icon name="lucide:refresh-cw" size="16" />
        تلاش دوباره
      </button>
    </div>

    <!-- Empty -->
    <AppEmpty
      v-else-if="!filteredAppointments.length"
      icon="lucide:calendar-x"
      :text="hasFilters ? 'نتیجه‌ای یافت نشد' : 'نوبتی برای این تاریخ ثبت نشده است'"
    />

    <!-- List -->
    <div v-else class="app-list app-mt-16">
      <article
        v-for="appt in filteredAppointments"
        :key="appt.id"
        class="app-card app-pad appt"
      >
        <div class="appt__head">
          <span class="appt__time">
            <Icon name="lucide:clock" size="15" />
            {{ timeRange(appt) }}
          </span>
          <span class="app-pill" :class="statusPill(appt.status)">{{ badgeLabel(appt.status) }}</span>
        </div>

        <div class="appt__patient">
          <span class="app-avatar appt__avatar">{{ initialsOf(appt) }}</span>
          <span class="appt__pinfo">
            <span class="appt__name">{{ patientName(appt) }}</span>
            <span class="appt__phone" dir="ltr">
              <Icon name="lucide:phone" size="12" />
              {{ appt.patientPhone || '—' }}
            </span>
          </span>
        </div>

        <div class="appt__meta">
          <span v-if="appt.visitTypeName" class="app-pill app-pill--indigo">
            <Icon name="lucide:stethoscope" size="12" />
            {{ appt.visitTypeName }}
          </span>
          <span v-if="appt.patientNationalId" class="appt__nid" dir="ltr">{{ appt.patientNationalId }}</span>
        </div>

        <div v-if="hasActions(appt)" class="appt__actions">
          <button
            v-if="appt.status === 'pending'"
            type="button"
            class="appt-act appt-act--ok"
            :disabled="updatingId === appt.id"
            @click="updateStatus(appt.id, 'confirmed')"
          >
            <Icon name="lucide:check" size="16" />
            تایید
          </button>
          <button
            v-if="appt.status === 'confirmed'"
            type="button"
            class="appt-act appt-act--ok"
            :disabled="updatingId === appt.id"
            @click="updateStatus(appt.id, 'completed')"
          >
            <Icon name="lucide:check-check" size="16" />
            انجام شد
          </button>
          <button
            v-if="appt.status === 'pending'"
            type="button"
            class="appt-act appt-act--danger"
            :disabled="updatingId === appt.id"
            @click="askConfirm(appt, 'rejected')"
          >
            <Icon name="lucide:x" size="16" />
            رد
          </button>
          <button
            v-if="appt.status === 'confirmed'"
            type="button"
            class="appt-act appt-act--danger"
            :disabled="updatingId === appt.id"
            @click="askConfirm(appt, 'cancelled')"
          >
            <Icon name="lucide:ban" size="16" />
            لغو
          </button>
          <button type="button" class="appt-act" @click="openSms(appt)">
            <Icon name="lucide:message-square" size="15" />
            پیامک
          </button>
        </div>
      </article>
    </div>

    <!-- Confirm sheet -->
    <AppSheet v-model="confirmOpen" :title="confirmTitle" :subtitle="confirmSubtitle">
      <p class="appt-confirm-text">{{ confirmDesc }}</p>
      <template #footer>
        <button type="button" class="app-btn app-btn--ghost" @click="confirmOpen = false">انصراف</button>
        <button type="button" class="app-btn app-btn--danger" :disabled="!!updatingId" @click="runConfirm">
          {{ confirmActionLabel }}
        </button>
      </template>
    </AppSheet>

    <!-- SMS sheet -->
    <AppSheet v-model="smsOpen" title="ارسال پیامک به بیمار" :subtitle="smsRecipient">
      <AppField label="متن پیام" required>
        <textarea
          v-model="smsText"
          class="appt-textarea"
          rows="5"
          maxlength="500"
          placeholder="متن پیامک خود را اینجا بنویسید…"
        />
      </AppField>
      <p class="appt-hint">{{ pn(smsText.length) }} / {{ pn(500) }}</p>
      <template #footer>
        <button type="button" class="app-btn app-btn--ghost" @click="smsOpen = false">انصراف</button>
        <button type="button" class="app-btn app-btn--primary" :disabled="sendingSms" @click="sendSms">
          <Icon v-if="sendingSms" name="lucide:loader-2" size="16" class="app-spin" />
          ارسال
        </button>
      </template>
    </AppSheet>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'

definePageMeta({ layout: 'app', appTitle: 'نوبت‌ها', appSubtitle: 'مدیریت و تایید نوبت‌ها' })

interface AppointmentItem {
  id: string
  appointmentDate: string
  startTime?: string
  endTime?: string
  status: 'pending' | 'confirmed' | 'rejected' | 'cancelled' | 'completed'
  visitTypeName?: string
  patientFirstName?: string
  patientLastName?: string
  patientNationalId?: string
  patientPhone?: string
}

const { t } = useI18n()
const { apiFetch } = useApi()
const { $toast } = useNuxtApp()
const { formatJalaliLong, toDateStr } = useFormatting()
const { badgeLabel } = useStatusBadge()
const { pn } = useLang()

const appointments = ref<AppointmentItem[]>([])
const loading = ref(false)
const error = ref(false)
const updatingId = ref<string | null>(null)
const currentDate = ref(new Date())

const searchQuery = ref('')
const statusFilter = ref<'all' | AppointmentItem['status']>('all')

const dayLabel = computed(() => formatJalaliLong(currentDate.value))
const dateStr = computed(() => toDateStr(currentDate.value))
const isToday = computed(() => dateStr.value === toDateStr(new Date()))

const countBy = (status: string) => appointments.value.filter((a) => a.status === status).length

const metrics = computed(() => [
  { key: 'total', icon: 'lucide:calendar', label: t('appointments.metricTotal'), value: appointments.value.length, class: '' },
  { key: 'pending', icon: 'lucide:clock', label: t('appointments.metricPending'), value: countBy('pending'), class: '' },
  { key: 'confirmed', icon: 'lucide:calendar-check', label: t('appointments.metricConfirmed'), value: countBy('confirmed'), class: 'app-stat__value--income' },
  { key: 'completed', icon: 'lucide:check-check', label: t('appointments.metricCompleted'), value: countBy('completed'), class: 'app-stat__value--income' },
])

const statusOptions = computed(() => [
  { value: 'all' as const, label: t('appointments.filterAllStatuses') },
  ...(['pending', 'confirmed', 'completed', 'rejected', 'cancelled'] as const).map((s) => ({
    value: s,
    label: badgeLabel(s),
  })),
])

const hasFilters = computed(() => searchQuery.value.trim() !== '' || statusFilter.value !== 'all')

const filteredAppointments = computed(() => {
  const q = searchQuery.value.trim().toLowerCase()
  return appointments.value
    .slice()
    .sort((a, b) => (a.startTime || '').localeCompare(b.startTime || ''))
    .filter((a) => {
      if (statusFilter.value !== 'all' && a.status !== statusFilter.value) return false
      if (!q) return true
      const hay = `${a.patientFirstName || ''} ${a.patientLastName || ''} ${a.patientNationalId || ''} ${a.patientPhone || ''}`.toLowerCase()
      return hay.includes(q)
    })
})

function stepDay(offset: number) {
  const d = new Date(currentDate.value)
  d.setDate(d.getDate() + offset)
  currentDate.value = d
  fetchAppointments()
}

function jumpToday() {
  currentDate.value = new Date()
  fetchAppointments()
}

async function fetchAppointments() {
  loading.value = true
  error.value = false
  try {
    const res = await apiFetch<{ success: boolean; data: AppointmentItem[] }>(
      `/api/scheduling/appointments?date=${dateStr.value}`,
    )
    appointments.value = res.success ? res.data : []
  } catch {
    error.value = true
    $toast.error(t('appointments.fetchError'))
  } finally {
    loading.value = false
  }
}

async function updateStatus(id: string, status: string) {
  updatingId.value = id
  try {
    const res = await apiFetch<{ success: boolean; error?: string }>(
      `/api/scheduling/appointments/${id}/status`,
      { method: 'PUT', body: { status } },
    )
    if (res.success) {
      $toast.success(t('appointments.statusUpdated'))
      await fetchAppointments()
    } else {
      $toast.error(res.error || t('appointments.statusUpdateError'))
    }
  } catch (err) {
    const e = err as { data?: { error?: string } }
    $toast.error(e.data?.error || t('appointments.statusUpdateError'))
  } finally {
    updatingId.value = null
  }
}

// ── Presentation ──────────────────────────────────────────────
const patientName = (appt: AppointmentItem) =>
  `${appt.patientFirstName || ''} ${appt.patientLastName || ''}`.trim() || 'بیمار بدون نام'

const timeRange = (appt: AppointmentItem) =>
  `${appt.startTime?.slice(0, 5) || '--:--'} – ${appt.endTime?.slice(0, 5) || '--:--'}`

const initialsOf = (appt: AppointmentItem) => {
  const i = `${appt.patientFirstName?.charAt(0) || ''}${appt.patientLastName?.charAt(0) || ''}`.toUpperCase()
  return i || '·'
}

function statusPill(status: string) {
  const map: Record<string, string> = {
    pending: 'app-pill--amber',
    confirmed: 'app-pill--teal',
    completed: 'app-pill--green',
    rejected: 'app-pill--rose',
    cancelled: 'app-pill--rose',
  }
  return map[status] || 'app-pill--neutral'
}

const hasActions = (appt: AppointmentItem) =>
  appt.status === 'pending' || appt.status === 'confirmed'

// ── Destructive confirm ───────────────────────────────────────
const confirmOpen = ref(false)
const confirmAction = ref<'rejected' | 'cancelled' | null>(null)
const confirmTarget = ref<AppointmentItem | null>(null)

const confirmTitle = computed(() =>
  confirmAction.value === 'rejected' ? t('appointments.confirmRejectTitle') : t('appointments.confirmCancelTitle'),
)
const confirmSubtitle = computed(() => patientName(confirmTarget.value ?? { id: '', appointmentDate: '', status: 'pending' }))
const confirmDesc = computed(() =>
  confirmAction.value === 'rejected'
    ? t('appointments.confirmRejectDesc', { name: confirmSubtitle.value })
    : t('appointments.confirmCancelDesc', { name: confirmSubtitle.value }),
)
const confirmActionLabel = computed(() =>
  confirmAction.value === 'rejected' ? t('appointments.reject') : t('appointments.cancelAppointment'),
)

function askConfirm(appt: AppointmentItem, action: 'rejected' | 'cancelled') {
  confirmTarget.value = appt
  confirmAction.value = action
  confirmOpen.value = true
}

async function runConfirm() {
  const target = confirmTarget.value
  const action = confirmAction.value
  if (!target || !action) return
  confirmOpen.value = false
  await updateStatus(target.id, action)
  confirmTarget.value = null
  confirmAction.value = null
}

// ── SMS ───────────────────────────────────────────────────────
const smsOpen = ref(false)
const smsTarget = ref<AppointmentItem | null>(null)
const smsText = ref('')
const sendingSms = ref(false)

const smsRecipient = computed(() => (smsTarget.value ? patientName(smsTarget.value) : ''))

function openSms(appt: AppointmentItem) {
  smsTarget.value = appt
  smsText.value = ''
  smsOpen.value = true
}

async function sendSms() {
  const appt = smsTarget.value
  if (!appt) return
  if (!smsText.value.trim()) {
    $toast.error(t('appointments.smsEmptyError'))
    return
  }
  if (smsText.value.length > 500) {
    $toast.error(t('appointments.smsLimitError'))
    return
  }

  sendingSms.value = true
  try {
    const res = await apiFetch<{ success: boolean }>(`/api/scheduling/appointments/${appt.id}/send-sms`, {
      method: 'POST',
      body: { text: smsText.value },
    })
    if (res.success) {
      $toast.success(t('appointments.smsSentSuccess'))
      smsOpen.value = false
    }
  } catch (err) {
    const e = err as { data?: { error?: string } }
    $toast.error(e.data?.error || t('appointments.smsSendError'))
  } finally {
    sendingSms.value = false
  }
}

onMounted(() => fetchAppointments())
</script>

<style scoped>
.appt-dayframe {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 10px 12px;
}

.appt-dayframe__label {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
  min-width: 0;
  text-align: center;
  font-size: 13.5px;
  font-weight: 700;
  color: var(--app-text);
}

.appt-today {
  padding: 2px 10px;
  font-size: 10.5px;
}

.appt-filters {
  display: flex;
  width: 100%;
}

.appt-filters .app-seg__btn {
  flex: 0 0 auto;
}

.appt__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.appt__time {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 13px;
  font-weight: 700;
  color: var(--app-text-2);
  direction: ltr;
}

.appt__patient {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-top: 12px;
}

.appt__avatar {
  width: 40px;
  height: 40px;
  font-size: 13px;
}

.appt__pinfo {
  display: flex;
  flex-direction: column;
  gap: 3px;
  min-width: 0;
}

.appt__name {
  font-size: 15px;
  font-weight: 700;
  color: var(--app-text);
}

.appt__phone {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  font-size: 12px;
  color: var(--app-muted);
}

.appt__meta {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-top: 10px;
  flex-wrap: wrap;
}

.appt__nid {
  font-size: 12px;
  color: var(--app-muted);
}

.appt__actions {
  display: flex;
  gap: 8px;
  margin-top: 14px;
  padding-top: 12px;
  border-top: 1px solid var(--app-border);
  flex-wrap: wrap;
}

.appt-act {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 8px 12px;
  border-radius: 11px;
  border: 1px solid var(--app-border);
  background: var(--app-surface-2);
  color: var(--app-text-2);
  font-family: inherit;
  font-size: 12.5px;
  font-weight: 700;
  cursor: pointer;
  transition: transform 0.12s ease, background 0.15s ease;
}

.appt-act:active {
  transform: scale(0.95);
}

.appt-act:disabled {
  opacity: 0.5;
  pointer-events: none;
}

.appt-act--ok {
  background: var(--app-green-soft);
  color: var(--app-income);
  border-color: transparent;
}

.appt-act--danger {
  background: var(--app-rose-soft);
  color: var(--app-expense);
  border-color: transparent;
}

.appt-confirm-text {
  margin: 0;
  font-size: 14px;
  line-height: 1.7;
  color: var(--app-text-2);
}

.appt-textarea {
  width: 100%;
  padding: 12px 14px;
  border-radius: 14px;
  border: 1px solid var(--app-border);
  background: var(--app-surface);
  color: var(--app-text);
  font-family: inherit;
  font-size: 14.5px;
  line-height: 1.7;
  outline: none;
  resize: vertical;
  transition: border-color 0.15s ease, box-shadow 0.15s ease;
}

.appt-textarea:focus {
  border-color: var(--app-brand);
  box-shadow: 0 0 0 3px var(--app-brand-soft);
}

.appt-hint {
  margin-top: 8px;
  font-size: 11.5px;
  color: var(--app-muted);
  text-align: end;
  direction: ltr;
}
</style>
