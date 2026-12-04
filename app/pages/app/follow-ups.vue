<template>
  <div class="app-rise">
    <!-- Metrics -->
    <section class="app-grid-2">
      <div v-for="metric in metrics" :key="metric.key" class="app-stat">
        <span class="app-stat__label">
          <Icon :name="metric.icon" size="15" />
          {{ metric.label }}
        </span>
        <span class="app-stat__value" :class="metric.class">{{ pn(metric.value) }}</span>
      </div>
    </section>

    <!-- Window filter -->
    <div class="app-seg fu-windows app-mt-16">
      <button
        v-for="w in windows"
        :key="w.value"
        type="button"
        class="app-seg__btn"
        :class="{ active: activeWindow === w.value }"
        @click="setWindow(w.value)"
      >
        {{ w.label }}
        <span v-if="w.count" class="fu-count">{{ pn(w.count) }}</span>
      </button>
    </div>

    <!-- Search -->
    <div class="app-search app-mt-16">
      <Icon class="app-search__icon" name="lucide:search" size="18" />
      <input
        v-model="searchInput"
        class="app-input"
        type="search"
        inputmode="search"
        placeholder="جستجوی نام، کد ملی یا موبایل…"
        aria-label="جستجوی پیگیری"
      >
    </div>

    <!-- Loading -->
    <div v-if="loading" class="app-list app-mt-16" aria-busy="true">
      <div v-for="i in 4" :key="i" class="app-skel" style="height: 118px;" />
    </div>

    <!-- Error -->
    <div v-else-if="error" class="app-empty app-mt-16">
      <span class="app-empty__icon"><Icon name="lucide:triangle-alert" size="26" /></span>
      <p>دریافت پیگیری‌ها ناموفق بود</p>
      <button type="button" class="app-btn app-btn--ghost" style="width: auto;" @click="loadAll">
        <Icon name="lucide:refresh-cw" size="16" />
        تلاش دوباره
      </button>
    </div>

    <!-- Empty -->
    <AppEmpty v-else-if="!items.length" icon="lucide:calendar-clock" text="پیگیری‌ای برای این فیلتر پیدا نشد" />

    <!-- List -->
    <div v-else class="app-list app-mt-16">
      <article v-for="item in items" :key="item.id" class="app-card app-pad fu">
        <div class="fu__head">
          <span class="app-pill" :class="statePill(item.reminderState)">{{ stateLabel(item.reminderState) }}</span>
          <span class="fu__days" :class="item.daysUntil !== null && item.daysUntil < 0 ? 'fu__days--over' : ''">
            {{ daysLabel(item.daysUntil) }}
          </span>
        </div>

        <div class="fu__patient">
          <span class="app-avatar fu__avatar">{{ initial(item.patientFullName) }}</span>
          <span class="fu__pinfo">
            <span class="fu__name">{{ item.patientFullName }}</span>
            <span class="fu__meta">
              <span v-if="item.patientPhone" dir="ltr">{{ item.patientPhone }}</span>
              <span v-if="item.visitType">{{ item.visitType }}</span>
            </span>
          </span>
        </div>

        <div class="fu__dates">
          <span class="fu__date">
            <Icon name="lucide:calendar" size="13" />
            ویزیت: {{ formatJalaliDateShort(item.visitDate) }}
          </span>
          <span v-if="item.nextVisitDate" class="fu__date fu__date--next">
            <Icon name="lucide:calendar-check" size="13" />
            بعدی: {{ formatJalaliDateShort(item.nextVisitDate) }}
          </span>
        </div>

        <div class="fu__actions">
          <button
            v-if="item.hasPhone && item.reminderState !== 'sent'"
            type="button"
            class="app-btn app-btn--primary fu__send"
            :disabled="sendingId === item.id"
            @click="sendReminder(item)"
          >
            <Icon :name="sendingId === item.id ? 'lucide:loader-2' : 'lucide:bell'" size="15" :class="{ 'app-spin': sendingId === item.id }" />
            ارسال یادآوری
          </button>
          <span v-else-if="!item.hasPhone" class="app-pill app-pill--rose fu__nophone">بدون شماره</span>
          <NuxtLink :to="`/app/patients/${item.patientId}`" class="app-btn app-btn--ghost fu__view">
            <Icon name="lucide:folder-open" size="15" />
            پرونده
          </NuxtLink>
        </div>
      </article>

      <button
        v-if="items.length < total"
        type="button"
        class="app-btn app-btn--ghost"
        :disabled="loadingMore"
        @click="loadMore"
      >
        <Icon v-if="loadingMore" name="lucide:loader-2" size="15" class="app-spin" />
        نمایش بیشتر
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch, onBeforeUnmount, onMounted } from 'vue'
import type { FollowUp, FollowUpSummary, FollowUpState, FollowUpWindow } from '~/types/followup'

definePageMeta({ layout: 'app', appTitle: 'پیگیری‌ها', appSubtitle: 'یادآوری نوبت‌های بعدی بیماران' })

const { apiFetch } = useApi()
const { $toast } = useNuxtApp()
const { pn } = useLang()
const { formatJalaliDateShort } = useFormatting()

const items = ref<FollowUp[]>([])
const summary = ref<FollowUpSummary | null>(null)
const loading = ref(true)
const loadingMore = ref(false)
const error = ref(false)
const total = ref(0)
const page = ref(1)
const limit = 20

const activeWindow = ref<FollowUpWindow>('pending')
const searchInput = ref('')
let searchTimer: ReturnType<typeof setTimeout> | undefined

const sendingId = ref<string | null>(null)

const metrics = computed(() => {
  const s = summary.value
  return [
    { key: 'total', icon: 'lucide:calendar', label: 'کل پیگیری‌ها', value: s?.total ?? 0, class: '' },
    { key: 'dueNow', icon: 'lucide:bell', label: 'سررسید امروز', value: s?.dueNow ?? 0, class: '' },
    { key: 'overdue', icon: 'lucide:clock', label: 'گذشته', value: s?.overdue ?? 0, class: 'app-stat__value--expense' },
    { key: 'sent', icon: 'lucide:check-check', label: 'ارسال‌شده', value: s?.sent ?? 0, class: 'app-stat__value--income' },
  ]
})

const windows = computed(() => {
  const s = summary.value
  return [
    { value: 'pending' as FollowUpWindow, label: 'در انتظار', count: s?.pending ?? 0 },
    { value: 'overdue' as FollowUpWindow, label: 'گذشته', count: s?.overdue ?? 0 },
    { value: 'today' as FollowUpWindow, label: 'امروز', count: s?.today ?? 0 },
    { value: 'upcoming' as FollowUpWindow, label: 'آینده', count: s?.upcoming ?? 0 },
    { value: 'all' as FollowUpWindow, label: 'همه', count: s?.total ?? 0 },
  ]
})

const STATE: Record<FollowUpState, { label: string; pill: string }> = {
  due: { label: 'سررسید', pill: 'app-pill--amber' },
  sent: { label: 'ارسال شد', pill: 'app-pill--green' },
  scheduled: { label: 'زمان‌بندی', pill: 'app-pill--teal' },
  overdue: { label: 'گذشته', pill: 'app-pill--rose' },
}

const statePill = (state: FollowUpState) => STATE[state]?.pill || 'app-pill--neutral'
const stateLabel = (state: FollowUpState) => STATE[state]?.label || state
const initial = (name: string | null | undefined) => (name || '?').trim().charAt(0) || '?'

function daysLabel(days: number | null): string {
  if (days === null) return ''
  if (days === 0) return 'امروز'
  if (days > 0) return `${pn(days)} روز مانده`
  return `${pn(Math.abs(days))} روز گذشته`
}

function setWindow(value: FollowUpWindow) {
  if (activeWindow.value === value) return
  activeWindow.value = value
  page.value = 1
  void fetchItems()
}

watch(searchInput, (value) => {
  if (searchTimer) clearTimeout(searchTimer)
  searchTimer = setTimeout(() => {
    page.value = 1
    void fetchItems(value.trim())
  }, 320)
})

onBeforeUnmount(() => {
  if (searchTimer) clearTimeout(searchTimer)
})

async function fetchItems(search?: string) {
  loading.value = true
  error.value = false
  try {
    const params: Record<string, string> = {
      window: activeWindow.value,
      page: String(page.value),
      limit: String(limit),
    }
    if (search) params.search = search
    const res = await apiFetch<{
      success: boolean
      data: FollowUp[]
      total: number
    }>('/api/visits/follow-ups', { params })
    if (res?.success) {
      items.value = res.data ?? []
      total.value = res.total ?? 0
    }
  } catch {
    error.value = true
    $toast.error('دریافت پیگیری‌ها ناموفق بود')
  } finally {
    loading.value = false
  }
}

async function fetchSummary() {
  try {
    const res = await apiFetch<{ success: boolean; data: FollowUpSummary }>('/api/visits/follow-ups/summary')
    if (res?.success) summary.value = res.data
  } catch {
    // summary is decorative
  }
}

async function loadAll() {
  await Promise.all([fetchItems(searchInput.value.trim()), fetchSummary()])
}

async function loadMore() {
  if (loadingMore.value) return
  loadingMore.value = true
  try {
    page.value += 1
    const params: Record<string, string> = {
      window: activeWindow.value,
      page: String(page.value),
      limit: String(limit),
    }
    const q = searchInput.value.trim()
    if (q) params.search = q
    const res = await apiFetch<{ success: boolean; data: FollowUp[]; total: number }>('/api/visits/follow-ups', { params })
    if (res?.success) {
      items.value = [...items.value, ...(res.data ?? [])]
      total.value = res.total ?? total.value
    }
  } catch {
    $toast.error('بارگذاری بیشتر ناموفق بود')
  } finally {
    loadingMore.value = false
  }
}

async function sendReminder(item: FollowUp) {
  sendingId.value = item.id
  try {
    const res = await apiFetch<{ success: boolean; data?: { sent: boolean; reason?: string } }>(
      `/api/visits/${item.id}/follow-up-reminder`,
      { method: 'POST' },
    )
    if (res?.success && res.data?.sent) {
      $toast.success('یادآوری ارسال شد')
      await loadAll()
    } else {
      $toast.error(res?.data?.reason || 'ارسال یادآوری ناموفق بود')
    }
  } catch (err) {
    const e = err as { data?: { error?: string } }
    $toast.error(e.data?.error || 'ارسال یادآوری ناموفق بود')
  } finally {
    sendingId.value = null
  }
}

onMounted(() => loadAll())
</script>

<style scoped>
.fu-windows {
  display: flex;
  width: 100%;
}

.fu-windows .app-seg__btn {
  flex: 0 0 auto;
  display: inline-flex;
  align-items: center;
  gap: 5px;
}

.fu-count {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 16px;
  height: 16px;
  padding: 0 4px;
  border-radius: 999px;
  background: var(--app-surface-2);
  color: var(--app-muted);
  font-size: 10px;
  font-weight: 800;
}

.app-seg__btn.active .fu-count {
  background: var(--app-brand-soft);
  color: var(--app-brand-deep);
}

.fu__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.fu__days {
  font-size: 12px;
  font-weight: 700;
  color: var(--app-muted);
}

.fu__days--over {
  color: var(--app-expense);
}

.fu__patient {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-top: 12px;
}

.fu__avatar {
  width: 40px;
  height: 40px;
  font-size: 13px;
}

.fu__pinfo {
  display: flex;
  flex-direction: column;
  gap: 4px;
  min-width: 0;
}

.fu__name {
  font-size: 15px;
  font-weight: 700;
  color: var(--app-text);
}

.fu__meta {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 11.5px;
  color: var(--app-muted);
}

.fu__dates {
  display: flex;
  flex-direction: column;
  gap: 6px;
  margin-top: 12px;
  padding-top: 12px;
  border-top: 1px solid var(--app-border);
}

.fu__date {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 12.5px;
  color: var(--app-text-2);
}

.fu__date--next {
  font-weight: 600;
}

.fu__actions {
  display: flex;
  gap: 8px;
  margin-top: 12px;
}

.fu__send {
  flex: 1 1 auto;
  padding: 10px;
}

.fu__view {
  flex: 0 0 auto;
  padding: 10px 14px;
}

.fu__nophone {
  flex: 1 1 auto;
  justify-content: center;
}
</style>
