<template>
  <div class="app-rise">
    <!-- Actions -->
    <div class="sc-actions">
      <button type="button" class="app-btn app-btn--primary" @click="openResult">
        <Icon name="lucide:file-plus" size="16" />
        ثبت نتیجه
      </button>
      <button type="button" class="app-btn app-btn--ghost" @click="openSchedule">
        <Icon name="lucide:calendar-plus" size="16" />
        زمان‌بندی
      </button>
    </div>

    <!-- Metrics -->
    <section class="app-grid-2 app-mt-16">
      <div v-for="m in metrics" :key="m.key" class="app-stat">
        <span class="app-stat__label"><Icon :name="m.icon" size="15" /> {{ m.label }}</span>
        <span class="app-stat__value" :class="m.class">{{ pn(m.value) }}</span>
      </div>
    </section>

    <!-- Tabs -->
    <div class="app-seg sc-tabs app-mt-16">
      <button
        v-for="t in tabs"
        :key="t.key"
        type="button"
        class="app-seg__btn"
        :class="{ active: activeTab === t.key }"
        @click="activeTab = t.key"
      >
        {{ t.label }}
      </button>
    </div>

    <!-- Search -->
    <div class="app-search app-mt-16">
      <Icon class="app-search__icon" name="lucide:search" size="18" />
      <input
        v-model="searchQuery"
        class="app-input"
        type="search"
        placeholder="جستجوی بیمار یا نوع غربالگری…"
        aria-label="جستجوی غربالگری"
      >
    </div>

    <!-- Loading -->
    <div v-if="loading" class="app-list app-mt-16" aria-busy="true">
      <div v-for="i in 4" :key="i" class="app-skel" style="height: 92px;" />
    </div>

    <!-- Error -->
    <div v-else-if="error" class="app-empty app-mt-16">
      <span class="app-empty__icon"><Icon name="lucide:triangle-alert" size="26" /></span>
      <p>دریافت غربالگری‌ها ناموفق بود</p>
      <button type="button" class="app-btn app-btn--ghost" style="width: auto;" @click="fetchAll">
        <Icon name="lucide:refresh-cw" size="16" />
        تلاش دوباره
      </button>
    </div>

    <!-- Empty -->
    <AppEmpty v-else-if="isEmpty" icon="lucide:shield-check" text="موردی برای نمایش وجود ندارد" />

    <!-- List -->
    <div v-else class="app-list app-mt-16">
      <!-- Schedules -->
      <template v-if="activeTab !== 'results'">
        <article
          v-for="s in filteredSchedules"
          :key="s.id"
          class="app-card app-pad sc"
          :class="{ 'sc--overdue': isOverdue(s) }"
        >
          <div class="sc__head">
            <h3 class="sc__patient">{{ patientName(s) }}</h3>
            <span class="app-pill" :class="statusPill(s.status)">{{ statusLabel(s.status) }}</span>
          </div>
          <div class="sc__meta">
            <span class="app-pill app-pill--indigo">{{ typeLabel(s.screeningType) }}</span>
            <span v-if="s.riskLevel" class="app-pill" :class="riskPill(s.riskLevel)">{{ riskLabel(s.riskLevel) }}</span>
          </div>
          <div class="sc__foot">
            <span class="sc__date">
              <Icon name="lucide:calendar-clock" size="13" />
              سررسید: {{ s.dueDate ? formatGregorianDate(s.dueDate) : '—' }}
            </span>
            <NuxtLink v-if="s.patientId" :to="`/app/patients/${s.patientId}`" class="app-iconbtn" aria-label="پرونده">
              <Icon name="lucide:chevron-left" size="17" />
            </NuxtLink>
          </div>
        </article>
      </template>

      <!-- Results -->
      <template v-else>
        <article v-for="r in filteredResults" :key="r.id" class="app-card app-pad sc">
          <div class="sc__head">
            <h3 class="sc__patient">{{ patientName(r) }}</h3>
            <span class="app-pill app-pill--indigo">{{ typeLabel(r.screeningType) }}</span>
          </div>
          <p v-if="r.result" class="sc__result">{{ r.result }}</p>
          <div class="sc__foot">
            <span class="sc__date">
              <Icon name="lucide:calendar-check" size="13" />
              {{ r.performedDate ? formatGregorianDate(r.performedDate) : '—' }}
            </span>
            <span v-if="r.nextDueDate" class="sc__date sc__date--next">
              بعدی: {{ formatGregorianDate(r.nextDueDate) }}
            </span>
          </div>
        </article>
      </template>
    </div>

    <!-- Create result sheet -->
    <AppSheet v-model="resultOpen" title="ثبت نتیجه غربالگری">
      <div class="sc-form">
        <AppField label="بیمار" required>
          <div v-if="formPatient" class="sc-chip">
            <span>{{ patientName(formPatient) }}</span>
            <button type="button" class="sc-chip__x" aria-label="تغییر" @click="formPatient = null">
              <Icon name="lucide:x" size="13" />
            </button>
          </div>
          <button v-else type="button" class="app-btn app-btn--ghost" @click="patientSearchOpen = true">
            <Icon name="lucide:search" size="15" /> انتخاب بیمار
          </button>
        </AppField>

        <AppField label="نوع غربالگری" required>
          <select v-model="resultForm.screening_type" class="sc-select">
            <option value="" disabled>انتخاب کنید…</option>
            <option v-for="t in screeningTypes" :key="t.value" :value="t.value">{{ t.label }}</option>
          </select>
        </AppField>

        <AppField label="نتیجه" required>
          <textarea v-model="resultForm.result" class="sc-textarea" rows="3" placeholder="نتیجهٔ غربالگری…" />
        </AppField>

        <div class="sc-grid">
          <AppField label="تاریخ انجام">
            <input v-model="resultForm.performed_date" class="sc-select" type="date">
          </AppField>
          <AppField label="سررسید بعدی">
            <input v-model="resultForm.next_due_date" class="sc-select" type="date">
          </AppField>
        </div>

        <AppField label="مرکز">
          <input v-model="resultForm.facility_name" class="sc-select" type="text" placeholder="نام مرکز (اختیاری)">
        </AppField>
      </div>
      <template #footer>
        <button type="button" class="app-btn app-btn--ghost" @click="resultOpen = false">انصراف</button>
        <button type="button" class="app-btn app-btn--primary" :disabled="saving" @click="submitResult">
          <Icon v-if="saving" name="lucide:loader-2" size="16" class="app-spin" />
          ذخیره
        </button>
      </template>
    </AppSheet>

    <!-- Create schedule sheet -->
    <AppSheet v-model="scheduleOpen" title="زمان‌بندی غربالگری">
      <div class="sc-form">
        <AppField label="بیمار" required>
          <div v-if="formPatient" class="sc-chip">
            <span>{{ patientName(formPatient) }}</span>
            <button type="button" class="sc-chip__x" aria-label="تغییر" @click="formPatient = null">
              <Icon name="lucide:x" size="13" />
            </button>
          </div>
          <button v-else type="button" class="app-btn app-btn--ghost" @click="patientSearchOpen = true">
            <Icon name="lucide:search" size="15" /> انتخاب بیمار
          </button>
        </AppField>

        <AppField label="نوع غربالگری" required>
          <select v-model="scheduleForm.screening_type" class="sc-select">
            <option value="" disabled>انتخاب کنید…</option>
            <option v-for="t in screeningTypes" :key="t.value" :value="t.value">{{ t.label }}</option>
          </select>
        </AppField>

        <AppField label="سررسید" required>
          <input v-model="scheduleForm.due_date" class="sc-select" type="date">
        </AppField>

        <AppField label="سطح ریسک">
          <select v-model="scheduleForm.risk_level" class="sc-select">
            <option :value="null">نامشخص</option>
            <option value="normal">طبیعی</option>
            <option value="elevated">کمی بالا</option>
            <option value="high">بالا</option>
          </select>
        </AppField>
      </div>
      <template #footer>
        <button type="button" class="app-btn app-btn--ghost" @click="scheduleOpen = false">انصراف</button>
        <button type="button" class="app-btn app-btn--primary" :disabled="saving" @click="submitSchedule">
          <Icon v-if="saving" name="lucide:loader-2" size="16" class="app-spin" />
          ذخیره
        </button>
      </template>
    </AppSheet>

    <PatientSearchDialog v-model="patientSearchOpen" @select="onPatientSelected" />
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'

definePageMeta({ layout: 'app', appTitle: 'غربالگری', appSubtitle: 'برنامه‌ها و نتایج غربالگری' })

interface ScheduleItem {
  id: string
  patientId?: string
  screeningType: string
  dueDate: string | null
  status: string
  riskLevel?: string | null
  patientFirstName?: string
  patientLastName?: string
  patientNationalId?: string
}
interface ResultItem {
  id: string
  patientId?: string
  screeningType: string
  performedDate: string | null
  result?: string | null
  nextDueDate?: string | null
  patientFirstName?: string
  patientLastName?: string
  patientNationalId?: string
}
interface PatientOption {
  id: string
  firstName?: string | null
  lastName?: string | null
  nationalId?: string | null
}

const { apiFetch } = useApi()
const { $toast } = useNuxtApp()
const { pn } = useLang()
const { formatGregorianDate } = useFormatting()

const schedules = ref<ScheduleItem[]>([])
const results = ref<ResultItem[]>([])
const loading = ref(true)
const error = ref(false)
const searchQuery = ref('')
const activeTab = ref<'all' | 'upcoming' | 'overdue' | 'results'>('all')

const screeningTypes = [
  { value: 'pap_smear', label: 'پاپ‌اسمیر' },
  { value: 'hpv_test', label: 'تست HPV' },
  { value: 'mammography', label: 'ماموگرافی' },
  { value: 'bone_density', label: 'تراکم استخوان (DEXA)' },
  { value: 'pelvic_ultrasound', label: 'سونوگرافی لگن' },
  { value: 'sti_screening', label: 'غربالگری عفونت‌های جنسی' },
  { value: 'colposcopy', label: 'کولپوسکوپی' },
  { value: 'other', label: 'سایر' },
]
const typeLabel = (key: string) => screeningTypes.find((t) => t.value === key)?.label || key

const STATUS: Record<string, { label: string; pill: string }> = {
  pending: { label: 'در انتظار', pill: 'app-pill--amber' },
  completed: { label: 'تکمیل‌شده', pill: 'app-pill--green' },
  overdue: { label: 'گذشته', pill: 'app-pill--rose' },
  cancelled: { label: 'لغو شده', pill: 'app-pill--neutral' },
  rescheduled: { label: 'باززمان‌بندی', pill: 'app-pill--indigo' },
}
const statusLabel = (s: string) => STATUS[s]?.label || s
const statusPill = (s: string) => STATUS[s]?.pill || 'app-pill--neutral'

const riskLabel = (level: string) =>
  level === 'high' ? 'ریسک بالا' : level === 'elevated' ? 'ریسک متوسط' : 'طبیعی'
const riskPill = (level: string) =>
  level === 'high' ? 'app-pill--rose' : level === 'elevated' ? 'app-pill--amber' : 'app-pill--green'

const todayStr = computed(() => {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
})

function addDays(dateStr: string, days: number): string {
  const [y, m, d] = dateStr.split('-').map(Number)
  const dt = new Date(y, m - 1, d)
  dt.setDate(dt.getDate() + days)
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`
}

const upcoming = computed(() =>
  schedules.value.filter((s) => s.status === 'pending' && s.dueDate && s.dueDate >= todayStr.value && s.dueDate <= addDays(todayStr.value, 30)),
)
const overdue = computed(() =>
  schedules.value.filter((s) => s.status === 'pending' && s.dueDate && s.dueDate < todayStr.value),
)
const isOverdue = (s: ScheduleItem) => s.status === 'pending' && !!s.dueDate && s.dueDate < todayStr.value

const completedThisMonth = computed(() => {
  const now = new Date()
  const monthStart = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-01`
  return results.value.filter((r) => (r.performedDate || '') >= monthStart).length
})

const metrics = computed(() => [
  { key: 'total', icon: 'lucide:shield', label: 'کل برنامه‌ها', value: schedules.value.length, class: '' },
  { key: 'due', icon: 'lucide:clock', label: 'نزدیک سررسید', value: upcoming.value.length, class: '' },
  { key: 'late', icon: 'lucide:alert-triangle', label: 'گذشته', value: overdue.value.length, class: 'app-stat__value--expense' },
  { key: 'done', icon: 'lucide:check-check', label: 'انجام‌شده (ماه)', value: completedThisMonth.value, class: 'app-stat__value--income' },
])

const tabs = [
  { key: 'all' as const, label: 'همه' },
  { key: 'upcoming' as const, label: 'نزدیک' },
  { key: 'overdue' as const, label: 'گذشته' },
  { key: 'results' as const, label: 'نتایج' },
]

function matchesQuery(item: ScheduleItem | ResultItem): boolean {
  const q = searchQuery.value.trim().toLowerCase()
  if (!q) return true
  const name = [item.patientFirstName, item.patientLastName].filter(Boolean).join(' ').toLowerCase()
  return (
    name.includes(q) ||
    (item.patientNationalId || '').toLowerCase().includes(q) ||
    typeLabel(item.screeningType).toLowerCase().includes(q) ||
    ((item as ResultItem).result || '').toLowerCase().includes(q)
  )
}

const filteredSchedules = computed<ScheduleItem[]>(() => {
  const base = activeTab.value === 'upcoming'
    ? upcoming.value
    : activeTab.value === 'overdue'
      ? overdue.value
      : schedules.value
  return base.filter(matchesQuery)
})

const filteredResults = computed<ResultItem[]>(() => results.value.filter(matchesQuery))

const isEmpty = computed(() =>
  activeTab.value === 'results' ? !filteredResults.value.length : !filteredSchedules.value.length,
)

function patientName(p: { patientFirstName?: string; patientLastName?: string } | PatientOption): string {
  const first = (p as ScheduleItem).patientFirstName ?? (p as PatientOption).firstName ?? ''
  const last = (p as ScheduleItem).patientLastName ?? (p as PatientOption).lastName ?? ''
  return `${first} ${last}`.trim() || 'بیمار'
}

// ── Create flows ──────────────────────────────────────
const patientSearchOpen = ref(false)
const formPatient = ref<PatientOption | null>(null)
const saving = ref(false)

const resultOpen = ref(false)
const scheduleOpen = ref(false)

const resultForm = ref({
  screening_type: '',
  result: '',
  performed_date: todayStr.value,
  next_due_date: '',
  facility_name: '',
})
const scheduleForm = ref({
  screening_type: '',
  due_date: '',
  risk_level: null as string | null,
})

function onPatientSelected(p: PatientOption) {
  formPatient.value = p
}

function openResult() {
  formPatient.value = null
  resultForm.value = { screening_type: '', result: '', performed_date: todayStr.value, next_due_date: '', facility_name: '' }
  resultOpen.value = true
}

function openSchedule() {
  formPatient.value = null
  scheduleForm.value = { screening_type: '', due_date: '', risk_level: null }
  scheduleOpen.value = true
}

async function submitResult() {
  if (!formPatient.value || !resultForm.value.screening_type || !resultForm.value.result.trim()) {
    $toast.error('بیمار، نوع غربالگری و نتیجه الزامی است')
    return
  }
  saving.value = true
  try {
    const res = await apiFetch<{ success: boolean; error?: string }>('/api/screening/results', {
      method: 'POST',
      body: {
        patient_id: formPatient.value.id,
        screening_type: resultForm.value.screening_type,
        result: resultForm.value.result.trim(),
        performed_date: resultForm.value.performed_date || undefined,
        next_due_date: resultForm.value.next_due_date || undefined,
        facility_name: resultForm.value.facility_name.trim() || undefined,
      },
    })
    if (res?.success) {
      $toast.success('نتیجه ثبت شد')
      resultOpen.value = false
      await fetchAll()
    } else {
      $toast.error(res?.error || 'ثبت نتیجه ناموفق بود')
    }
  } catch (err) {
    const e = err as { data?: { error?: string } }
    $toast.error(e.data?.error || 'ثبت نتیجه ناموفق بود')
  } finally {
    saving.value = false
  }
}

async function submitSchedule() {
  if (!formPatient.value || !scheduleForm.value.screening_type || !scheduleForm.value.due_date) {
    $toast.error('بیمار، نوع غربالگری و سررسید الزامی است')
    return
  }
  saving.value = true
  try {
    const res = await apiFetch<{ success: boolean; error?: string }>('/api/screening/schedules', {
      method: 'POST',
      body: {
        patient_id: formPatient.value.id,
        screening_type: scheduleForm.value.screening_type,
        due_date: scheduleForm.value.due_date,
        risk_level: scheduleForm.value.risk_level || undefined,
      },
    })
    if (res?.success) {
      $toast.success('زمان‌بندی ثبت شد')
      scheduleOpen.value = false
      await fetchAll()
    } else {
      $toast.error(res?.error || 'ثبت زمان‌بندی ناموفق بود')
    }
  } catch (err) {
    const e = err as { data?: { error?: string } }
    $toast.error(e.data?.error || 'ثبت زمان‌بندی ناموفق بود')
  } finally {
    saving.value = false
  }
}

async function fetchAll() {
  loading.value = true
  error.value = false
  try {
    const [schedulesRes, resultsRes] = await Promise.all([
      apiFetch<{ success: boolean; data: ScheduleItem[] }>('/api/screening/schedules'),
      apiFetch<{ success: boolean; data: ResultItem[] }>('/api/screening/results'),
    ])
    schedules.value = schedulesRes?.success ? (schedulesRes.data || []) : []
    results.value = resultsRes?.success ? (resultsRes.data || []) : []
  } catch {
    error.value = true
    $toast.error('دریافت غربالگری‌ها ناموفق بود')
  } finally {
    loading.value = false
  }
}

onMounted(() => fetchAll())
</script>

<style scoped>
.sc-actions {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 10px;
}

.sc-tabs {
  display: flex;
  width: 100%;
}

.sc-tabs .app-seg__btn {
  flex: 1 1 0;
}

.sc__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.sc__patient {
  margin: 0;
  font-size: 14.5px;
  font-weight: 700;
  color: var(--app-text);
}

.sc__meta {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-top: 10px;
}

.sc__result {
  margin: 10px 0 0;
  font-size: 13px;
  line-height: 1.7;
  color: var(--app-text-2);
}

.sc__foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-top: 12px;
  padding-top: 12px;
  border-top: 1px solid var(--app-border);
}

.sc__date {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 12px;
  color: var(--app-muted);
}

.sc__date--next {
  color: var(--app-text-2);
  font-weight: 600;
}

.sc--overdue {
  border-color: var(--app-expense);
}

.sc-form {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.sc-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
}

.sc-select,
.sc-textarea {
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

.sc-textarea {
  line-height: 1.7;
  resize: vertical;
}

.sc-select:focus,
.sc-textarea:focus {
  border-color: var(--app-brand);
  box-shadow: 0 0 0 3px var(--app-brand-soft);
}

.sc-chip {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 9px 12px;
  border-radius: 12px;
  background: var(--app-brand-soft);
  color: var(--app-brand-deep);
  font-size: 13px;
  font-weight: 700;
}

.sc-chip__x {
  display: inline-flex;
  border: none;
  background: transparent;
  color: inherit;
  cursor: pointer;
}
</style>
