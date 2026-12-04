<template>
  <div class="app-rise">
    <!-- Tabs -->
    <div class="app-seg acc-tabs">
      <button type="button" class="app-seg__btn" :class="{ active: tab === 'accounts' }" @click="tab = 'accounts'">حساب‌ها</button>
      <button type="button" class="app-seg__btn" :class="{ active: tab === 'journal' }" @click="tab = 'journal'">روزنامه</button>
      <button v-if="isAdmin" type="button" class="app-seg__btn" :class="{ active: tab === 'reports' }" @click="openReports">گزارش‌ها</button>
    </div>

    <!-- ═══════ Accounts ═══════ -->
    <template v-if="tab === 'accounts'">
      <div class="app-search app-mt-16">
        <Icon class="app-search__icon" name="lucide:search" size="18" />
        <input v-model="accountQuery" class="app-input" type="search" placeholder="جستجوی کد یا نام حساب…" aria-label="جستجو">
      </div>

      <div class="app-seg acc-type app-mt-8">
        <button
          v-for="seg in typeSegments"
          :key="seg.value"
          type="button"
          class="app-seg__btn"
          :class="{ active: typeFilter === seg.value }"
          @click="typeFilter = seg.value"
        >
          {{ seg.label }}
        </button>
      </div>

      <div v-if="accountsLoading" class="app-list app-mt-16" aria-busy="true">
        <div v-for="i in 4" :key="i" class="app-skel" style="height: 64px;" />
      </div>
      <AppEmpty v-else-if="!filteredAccounts.length" icon="lucide:book-open" text="حسابی یافت نشد" />
      <div v-else class="app-list app-mt-16">
        <div v-for="a in filteredAccounts" :key="a.id" class="app-card app-pad acc-acc">
          <span class="acc-acc__code" dir="ltr">{{ a.code }}</span>
          <span class="app-row__body">
            <span class="app-row__title">{{ a.name }}</span>
            <span class="app-row__sub">{{ typeLabel(a.type) }}</span>
          </span>
          <span class="app-pill" :class="typePill(a.type)">{{ typeLabel(a.type) }}</span>
        </div>
      </div>
    </template>

    <!-- ═══════ Journal ═══════ -->
    <template v-else-if="tab === 'journal'">
      <div v-if="journalLoading" class="app-list app-mt-16" aria-busy="true">
        <div v-for="i in 4" :key="i" class="app-skel" style="height: 84px;" />
      </div>
      <div v-else-if="journalError" class="app-empty app-mt-16">
        <span class="app-empty__icon"><Icon name="lucide:triangle-alert" size="26" /></span>
        <p>دریافت روزنامه ناموفق بود</p>
        <button type="button" class="app-btn app-btn--ghost" style="width: auto;" @click="fetchJournal">
          <Icon name="lucide:refresh-cw" size="16" /> تلاش دوباره
        </button>
      </div>
      <AppEmpty v-else-if="!journal.length" icon="lucide:book-open" text="سندی ثبت نشده است" />
      <div v-else class="app-list app-mt-16">
        <button v-for="j in journal" :key="j.id" type="button" class="app-card app-pad acc-j" @click="openEntry(j)">
          <div class="acc-j__head">
            <span class="acc-j__num" dir="ltr">#{{ j.entryNumber }}</span>
            <span class="acc-j__date">{{ formatJalaliDateShort(j.entryDate) }}</span>
          </div>
          <p class="acc-j__desc">{{ j.description }}</p>
          <div class="acc-j__foot">
            <span>بدهکار: {{ formatPrice(j.totalDebit) }}</span>
            <span>بستانکار: {{ formatPrice(j.totalCredit) }}</span>
          </div>
        </button>
      </div>
    </template>

    <!-- ═══════ Reports ═══════ -->
    <template v-else>
      <div class="app-seg acc-period app-mt-16">
        <button
          v-for="p in periodOptions"
          :key="p.value"
          type="button"
          class="app-seg__btn"
          :class="{ active: period === p.value }"
          @click="setPeriod(p.value)"
        >
          {{ p.label }}
        </button>
      </div>

      <div v-if="period === 'custom'" class="acc-grid app-mt-8">
        <AppField label="از تاریخ"><input v-model="customFrom" class="acc-input" type="date"></AppField>
        <AppField label="تا تاریخ"><input v-model="customTo" class="acc-input" type="date"></AppField>
      </div>

      <div v-if="reportLoading" class="app-list app-mt-16" aria-busy="true">
        <div v-for="i in 4" :key="i" class="app-skel" style="height: 72px;" />
      </div>
      <div v-else-if="!report" class="app-empty app-mt-16">
        <span class="app-empty__icon"><Icon name="lucide:bar-chart-3" size="26" /></span>
        <p>گزارشی برای نمایش نیست</p>
        <button type="button" class="app-btn app-btn--ghost" style="width: auto;" @click="loadReport">
          <Icon name="lucide:refresh-cw" size="16" /> بارگذاری گزارش
        </button>
      </div>
      <template v-else>
        <section class="app-grid-2 app-mt-16">
          <div class="app-stat">
            <span class="app-stat__label">درآمد</span>
            <span class="app-stat__value app-stat__value--income">{{ formatPrice(report.summary.totalRevenue) }}</span>
          </div>
          <div class="app-stat">
            <span class="app-stat__label">هزینه</span>
            <span class="app-stat__value app-stat__value--expense">{{ formatPrice(report.summary.totalExpense) }}</span>
          </div>
          <div class="app-stat">
            <span class="app-stat__label">سود خالص</span>
            <span class="app-stat__value">{{ formatPrice(report.summary.netIncome) }}</span>
          </div>
          <div class="app-stat">
            <span class="app-stat__label">تعداد اسناد</span>
            <span class="app-stat__value">{{ pn(report.summary.transactionCount) }}</span>
          </div>
        </section>

        <div class="app-section app-mt-16"><h2>صورت سود و زیان</h2></div>
        <section class="app-card app-pad acc-stmt">
          <p class="acc-stmt__group">درآمد</p>
          <div v-for="row in report.incomeStatement.revenue.accounts" :key="`r-${row.id}`" class="acc-stmt__row">
            <span>{{ row.name }}</span>
            <span>{{ formatPrice(row.balance) }}</span>
          </div>
          <div class="acc-stmt__row acc-stmt__row--total">
            <span>جمع درآمد</span>
            <span>{{ formatPrice(report.incomeStatement.revenue.total) }}</span>
          </div>
          <p class="acc-stmt__group">هزینه</p>
          <div v-for="row in report.incomeStatement.expense.accounts" :key="`e-${row.id}`" class="acc-stmt__row">
            <span>{{ row.name }}</span>
            <span>{{ formatPrice(row.balance) }}</span>
          </div>
          <div class="acc-stmt__row acc-stmt__row--total">
            <span>جمع هزینه</span>
            <span>{{ formatPrice(report.incomeStatement.expense.total) }}</span>
          </div>
        </section>

        <div v-if="report.trialBalance.length" class="app-section app-mt-16"><h2>تراز آزمایشی</h2></div>
        <div v-if="report.trialBalance.length" class="app-list app-mt-8">
          <div v-for="row in report.trialBalance" :key="row.id" class="app-card app-pad acc-tb">
            <span class="acc-tb__name">{{ row.name }}</span>
            <span class="acc-tb__bal">{{ formatPrice(row.balance) }}</span>
          </div>
        </div>
      </template>
    </template>

    <!-- Journal entry detail -->
    <AppSheet v-model="entryOpen" :title="entryDetail ? `#${entryDetail.entryNumber}` : ''" :subtitle="entryDetail?.description || ''">
      <div v-if="entryLoading" class="app-list">
        <div class="app-skel" style="height: 64px;" />
      </div>
      <div v-else-if="entryDetail" class="acc-lines">
        <div v-for="line in entryDetail.lines" :key="line.id" class="acc-line">
          <div class="acc-line__top">
            <span class="acc-line__acct">{{ line.accountCode }} — {{ line.accountName }}</span>
          </div>
          <div class="acc-line__nums">
            <span v-if="Number(line.debit)">بدهکار {{ formatPrice(line.debit) }}</span>
            <span v-if="Number(line.credit)">بستانکار {{ formatPrice(line.credit) }}</span>
          </div>
          <p v-if="line.description" class="acc-line__desc">{{ line.description }}</p>
        </div>
      </div>
    </AppSheet>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'

definePageMeta({ layout: 'app', appTitle: 'حسابداری', appSubtitle: 'حساب‌ها، روزنامه و گزارش‌ها' })

type AccountType = 'asset' | 'liability' | 'equity' | 'revenue' | 'expense'
type Period = 'daily' | 'weekly' | 'monthly' | 'annual' | 'custom'

interface AccountRow { id: string; code: string; name: string; type: AccountType; isActive: boolean | null }
interface JournalListRow {
  id: string; entryNumber: string; entryDate: string; description: string
  totalDebit: string; totalCredit: string; lineCount: number | string
}
interface JournalLineRow { id: string; accountCode: string | null; accountName: string | null; debit: string; credit: string; description: string | null }
interface JournalDetailRow { id: string; entryNumber: string; description: string; lines: JournalLineRow[] }
interface ReportAccountRow { id: string; name: string; balance: string }
interface ReportSection { accounts: ReportAccountRow[]; total: number }
interface PeriodReport {
  summary: { totalRevenue: number; totalExpense: number; netIncome: number; transactionCount: number }
  incomeStatement: { revenue: ReportSection; expense: ReportSection; netIncome: number }
  trialBalance: { id: string; name: string; balance: string }[]
}

const { apiFetch } = useApi()
const { $toast } = useNuxtApp()
const { pn } = useLang()
const { formatPrice, formatJalaliDateShort } = useFormatting()
const { user } = useAuth()

const isAdmin = computed(() => user.value?.role === 'admin_doctor')
const tab = ref<'accounts' | 'journal' | 'reports'>('accounts')

// ── Accounts ──────────────────────────────────────────
const accounts = ref<AccountRow[]>([])
const accountsLoading = ref(false)
const accountQuery = ref('')
const typeFilter = ref<AccountType | 'all'>('all')

const TYPE_LABELS: Record<AccountType, string> = {
  asset: 'دارایی', liability: 'بدهی', equity: 'سرمایه', revenue: 'درآمد', expense: 'هزینه',
}
const typeLabel = (t: AccountType) => TYPE_LABELS[t] || t
const typePill = (t: AccountType) =>
  ({ asset: 'app-pill--indigo', liability: 'app-pill--rose', equity: 'app-pill--teal', revenue: 'app-pill--green', expense: 'app-pill--amber' })[t] || 'app-pill--neutral'

const typeSegments = [
  { value: 'all' as const, label: 'همه' },
  { value: 'asset' as const, label: 'دارایی' },
  { value: 'liability' as const, label: 'بدهی' },
  { value: 'equity' as const, label: 'سرمایه' },
  { value: 'revenue' as const, label: 'درآمد' },
  { value: 'expense' as const, label: 'هزینه' },
]

const filteredAccounts = computed(() => {
  const q = accountQuery.value.trim().toLowerCase()
  return accounts.value.filter((a) => {
    if (typeFilter.value !== 'all' && a.type !== typeFilter.value) return false
    if (!q) return true
    return a.code.toLowerCase().includes(q) || a.name.toLowerCase().includes(q)
  })
})

async function fetchAccounts() {
  accountsLoading.value = true
  try {
    const res = await apiFetch<{ success: boolean; data: AccountRow[] }>('/api/accounting/accounts')
    accounts.value = res?.success ? (res.data || []) : []
  } catch {
    accounts.value = []
    $toast.error('دریافت حساب‌ها ناموفق بود')
  } finally {
    accountsLoading.value = false
  }
}

// ── Journal ───────────────────────────────────────────
const journal = ref<JournalListRow[]>([])
const journalLoading = ref(false)
const journalError = ref(false)
const entryOpen = ref(false)
const entryLoading = ref(false)
const entryDetail = ref<JournalDetailRow | null>(null)

async function fetchJournal() {
  journalLoading.value = true
  journalError.value = false
  try {
    const res = await apiFetch<{ success: boolean; data: JournalListRow[] }>('/api/accounting/journal-entries')
    journal.value = res?.success ? (res.data || []) : []
  } catch {
    journalError.value = true
    $toast.error('دریافت روزنامه ناموفق بود')
  } finally {
    journalLoading.value = false
  }
}

async function openEntry(row: JournalListRow) {
  entryDetail.value = null
  entryOpen.value = true
  entryLoading.value = true
  try {
    const res = await apiFetch<{ success: boolean; data: JournalDetailRow }>(`/api/accounting/journal-entries/${row.id}`)
    entryDetail.value = res?.success ? res.data : null
  } catch {
    $toast.error('دریافت سند ناموفق بود')
  } finally {
    entryLoading.value = false
  }
}

// ── Reports ───────────────────────────────────────────
const period = ref<Period>('monthly')
const customFrom = ref('')
const customTo = ref('')
const report = ref<PeriodReport | null>(null)
const reportLoading = ref(false)

const periodOptions: { value: Period; label: string }[] = [
  { value: 'daily', label: 'روزانه' },
  { value: 'weekly', label: 'هفتگی' },
  { value: 'monthly', label: 'ماهانه' },
  { value: 'annual', label: 'سالانه' },
  { value: 'custom', label: 'بازه' },
]

function openReports() {
  tab.value = 'reports'
  if (!report.value) void loadReport()
}

function setPeriod(p: Period) {
  period.value = p
  if (p !== 'custom') void loadReport()
}

async function loadReport() {
  if (period.value === 'custom' && (!customFrom.value || !customTo.value)) {
    $toast.error('بازه تاریخ را انتخاب کنید')
    return
  }
  reportLoading.value = true
  try {
    const params = new URLSearchParams({ period: period.value })
    if (period.value === 'custom') {
      params.set('start_date', customFrom.value)
      params.set('end_date', customTo.value)
    }
    const res = await apiFetch<{ success: boolean; data: PeriodReport }>(`/api/accounting/reports/period?${params}`)
    report.value = res?.success ? res.data : null
  } catch {
    $toast.error('دریافت گزارش ناموفق بود')
  } finally {
    reportLoading.value = false
  }
}

onMounted(() => {
  void fetchAccounts()
  void fetchJournal()
})
</script>

<style scoped>
.acc-tabs {
  display: flex;
  width: 100%;
}

.acc-tabs .app-seg__btn {
  flex: 1 1 0;
}

.acc-type {
  display: flex;
  width: 100%;
}

.acc-type .app-seg__btn {
  flex: 0 0 auto;
}

.acc-acc {
  display: flex;
  align-items: center;
  gap: 12px;
}

.acc-acc__code {
  flex: 0 0 auto;
  min-width: 44px;
  font-size: 13px;
  font-weight: 800;
  color: var(--app-muted);
}

.acc-j {
  display: flex;
  flex-direction: column;
  width: 100%;
  text-align: start;
  cursor: pointer;
}

.acc-j__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.acc-j__num {
  font-size: 13px;
  font-weight: 800;
  color: var(--app-text);
}

.acc-j__date {
  font-size: 11.5px;
  color: var(--app-muted);
}

.acc-j__desc {
  margin: 6px 0 0;
  font-size: 12.5px;
  color: var(--app-text-2);
}

.acc-j__foot {
  display: flex;
  gap: 12px;
  margin-top: 8px;
  font-size: 11.5px;
  color: var(--app-muted);
}

.acc-period {
  display: flex;
  width: 100%;
}

.acc-period .app-seg__btn {
  flex: 1 1 0;
}

.acc-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
}

.acc-input {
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

.acc-stmt__group {
  margin: 12px 0 6px;
  font-size: 12px;
  font-weight: 800;
  color: var(--app-muted);
}

.acc-stmt__row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 6px 0;
  font-size: 13px;
  color: var(--app-text-2);
}

.acc-stmt__row--total {
  border-top: 1px solid var(--app-border);
  margin-top: 4px;
  padding-top: 8px;
  font-weight: 800;
  color: var(--app-text);
}

.acc-tb {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.acc-tb__name {
  font-size: 13px;
  color: var(--app-text);
}

.acc-tb__bal {
  font-size: 13px;
  font-weight: 700;
  color: var(--app-text-2);
}

.acc-lines {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.acc-line {
  padding: 10px 12px;
  border-radius: 12px;
  border: 1px solid var(--app-border);
}

.acc-line__acct {
  font-size: 13px;
  font-weight: 700;
  color: var(--app-text);
}

.acc-line__nums {
  display: flex;
  gap: 12px;
  margin-top: 4px;
  font-size: 12px;
  color: var(--app-text-2);
}

.acc-line__desc {
  margin: 6px 0 0;
  font-size: 11.5px;
  color: var(--app-muted);
}
</style>
