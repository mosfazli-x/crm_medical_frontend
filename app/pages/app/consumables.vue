<template>
  <div class="app-rise">
    <!-- Month navigator -->
    <section class="app-card cons-month">
      <button type="button" class="app-iconbtn" aria-label="ماه قبل" @click="shiftMonth(-1)">
        <Icon name="lucide:chevron-right" size="20" />
      </button>
      <button type="button" class="cons-month__label" @click="goToday">
        {{ monthLabel }}
      </button>
      <button type="button" class="app-iconbtn" aria-label="ماه بعد" @click="shiftMonth(1)">
        <Icon name="lucide:chevron-left" size="20" />
      </button>
    </section>

    <!-- Total -->
    <section class="app-card app-pad cons-total app-mt-16">
      <span class="cons-total__label">
        <Icon name="lucide:wallet" size="16" />
        جمع هزینهٔ ماه
      </span>
      <span class="cons-total__value">{{ formatPrice(report?.total ?? 0) }}</span>
      <span class="cons-total__hint">{{ pn(report?.recordedCount ?? 0) }} مورد ثبت‌شده</span>
    </section>

    <!-- Loading -->
    <div v-if="loading" class="app-list app-mt-16" aria-busy="true">
      <div v-for="i in 5" :key="i" class="app-skel" style="height: 64px;" />
    </div>

    <!-- Error -->
    <div v-else-if="error" class="app-empty app-mt-16">
      <span class="app-empty__icon"><Icon name="lucide:triangle-alert" size="26" /></span>
      <p>دریافت گزارش ناموفق بود</p>
      <button type="button" class="app-btn app-btn--ghost" style="width: auto;" @click="loadReport">
        <Icon name="lucide:refresh-cw" size="16" /> تلاش دوباره
      </button>
    </div>

    <!-- Items -->
    <div v-else-if="report?.items?.length" class="app-list app-mt-16">
      <div v-for="row in report.items" :key="row.id" class="app-card app-pad cons-item" :class="{ 'cons-item--inactive': !row.isActive }">
        <span class="cons-item__name">{{ row.name }}</span>
        <input
          v-if="isAdmin"
          v-model.number="row.amount"
          class="cons-item__input"
          type="number"
          min="0"
          inputmode="numeric"
          aria-label="مبلغ"
        >
        <span v-else class="cons-item__amount">{{ formatPrice(row.amount) }}</span>
      </div>
    </div>

    <AppEmpty v-else icon="lucide:receipt" text="موردی برای این ماه ثبت نشده است" />

    <!-- Save (admin) -->
    <button
      v-if="isAdmin && report?.items?.length"
      type="button"
      class="app-btn app-btn--primary app-mt-16"
      :disabled="saving"
      @click="save"
    >
      <Icon :name="saving ? 'lucide:loader-2' : 'lucide:save'" size="16" :class="{ 'app-spin': saving }" />
      ذخیرهٔ تغییرات
    </button>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import moment from 'moment-jalaali'

definePageMeta({ layout: 'app', appTitle: 'مصرفی‌ها', appSubtitle: 'هزینهٔ ماهانهٔ مصرفی‌ها' })

interface ReportRow {
  id: string
  name: string
  isActive: boolean
  amount: number
  notes: string | null
}
interface MonthReport {
  month: string
  total: number
  recordedCount: number
  items: ReportRow[]
}

const { apiFetch } = useApi()
const { $toast } = useNuxtApp()
const { pn } = useLang()
const { formatPrice } = useFormatting()
const { user } = useAuth()

const isAdmin = computed(() => user.value?.role === 'admin_doctor')

const FA_MONTHS = ['فروردین', 'اردیبهشت', 'خرداد', 'تیر', 'مرداد', 'شهریور', 'مهر', 'آبان', 'آذر', 'دی', 'بهمن', 'اسفند']

const year = ref(moment().format('jYYYY'))
const month = ref(moment().format('jMM'))
const selectedMonth = computed(() => `${year.value}-${month.value}`)
const monthLabel = computed(() => `${FA_MONTHS[Number(month.value) - 1] || month.value} ${year.value}`)

const report = ref<MonthReport | null>(null)
const loading = ref(false)
const error = ref(false)
const saving = ref(false)

function shiftMonth(delta: number) {
  let y = Number(year.value)
  let m = Number(month.value) + delta
  if (m < 1) { m = 12; y -= 1 }
  if (m > 12) { m = 1; y += 1 }
  year.value = String(y)
  month.value = String(m).padStart(2, '0')
  void loadReport()
}

function goToday() {
  year.value = moment().format('jYYYY')
  month.value = moment().format('jMM')
  void loadReport()
}

async function loadReport() {
  loading.value = true
  error.value = false
  try {
    const res = await apiFetch<{ success: boolean; data: MonthReport }>(`/api/consumables?month=${selectedMonth.value}`)
    report.value = res?.success ? res.data : null
  } catch {
    error.value = true
    $toast.error('دریافت گزارش مصرفی‌ها ناموفق بود')
  } finally {
    loading.value = false
  }
}

async function save() {
  if (!report.value) return
  const items = report.value.items
    .filter((row) => row.isActive)
    .map((row) => ({ item_id: row.id, amount: Number(row.amount) || 0, notes: (row.notes || '').trim() || null }))
  saving.value = true
  try {
    const res = await apiFetch<{ success: boolean; data: MonthReport }>('/api/consumables/expenses', {
      method: 'PUT',
      body: { month: selectedMonth.value, items },
    })
    if (res?.success) {
      report.value = res.data
      $toast.success('ذخیره شد')
    } else {
      $toast.error('ذخیره ناموفق بود')
    }
  } catch (err) {
    const e = err as { data?: { error?: string } }
    $toast.error(e.data?.error || 'ذخیره ناموفق بود')
  } finally {
    saving.value = false
  }
}

onMounted(() => loadReport())
</script>

<style scoped>
.cons-month {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 10px 12px;
}

.cons-month__label {
  flex: 1 1 auto;
  border: none;
  background: transparent;
  font-family: inherit;
  font-size: 14px;
  font-weight: 800;
  color: var(--app-text);
  cursor: pointer;
}

.cons-total {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.cons-total__label {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 12.5px;
  font-weight: 600;
  color: var(--app-muted);
}

.cons-total__value {
  font-size: 22px;
  font-weight: 800;
  color: var(--app-text);
}

.cons-total__hint {
  font-size: 11.5px;
  color: var(--app-muted);
}

.cons-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 12px 14px;
}

.cons-item--inactive {
  opacity: 0.55;
}

.cons-item__name {
  flex: 1 1 auto;
  font-size: 13.5px;
  font-weight: 600;
  color: var(--app-text);
}

.cons-item__amount {
  font-size: 13.5px;
  font-weight: 800;
  color: var(--app-text-2);
}

.cons-item__input {
  width: 120px;
  padding: 8px 10px;
  border-radius: 10px;
  border: 1px solid var(--app-border);
  background: var(--app-surface);
  color: var(--app-text);
  font-family: inherit;
  font-size: 13.5px;
  text-align: end;
  outline: none;
}

.cons-item__input:focus {
  border-color: var(--app-brand);
  box-shadow: 0 0 0 3px var(--app-brand-soft);
}
</style>
