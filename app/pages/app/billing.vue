<template>
  <div class="app-rise">
    <!-- Summary -->
    <section class="bil-sum">
      <div class="app-stat">
        <span class="app-stat__label"><Icon name="lucide:receipt" size="14" /> کل صورتحساب</span>
        <span class="app-stat__value">{{ formatPrice(totalBilled) }}</span>
      </div>
      <div class="app-stat">
        <span class="app-stat__label"><Icon name="lucide:check-check" size="14" /> وصول‌شده</span>
        <span class="app-stat__value app-stat__value--income">{{ formatPrice(totalCollected) }}</span>
      </div>
      <div class="app-stat">
        <span class="app-stat__label"><Icon name="lucide:clock" size="14" /> در انتظار</span>
        <span class="app-stat__value app-stat__value--expense">{{ formatPrice(totalPending) }}</span>
      </div>
    </section>

    <!-- Actions -->
    <button type="button" class="app-btn app-btn--primary app-mt-16" @click="openCreate">
      <Icon name="lucide:plus" size="17" /> ثبت صورتحساب
    </button>

    <!-- Status filter -->
    <div class="app-seg bil-status app-mt-16">
      <button
        v-for="opt in statusOptions"
        :key="opt.value"
        type="button"
        class="app-seg__btn"
        :class="{ active: statusFilter === opt.value }"
        @click="statusFilter = opt.value"
      >
        {{ opt.label }}
      </button>
    </div>

    <!-- Search -->
    <div class="app-search app-mt-16">
      <Icon class="app-search__icon" name="lucide:search" size="18" />
      <input v-model="search" class="app-input" type="search" placeholder="جستجوی بیمار…" aria-label="جستجو">
    </div>

    <!-- Loading -->
    <div v-if="loading" class="app-list app-mt-16" aria-busy="true">
      <div v-for="i in 4" :key="i" class="app-skel" style="height: 96px;" />
    </div>

    <!-- Error -->
    <div v-else-if="error" class="app-empty app-mt-16">
      <span class="app-empty__icon"><Icon name="lucide:triangle-alert" size="26" /></span>
      <p>دریافت صورتحساب‌ها ناموفق بود</p>
      <button type="button" class="app-btn app-btn--ghost" style="width: auto;" @click="fetchRecords">
        <Icon name="lucide:refresh-cw" size="16" /> تلاش دوباره
      </button>
    </div>

    <!-- Empty -->
    <AppEmpty v-else-if="!filtered.length" icon="lucide:receipt" text="صورتحسابی برای نمایش وجود ندارد" />

    <!-- List -->
    <div v-else class="app-list app-mt-16">
      <button
        v-for="r in filtered"
        :key="r.id"
        type="button"
        class="app-card app-pad bil"
        @click="openStatus(r)"
      >
        <div class="bil__head">
          <h3 class="bil__patient">{{ patientName(r) }}</h3>
          <span class="app-pill" :class="statusPill(r.status)">{{ statusLabel(r.status) }}</span>
        </div>
        <p v-if="r.description" class="bil__desc">{{ r.description }}</p>
        <div class="bil__amount">{{ formatPrice(r.amount) }}</div>
        <div class="bil__meta">
          <span v-if="r.billedDate">{{ formatJalaliDateShort(r.billedDate) }}</span>
          <span v-if="r.patientPayAmount" class="app-muted">سهم بیمار: {{ formatPrice(r.patientPayAmount) }}</span>
        </div>
      </button>
    </div>

    <!-- Create sheet -->
    <AppSheet v-model="createOpen" title="ثبت صورتحساب">
      <div class="bil-form">
        <AppField label="بیمار" required>
          <div v-if="formPatient" class="bil-chip">
            <span>{{ formPatient.firstName }} {{ formPatient.lastName }}</span>
            <button type="button" class="bil-chip__x" aria-label="تغییر" @click="formPatient = null">
              <Icon name="lucide:x" size="13" />
            </button>
          </div>
          <button v-else type="button" class="app-btn app-btn--ghost" @click="patientSearchOpen = true">
            <Icon name="lucide:search" size="15" /> انتخاب بیمار
          </button>
        </AppField>

        <AppField label="شرح" required>
          <input v-model="form.description" class="bil-input" type="text" placeholder="شرح خدمت…">
        </AppField>

        <AppField label="مبلغ (تومان)" required>
          <input v-model="form.amount" class="bil-input" type="number" min="0" inputmode="numeric" placeholder="0">
        </AppField>

        <div class="bil-grid">
          <AppField label="سهم بیمه">
            <input v-model="form.insurance_claim_amount" class="bil-input" type="number" min="0" inputmode="numeric" placeholder="0">
          </AppField>
          <AppField label="سهم بیمار">
            <input v-model="form.patient_pay_amount" class="bil-input" type="number" min="0" inputmode="numeric" placeholder="0">
          </AppField>
        </div>

        <AppField label="تاریخ">
          <input v-model="form.billed_date" class="bil-input" type="date">
        </AppField>

        <AppField label="یادداشت">
          <textarea v-model="form.notes" class="bil-textarea" rows="2" placeholder="اختیاری…" />
        </AppField>
      </div>
      <template #footer>
        <button type="button" class="app-btn app-btn--ghost" @click="createOpen = false">انصراف</button>
        <button type="button" class="app-btn app-btn--primary" :disabled="saving" @click="submitCreate">
          <Icon v-if="saving" name="lucide:loader-2" size="16" class="app-spin" /> ذخیره
        </button>
      </template>
    </AppSheet>

    <!-- Status sheet (admin) -->
    <AppSheet v-model="statusOpen" :title="statusTarget ? patientName(statusTarget) : ''" subtitle="تغییر وضعیت صورتحساب">
      <div v-if="statusTarget" class="bil-status-list">
        <div class="bil-status-current">
          مبلغ: <b>{{ formatPrice(statusTarget.amount) }}</b>
        </div>
        <button
          v-for="opt in adminStatusOptions"
          :key="opt.value"
          type="button"
          class="app-btn app-btn--ghost bil-status-btn"
          :class="{ 'bil-status-btn--on': statusTarget.status === opt.value }"
          :disabled="updating || statusTarget.status === opt.value"
          @click="updateStatus(statusTarget.id, opt.value)"
        >
          {{ opt.label }}
        </button>
      </div>
    </AppSheet>

    <PatientSearchDialog v-model="patientSearchOpen" @select="onPatientSelected" />
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'

definePageMeta({ layout: 'app', appTitle: 'صورتحساب‌ها', appSubtitle: 'مدیریت صورتحساب بیماران' })

interface BillingRecord {
  id: string
  patientId: string
  description: string | null
  amount: string | number
  insuranceClaimAmount: string | number | null
  patientPayAmount: string | number | null
  status: string
  billedDate: string | null
  patientFirstName: string | null
  patientLastName: string | null
}
interface PatientOption {
  id: string
  firstName?: string | null
  lastName?: string | null
}

const { apiFetch } = useApi()
const { $toast } = useNuxtApp()
const { formatPrice, formatJalaliDateShort } = useFormatting()
const { user } = useAuth()

const records = ref<BillingRecord[]>([])
const loading = ref(false)
const error = ref(false)
const search = ref('')
const statusFilter = ref('all')

const isAdmin = computed(() => user.value?.role === 'admin_doctor')

const STATUS: Record<string, { label: string; pill: string }> = {
  pending: { label: 'در انتظار', pill: 'app-pill--amber' },
  billed: { label: 'صورتحساب‌شده', pill: 'app-pill--indigo' },
  paid: { label: 'پرداخت‌شده', pill: 'app-pill--green' },
  partially_paid: { label: 'پرداخت جزئی', pill: 'app-pill--amber' },
  written_off: { label: 'بخشوده', pill: 'app-pill--neutral' },
  cancelled: { label: 'لغو شده', pill: 'app-pill--rose' },
}
const statusLabel = (s: string) => STATUS[s]?.label || s
const statusPill = (s: string) => STATUS[s]?.pill || 'app-pill--neutral'

const statusOptions = [
  { value: 'all', label: 'همه' },
  { value: 'pending', label: 'در انتظار' },
  { value: 'paid', label: 'پرداخت‌شده' },
  { value: 'partially_paid', label: 'جزئی' },
  { value: 'cancelled', label: 'لغو' },
]
const adminStatusOptions = [
  { value: 'paid', label: 'پرداخت‌شده' },
  { value: 'partially_paid', label: 'پرداخت جزئی' },
  { value: 'billed', label: 'صورتحساب‌شده' },
  { value: 'cancelled', label: 'لغو شده' },
]

const num = (v: string | number | null | undefined) => Number(v) || 0

const totalBilled = computed(() => records.value.reduce((s, r) => s + num(r.amount), 0))
const totalCollected = computed(() => records.value.filter((r) => r.status === 'paid').reduce((s, r) => s + num(r.amount), 0))
const totalPending = computed(() =>
  records.value.filter((r) => r.status === 'pending' || r.status === 'partially_paid').reduce((s, r) => s + (num(r.patientPayAmount) || num(r.amount)), 0),
)

const filtered = computed(() => {
  const q = search.value.trim().toLowerCase()
  return records.value.filter((r) => {
    if (statusFilter.value !== 'all' && r.status !== statusFilter.value) return false
    if (!q) return true
    return patientName(r).toLowerCase().includes(q)
  })
})

const patientName = (r: BillingRecord) => `${r.patientFirstName || ''} ${r.patientLastName || ''}`.trim() || 'بیمار'

async function fetchRecords() {
  loading.value = true
  error.value = false
  try {
    const res = await apiFetch<{ success: boolean; data: BillingRecord[] }>('/api/billing/records')
    records.value = res?.success ? (res.data || []) : []
  } catch {
    error.value = true
    $toast.error('دریافت صورتحساب‌ها ناموفق بود')
  } finally {
    loading.value = false
  }
}

// ── Create ────────────────────────────────────────────
const createOpen = ref(false)
const saving = ref(false)
const patientSearchOpen = ref(false)
const formPatient = ref<PatientOption | null>(null)
const form = ref({
  description: '',
  amount: '',
  insurance_claim_amount: '',
  patient_pay_amount: '',
  billed_date: '',
  notes: '',
})

function openCreate() {
  formPatient.value = null
  form.value = { description: '', amount: '', insurance_claim_amount: '', patient_pay_amount: '', billed_date: '', notes: '' }
  createOpen.value = true
}

function onPatientSelected(p: PatientOption) {
  formPatient.value = p
}

async function submitCreate() {
  if (!formPatient.value || !form.value.description.trim() || !form.value.amount) {
    $toast.error('بیمار، شرح و مبلغ الزامی است')
    return
  }
  saving.value = true
  try {
    const res = await apiFetch<{ success: boolean }>('/api/billing/records', {
      method: 'POST',
      body: {
        patient_id: formPatient.value.id,
        description: form.value.description.trim(),
        amount: Number(form.value.amount),
        insurance_claim_amount: form.value.insurance_claim_amount ? Number(form.value.insurance_claim_amount) : null,
        patient_pay_amount: form.value.patient_pay_amount ? Number(form.value.patient_pay_amount) : null,
        billed_date: form.value.billed_date || undefined,
        notes: form.value.notes.trim() || undefined,
      },
    })
    if (res?.success) {
      $toast.success('صورتحساب ثبت شد')
      createOpen.value = false
      await fetchRecords()
    } else {
      $toast.error('ثبت صورتحساب ناموفق بود')
    }
  } catch (err) {
    const e = err as { data?: { error?: string } }
    $toast.error(e.data?.error || 'ثبت صورتحساب ناموفق بود')
  } finally {
    saving.value = false
  }
}

// ── Status (admin) ────────────────────────────────────
const statusOpen = ref(false)
const statusTarget = ref<BillingRecord | null>(null)
const updating = ref(false)

function openStatus(r: BillingRecord) {
  if (!isAdmin.value) return
  statusTarget.value = r
  statusOpen.value = true
}

async function updateStatus(id: string, status: string) {
  updating.value = true
  try {
    const res = await apiFetch<{ success: boolean }>(`/api/billing/records/${id}/status`, {
      method: 'PATCH',
      body: { status },
    })
    if (res?.success) {
      $toast.success('وضعیت به‌روزرسانی شد')
      statusOpen.value = false
      await fetchRecords()
    }
  } catch (err) {
    const e = err as { data?: { error?: string } }
    $toast.error(e.data?.error || 'به‌روزرسانی وضعیت ناموفق بود')
  } finally {
    updating.value = false
  }
}

onMounted(() => fetchRecords())
</script>

<style scoped>
.bil-sum {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 8px;
}

.bil-sum .app-stat {
  padding: 12px;
}

.bil-sum .app-stat__value {
  font-size: 13px;
}

.bil-status {
  display: flex;
  width: 100%;
}

.bil-status .app-seg__btn {
  flex: 0 0 auto;
}

.bil {
  display: flex;
  flex-direction: column;
  width: 100%;
  text-align: start;
  cursor: pointer;
}

.bil__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.bil__patient {
  margin: 0;
  font-size: 14.5px;
  font-weight: 700;
  color: var(--app-text);
}

.bil__desc {
  margin: 6px 0 0;
  font-size: 12.5px;
  color: var(--app-text-2);
}

.bil__amount {
  margin-top: 8px;
  font-size: 16px;
  font-weight: 800;
  color: var(--app-text);
}

.bil__meta {
  display: flex;
  gap: 10px;
  margin-top: 6px;
  font-size: 11.5px;
  color: var(--app-muted);
}

.bil-form {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.bil-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
}

.bil-input,
.bil-textarea {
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

.bil-textarea {
  line-height: 1.7;
  resize: vertical;
}

.bil-input:focus,
.bil-textarea:focus {
  border-color: var(--app-brand);
  box-shadow: 0 0 0 3px var(--app-brand-soft);
}

.bil-chip {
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

.bil-chip__x {
  display: inline-flex;
  border: none;
  background: transparent;
  color: inherit;
  cursor: pointer;
}

.bil-status-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.bil-status-current {
  font-size: 14px;
  color: var(--app-text-2);
}

.bil-status-btn {
  justify-content: flex-start;
}

.bil-status-btn--on {
  border-color: var(--app-brand);
  color: var(--app-brand-deep);
}
</style>
