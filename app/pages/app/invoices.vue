<template>
  <div class="app-rise">
    <section class="app-grid-2">
      <div class="app-stat">
        <span class="app-stat__label"><Icon name="lucide:receipt" size="15" /> کل صورتحساب</span>
        <span class="app-stat__value">{{ formatPrice(summary.billed) }}</span>
      </div>
      <div class="app-stat">
        <span class="app-stat__label"><Icon name="lucide:wallet" size="15" /> وصول‌شده</span>
        <span class="app-stat__value app-stat__value--income">{{ formatPrice(summary.collected) }}</span>
      </div>
      <div class="app-stat">
        <span class="app-stat__label"><Icon name="lucide:alert-circle" size="15" /> مانده مطالبات</span>
        <span class="app-stat__value app-stat__value--expense">{{ formatPrice(summary.outstanding) }}</span>
      </div>
      <div class="app-stat">
        <span class="app-stat__label"><Icon name="lucide:undo-2" size="15" /> بازگشت وجه</span>
        <span class="app-stat__value">{{ formatPrice(summary.refunded) }}</span>
      </div>
    </section>

    <div class="inv-toolbar app-mt-16">
      <select v-model="statusFilter" class="inv-input inv-filter" @change="loadInvoices">
        <option value="">همه وضعیت‌ها</option>
        <option value="draft">پیش‌نویس</option>
        <option value="issued">صادرشده</option>
        <option value="partially_paid">پرداخت جزئی</option>
        <option value="paid">تسویه‌شده</option>
        <option value="void">لغوشده</option>
      </select>
      <label class="inv-check">
        <input v-model="outstandingOnly" type="checkbox" @change="loadInvoices">
        فقط دارای مانده
      </label>
      <button type="button" class="app-iconbtn" aria-label="فاکتور جدید" @click="openCreate">
        <Icon name="lucide:plus" size="20" />
      </button>
    </div>

    <div v-if="loading" class="app-list app-mt-16" aria-busy="true">
      <div v-for="i in 4" :key="i" class="app-skel" style="height: 92px;" />
    </div>

    <AppEmpty v-else-if="!invoices.length" icon="lucide:receipt" text="فاکتوری ثبت نشده است" />

    <div v-else class="app-list app-mt-16">
      <button
        v-for="invoice in invoices"
        :key="invoice.id"
        type="button"
        class="app-card app-pad inv-card"
        @click="openDetail(invoice.id)"
      >
        <div class="inv-card__head">
          <span class="app-row__title">{{ invoice.invoiceNumber }}</span>
          <span class="app-pill" :class="statusPill(invoice.status)">{{ statusLabel(invoice.status) }}</span>
        </div>
        <p class="app-row__sub">
          {{ invoice.patientFirstName }} {{ invoice.patientLastName }} · {{ formatJalaliDateShort(invoice.issueDate) }}
        </p>
        <div class="inv-chips">
          <span class="app-pill app-pill--neutral">مبلغ {{ formatPrice(invoice.totalAmount) }}</span>
          <span v-if="Number(invoice.patientShareAmount) !== Number(invoice.totalAmount)" class="app-pill app-pill--indigo">
            سهم بیمار {{ formatPrice(invoice.patientShareAmount) }}
          </span>
          <span v-if="Number(invoice.balanceAmount) > 0" class="app-pill app-pill--amber">
            مانده {{ formatPrice(invoice.balanceAmount) }}
          </span>
          <span v-else-if="invoice.status !== 'void'" class="app-pill app-pill--green">تسویه</span>
        </div>
      </button>
    </div>

    <!-- ══════════ CREATE SHEET ══════════ -->
    <AppSheet v-model="createOpen" title="فاکتور جدید" subtitle="صدور از صورتحساب‌های ثبت‌شده">
      <div class="inv-form">
        <AppField label="بیمار" required>
          <button type="button" class="inv-pick" @click="patientSearchOpen = true">
            <Icon name="lucide:search" size="16" />
            <span>{{ createPatient ? `${createPatient.firstName ?? ''} ${createPatient.lastName ?? ''}`.trim() : 'انتخاب بیمار' }}</span>
          </button>
        </AppField>

        <AppField v-if="createPolicies.length" label="بیمه‌نامه">
          <select v-model="createForm.policyId" class="inv-input">
            <option value="">— بدون بیمه —</option>
            <option v-for="policy in createPolicies" :key="policy.id" :value="policy.id">
              {{ policy.planName || 'بدون طرح' }} — {{ policy.policyNumber || 'بدون شماره' }}
            </option>
          </select>
        </AppField>

        <AppField label="اقلام از صورتحساب‌ها" required>
          <div v-if="!billingRecords.length" class="inv-hint">
            صورتحساب فاکتورنشده‌ای برای این بیمار وجود ندارد. ابتدا از بخش صورتحساب، خدمت ثبت کنید.
          </div>
          <div v-else class="inv-checks">
            <label v-for="record in billingRecords" :key="record.id" class="inv-check-row">
              <input v-model="createForm.billingRecordIds" type="checkbox" :value="record.id">
              <span>{{ record.description }}</span>
              <span class="inv-check-row__amount">{{ formatPrice(record.amount) }}</span>
            </label>
          </div>
        </AppField>

        <div class="inv-grid">
          <AppField label="تخفیف (٪)">
            <input v-model.number="createForm.discountPercent" class="inv-input" type="number" min="0" max="100" dir="ltr">
          </AppField>
          <AppField label="مالیات (٪)">
            <input v-model.number="createForm.taxRate" class="inv-input" type="number" min="0" max="100" dir="ltr">
          </AppField>
        </div>

        <div class="inv-total">
          <div class="inv-total__row">
            <span>جمع اقلام</span>
            <strong>{{ formatPrice(createSubtotal) }}</strong>
          </div>
          <div class="inv-total__row">
            <span>تخفیف</span>
            <strong>{{ formatPrice(createDiscount) }}</strong>
          </div>
          <div class="inv-total__row">
            <span>مالیات</span>
            <strong>{{ formatPrice(createTax) }}</strong>
          </div>
          <div class="inv-total__row inv-total__row--grand">
            <span>مبلغ نهایی</span>
            <strong>{{ formatPrice(createTotal) }}</strong>
          </div>
        </div>

        <AppField label="یادداشت">
          <textarea v-model="createForm.notes" class="inv-input" rows="2" />
        </AppField>
      </div>
      <template #footer>
        <button type="button" class="app-btn app-btn--ghost" @click="createOpen = false">انصراف</button>
        <button
          type="button"
          class="app-btn app-btn--primary"
          :disabled="saving || !createPatient || !createForm.billingRecordIds.length"
          @click="saveCreate"
        >
          <Icon v-if="saving" name="lucide:loader-2" size="16" class="app-spin" /> صدور فاکتور
        </button>
      </template>
    </AppSheet>

    <!-- ══════════ DETAIL SHEET ══════════ -->
    <AppSheet
      v-model="detailOpen"
      :title="detail?.invoiceNumber || 'فاکتور'"
      :subtitle="detail ? `${detail.patientFirstName ?? ''} ${detail.patientLastName ?? ''}`.trim() : ''"
    >
      <div v-if="detail" class="inv-form">
        <div class="inv-summary">
          <div><span>مبلغ</span><strong>{{ formatPrice(detail.totalAmount) }}</strong></div>
          <div><span>سهم بیمه</span><strong>{{ formatPrice(detail.insuranceShareAmount) }}</strong></div>
          <div><span>سهم بیمار</span><strong>{{ formatPrice(detail.patientShareAmount) }}</strong></div>
          <div><span>پرداخت‌شده</span><strong>{{ formatPrice(detail.paidAmount) }}</strong></div>
          <div><span>بازگشتی</span><strong>{{ formatPrice(detail.refundedAmount) }}</strong></div>
          <div><span>مانده</span><strong class="is-expense">{{ formatPrice(detail.balanceAmount) }}</strong></div>
        </div>

        <div class="inv-list">
          <p class="inv-section">اقلام</p>
          <div v-for="item in detail.items" :key="item.id" class="inv-item">
            <span class="app-row__body">
              <span class="app-row__title">{{ item.description }}</span>
              <span class="app-row__sub">
                {{ pn(Number(item.quantity)) }} × {{ formatPrice(item.unitPrice) }}
                <template v-if="Number(item.taxRate) > 0"> · مالیات {{ pn(Number(item.taxRate)) }}٪</template>
              </span>
            </span>
            <span class="inv-item__amount">{{ formatPrice(item.lineTotal) }}</span>
          </div>
        </div>

        <div v-if="detail.payments?.length" class="inv-list">
          <p class="inv-section">پرداخت‌ها</p>
          <div v-for="payment in detail.payments" :key="payment.id" class="inv-item">
            <span class="app-row__body">
              <span class="app-row__title">{{ formatPrice(payment.amount) }}</span>
              <span class="app-row__sub">{{ methodLabel(payment.method) }} · {{ formatJalaliDateShort(payment.paidAt) }}</span>
            </span>
            <span v-if="payment.reference" class="app-pill app-pill--neutral" dir="ltr">{{ payment.reference }}</span>
          </div>
        </div>

        <div v-if="detail.creditNotes?.length" class="inv-list">
          <p class="inv-section">اعتبارنامه‌ها</p>
          <div v-for="note in detail.creditNotes" :key="note.id" class="inv-item">
            <span class="app-row__body">
              <span class="app-row__title">{{ formatPrice(note.amount) }}</span>
              <span class="app-row__sub">{{ note.reason }} · {{ noteStatusLabel(note.status) }}</span>
            </span>
            <button
              v-if="note.status === 'issued'"
              type="button"
              class="app-btn app-btn--ghost inv-mini"
              @click="applyCreditNote(note.id)"
            >
              اعمال
            </button>
          </div>
        </div>

        <div class="inv-actions">
          <button v-if="detail.status === 'draft'" type="button" class="app-btn app-btn--primary inv-act" @click="issueInvoice">
            صدور فاکتور
          </button>
          <button
            v-if="['issued', 'partially_paid'].includes(detail.status) && Number(detail.balanceAmount) > 0"
            type="button"
            class="app-btn app-btn--primary inv-act"
            @click="openPayment"
          >
            <Icon name="lucide:credit-card" size="14" /> ثبت پرداخت
          </button>
          <button type="button" class="app-btn app-btn--ghost inv-act" @click="printInvoice">
            <Icon name="lucide:printer" size="14" /> چاپ
          </button>
          <button
            v-if="detail.status !== 'void' && detail.status !== 'draft'"
            type="button"
            class="app-btn app-btn--ghost inv-act"
            @click="openCreditNote"
          >
            اعتبارنامه
          </button>
          <button
            v-if="Number(detail.paidAmount) - Number(detail.refundedAmount) > 0"
            type="button"
            class="app-btn app-btn--ghost inv-act"
            @click="openRefund"
          >
            بازگشت وجه
          </button>
          <button
            v-if="detail.status !== 'void'"
            type="button"
            class="app-btn app-btn--ghost inv-act inv-act--danger"
            @click="voidInvoice"
          >
            لغو فاکتور
          </button>
        </div>
      </div>
    </AppSheet>

    <!-- ══════════ PAYMENT SHEET ══════════ -->
    <AppSheet v-model="paymentOpen" title="ثبت پرداخت">
      <div class="inv-form">
        <AppField label="مبلغ (تومان)" required>
          <input v-model.number="paymentForm.amount" class="inv-input" type="number" min="0" dir="ltr">
        </AppField>
        <div class="inv-grid">
          <AppField label="روش">
            <select v-model="paymentForm.method" class="inv-input">
              <option value="cash">نقدی</option>
              <option value="card">کارت</option>
              <option value="bank_transfer">انتقال بانکی</option>
              <option value="online">آنلاین</option>
              <option value="other">سایر</option>
            </select>
          </AppField>
          <AppField label="شماره مرجع">
            <input v-model="paymentForm.reference" class="inv-input" type="text" dir="ltr">
          </AppField>
        </div>
      </div>
      <template #footer>
        <button type="button" class="app-btn app-btn--ghost" @click="paymentOpen = false">انصراف</button>
        <button type="button" class="app-btn app-btn--primary" :disabled="saving || !paymentForm.amount" @click="savePayment">
          <Icon v-if="saving" name="lucide:loader-2" size="16" class="app-spin" /> ثبت
        </button>
      </template>
    </AppSheet>

    <!-- ══════════ CREDIT NOTE SHEET ══════════ -->
    <AppSheet v-model="creditOpen" title="صدور اعتبارنامه">
      <div class="inv-form">
        <AppField label="مبلغ (تومان)" required>
          <input v-model.number="creditForm.amount" class="inv-input" type="number" min="0" dir="ltr">
        </AppField>
        <AppField label="دلیل" required>
          <textarea v-model="creditForm.reason" class="inv-input" rows="2" />
        </AppField>
      </div>
      <template #footer>
        <button type="button" class="app-btn app-btn--ghost" @click="creditOpen = false">انصراف</button>
        <button
          type="button"
          class="app-btn app-btn--primary"
          :disabled="saving || !creditForm.amount || !creditForm.reason.trim()"
          @click="saveCreditNote"
        >
          <Icon v-if="saving" name="lucide:loader-2" size="16" class="app-spin" /> صدور
        </button>
      </template>
    </AppSheet>

    <!-- ══════════ REFUND SHEET ══════════ -->
    <AppSheet v-model="refundOpen" title="بازگشت وجه">
      <div class="inv-form">
        <AppField label="مبلغ (تومان)" required>
          <input v-model.number="refundForm.amount" class="inv-input" type="number" min="0" dir="ltr">
        </AppField>
        <div class="inv-grid">
          <AppField label="روش">
            <select v-model="refundForm.method" class="inv-input">
              <option value="cash">نقدی</option>
              <option value="card">کارت</option>
              <option value="bank_transfer">انتقال بانکی</option>
              <option value="other">سایر</option>
            </select>
          </AppField>
          <AppField label="شماره مرجع">
            <input v-model="refundForm.reference" class="inv-input" type="text" dir="ltr">
          </AppField>
        </div>
        <AppField label="دلیل" required>
          <textarea v-model="refundForm.reason" class="inv-input" rows="2" />
        </AppField>
      </div>
      <template #footer>
        <button type="button" class="app-btn app-btn--ghost" @click="refundOpen = false">انصراف</button>
        <button
          type="button"
          class="app-btn app-btn--primary"
          :disabled="saving || !refundForm.amount || !refundForm.reason.trim()"
          @click="saveRefund"
        >
          <Icon v-if="saving" name="lucide:loader-2" size="16" class="app-spin" /> ثبت
        </button>
      </template>
    </AppSheet>

    <PatientSearchDialog v-model="patientSearchOpen" @select="onPatientSelected" />
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'

definePageMeta({ layout: 'app', appTitle: 'فاکتورها', appSubtitle: 'صدور فاکتور، پرداخت و اعتبارنامه' })

interface InvoiceRow {
  id: string
  invoiceNumber: string
  patientFirstName?: string | null
  patientLastName?: string | null
  status: string
  issueDate: string
  totalAmount: string | number
  patientShareAmount: string | number
  balanceAmount: string | number
}

interface BillingRecord {
  id: string
  description: string
  amount: string | number
  status: string
}

interface Policy {
  id: string
  planName?: string | null
  policyNumber?: string | null
}

const { apiFetch } = useApi()
const { $toast } = useNuxtApp()
const { pn } = useLang()
const { formatPrice, formatJalaliDateShort } = useFormatting()
const { token } = useAuth()

const invoices = ref<InvoiceRow[]>([])
const loading = ref(false)
const saving = ref(false)
const statusFilter = ref('')
const outstandingOnly = ref(false)

const summary = ref({ billed: 0, collected: 0, outstanding: 0, refunded: 0 })

const detail = ref<any>(null)
const detailOpen = ref(false)

const createOpen = ref(false)
const patientSearchOpen = ref(false)
const createPatient = ref<{ id: string; firstName?: string | null; lastName?: string | null } | null>(null)
const createPolicies = ref<Policy[]>([])
const billingRecords = ref<BillingRecord[]>([])
const createForm = ref({
  policyId: '',
  billingRecordIds: [] as string[],
  discountPercent: 0,
  taxRate: 0,
  notes: '',
})

const paymentOpen = ref(false)
const paymentForm = ref({ amount: 0, method: 'cash', reference: '' })

const creditOpen = ref(false)
const creditForm = ref({ amount: 0, reason: '' })

const refundOpen = ref(false)
const refundForm = ref({ amount: 0, method: 'cash', reference: '', reason: '' })

const createSubtotal = computed(() =>
  billingRecords.value
    .filter((record) => createForm.value.billingRecordIds.includes(record.id))
    .reduce((sum, record) => sum + Number(record.amount), 0),
)

const createDiscount = computed(() =>
  Math.round(((createSubtotal.value * (Number(createForm.value.discountPercent) || 0)) / 100) * 100) / 100,
)

const createTax = computed(() =>
  Math.round(
    (((createSubtotal.value - createDiscount.value) * (Number(createForm.value.taxRate) || 0)) / 100) * 100,
  ) / 100,
)

const createTotal = computed(
  () => Math.round((createSubtotal.value - createDiscount.value + createTax.value) * 100) / 100,
)

function statusLabel(status: string) {
  const map: Record<string, string> = {
    draft: 'پیش‌نویس',
    issued: 'صادرشده',
    partially_paid: 'پرداخت جزئی',
    paid: 'تسویه‌شده',
    void: 'لغوشده',
  }
  return map[status] || status
}

function statusPill(status: string) {
  if (status === 'paid') return 'app-pill--green'
  if (status === 'void') return 'app-pill--rose'
  if (status === 'partially_paid') return 'app-pill--amber'
  if (status === 'issued') return 'app-pill--teal'
  return 'app-pill--neutral'
}

function methodLabel(method: string) {
  const map: Record<string, string> = {
    cash: 'نقدی',
    card: 'کارت',
    bank_transfer: 'انتقال بانکی',
    online: 'آنلاین',
    insurance: 'بیمه',
    other: 'سایر',
  }
  return map[method] || method
}

function noteStatusLabel(status: string) {
  return status === 'applied' ? 'اعمال‌شده' : status === 'void' ? 'لغوشده' : 'صادرشده'
}

async function loadInvoices() {
  loading.value = true
  try {
    const params = new URLSearchParams()
    if (statusFilter.value) params.set('status', statusFilter.value)
    if (outstandingOnly.value) params.set('outstanding', 'true')
    const qs = params.toString()
    const res = await apiFetch<{ success: boolean; data: InvoiceRow[]; summary: any }>(
      `/api/invoicing${qs ? `?${qs}` : ''}`,
    )
    invoices.value = res?.success ? res.data || [] : []
    if (res?.summary) summary.value = { ...summary.value, ...res.summary }
  } catch {
    invoices.value = []
    $toast.error('دریافت فاکتورها ناموفق بود')
  } finally {
    loading.value = false
  }
}

async function loadSummary() {
  try {
    const res = await apiFetch<{ success: boolean; data: any }>('/api/invoicing/summary')
    if (res?.success) summary.value = { ...summary.value, ...res.data }
  } catch {
    /* keep defaults */
  }
}

async function openDetail(id: string) {
  try {
    const res = await apiFetch<{ success: boolean; data: any }>(`/api/invoicing/${id}`)
    if (res?.success) {
      detail.value = res.data
      detailOpen.value = true
    }
  } catch {
    $toast.error('دریافت فاکتور ناموفق بود')
  }
}

function openCreate() {
  createPatient.value = null
  createPolicies.value = []
  billingRecords.value = []
  createForm.value = { policyId: '', billingRecordIds: [], discountPercent: 0, taxRate: 0, notes: '' }
  createOpen.value = true
}

async function onPatientSelected(patient: { id: string; firstName?: string | null; lastName?: string | null }) {
  createPatient.value = patient
  await Promise.all([loadCreatePolicies(), loadBillingRecords()])
}

async function loadCreatePolicies() {
  const pid = createPatient.value?.id
  if (!pid) return
  try {
    const res = await apiFetch<{ success: boolean; data: Policy[] }>(`/api/insurance/patients/${pid}/policies`)
    createPolicies.value = res?.success ? res.data || [] : []
  } catch {
    createPolicies.value = []
  }
}

async function loadBillingRecords() {
  const pid = createPatient.value?.id
  if (!pid) return
  try {
    const res = await apiFetch<{ success: boolean; data: BillingRecord[] }>(`/api/billing/records?patientId=${pid}`)
    const rows = res?.success ? res.data || [] : []
    billingRecords.value = rows.filter((row) => row.status !== 'cancelled' && row.status !== 'paid')
    createForm.value.billingRecordIds = billingRecords.value.map((row) => row.id)
  } catch {
    billingRecords.value = []
  }
}

async function saveCreate() {
  if (!createPatient.value) return
  saving.value = true
  try {
    const res = await apiFetch<{ success: boolean; data: { id: string } }>('/api/invoicing/from-billing', {
      method: 'POST',
      body: {
        patientId: createPatient.value.id,
        billingRecordIds: createForm.value.billingRecordIds,
        policyId: createForm.value.policyId || undefined,
        discountPercent: Number(createForm.value.discountPercent) || undefined,
        taxRate: Number(createForm.value.taxRate) || undefined,
        notes: createForm.value.notes.trim() || undefined,
        issue: true,
      },
    })
    if (res?.success) {
      $toast.success('فاکتور صادر شد')
      createOpen.value = false
      await Promise.all([loadInvoices(), loadSummary()])
      await openDetail(res.data.id)
    }
  } catch (err) {
    const e = err as { data?: { error?: string } }
    $toast.error(e.data?.error || 'صدور فاکتور ناموفق بود')
  } finally {
    saving.value = false
  }
}

async function issueInvoice() {
  if (!detail.value) return
  try {
    const res = await apiFetch<{ success: boolean }>(`/api/invoicing/${detail.value.id}/issue`, { method: 'POST' })
    if (res?.success) {
      $toast.success('فاکتور صادر شد')
      await refreshDetail()
    }
  } catch (err) {
    const e = err as { data?: { error?: string } }
    $toast.error(e.data?.error || 'صدور ناموفق بود')
  }
}

async function voidInvoice() {
  if (!detail.value) return
  const reason = window.prompt('دلیل لغو فاکتور:')
  if (!reason?.trim()) return
  try {
    const res = await apiFetch<{ success: boolean }>(`/api/invoicing/${detail.value.id}/void`, {
      method: 'POST',
      body: { reason: reason.trim() },
    })
    if (res?.success) {
      $toast.success('فاکتور لغو شد')
      await Promise.all([refreshDetail(), loadInvoices(), loadSummary()])
    }
  } catch (err) {
    const e = err as { data?: { error?: string } }
    $toast.error(e.data?.error || 'لغو ناموفق بود')
  }
}

function openPayment() {
  paymentForm.value = {
    amount: Number(detail.value?.balanceAmount ?? 0),
    method: 'cash',
    reference: '',
  }
  paymentOpen.value = true
}

async function savePayment() {
  if (!detail.value) return
  saving.value = true
  try {
    const res = await apiFetch<{ success: boolean }>(`/api/invoicing/${detail.value.id}/payments`, {
      method: 'POST',
      body: {
        amount: Number(paymentForm.value.amount),
        method: paymentForm.value.method,
        reference: paymentForm.value.reference.trim() || undefined,
      },
    })
    if (res?.success) {
      $toast.success('پرداخت ثبت شد')
      paymentOpen.value = false
      await Promise.all([refreshDetail(), loadInvoices(), loadSummary()])
    }
  } catch (err) {
    const e = err as { data?: { error?: string } }
    $toast.error(e.data?.error || 'ثبت پرداخت ناموفق بود')
  } finally {
    saving.value = false
  }
}

function openCreditNote() {
  creditForm.value = { amount: Number(detail.value?.balanceAmount ?? 0), reason: '' }
  creditOpen.value = true
}

async function saveCreditNote() {
  if (!detail.value) return
  saving.value = true
  try {
    const res = await apiFetch<{ success: boolean }>(`/api/invoicing/${detail.value.id}/credit-notes`, {
      method: 'POST',
      body: { amount: Number(creditForm.value.amount), reason: creditForm.value.reason.trim() },
    })
    if (res?.success) {
      $toast.success('اعتبارنامه صادر شد')
      creditOpen.value = false
      await refreshDetail()
    }
  } catch (err) {
    const e = err as { data?: { error?: string } }
    $toast.error(e.data?.error || 'صدور اعتبارنامه ناموفق بود')
  } finally {
    saving.value = false
  }
}

async function applyCreditNote(id: string) {
  try {
    const res = await apiFetch<{ success: boolean }>(`/api/invoicing/credit-notes/${id}/apply`, { method: 'POST' })
    if (res?.success) {
      $toast.success('اعتبارنامه اعمال شد')
      await Promise.all([refreshDetail(), loadInvoices(), loadSummary()])
    }
  } catch (err) {
    const e = err as { data?: { error?: string } }
    $toast.error(e.data?.error || 'اعمال ناموفق بود')
  }
}

function openRefund() {
  const refundable = Number(detail.value?.paidAmount ?? 0) - Number(detail.value?.refundedAmount ?? 0)
  refundForm.value = { amount: refundable, method: 'cash', reference: '', reason: '' }
  refundOpen.value = true
}

async function saveRefund() {
  if (!detail.value) return
  saving.value = true
  try {
    const res = await apiFetch<{ success: boolean }>('/api/invoicing/refunds', {
      method: 'POST',
      body: {
        invoiceId: detail.value.id,
        patientId: detail.value.patientId,
        amount: Number(refundForm.value.amount),
        method: refundForm.value.method,
        reference: refundForm.value.reference.trim() || undefined,
        reason: refundForm.value.reason.trim(),
      },
    })
    if (res?.success) {
      $toast.success('بازگشت وجه ثبت شد')
      refundOpen.value = false
      await Promise.all([refreshDetail(), loadInvoices(), loadSummary()])
    }
  } catch (err) {
    const e = err as { data?: { error?: string } }
    $toast.error(e.data?.error || 'ثبت بازگشت وجه ناموفق بود')
  } finally {
    saving.value = false
  }
}

async function refreshDetail() {
  if (!detail.value) return
  try {
    const res = await apiFetch<{ success: boolean; data: any }>(`/api/invoicing/${detail.value.id}`)
    if (res?.success) detail.value = res.data
  } catch {
    /* keep previous */
  }
}

async function printInvoice() {
  if (!detail.value) return
  try {
    const html = await $fetch<string>(`/api/invoicing/${detail.value.id}/print`, {
      baseURL: useRuntimeConfig().public.apiBase,
      headers: { Authorization: `Bearer ${token.value}` },
      responseType: 'text',
    })
    const blob = new Blob([html], { type: 'text/html; charset=utf-8' })
    const url = URL.createObjectURL(blob)
    window.open(url, '_blank')
    setTimeout(() => URL.revokeObjectURL(url), 60_000)
  } catch {
    $toast.error('تهیه نسخه چاپی ناموفق بود')
  }
}

onMounted(async () => {
  await Promise.all([loadInvoices(), loadSummary()])
})
</script>

<style scoped>
.inv-toolbar {
  display: flex;
  align-items: center;
  gap: 8px;
}

.inv-filter {
  flex: 1 1 auto;
}

.inv-check {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 12px;
  color: var(--app-text-2);
  white-space: nowrap;
}

.inv-check input {
  accent-color: var(--app-brand);
}

.inv-card {
  display: flex;
  flex-direction: column;
  gap: 8px;
  width: 100%;
  text-align: start;
  cursor: pointer;
}

.inv-card__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.inv-chips {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.inv-form {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.inv-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
}

.inv-input {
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

.inv-input:focus {
  border-color: var(--app-brand);
  box-shadow: 0 0 0 3px var(--app-brand-soft);
}

.inv-pick {
  display: flex;
  align-items: center;
  gap: 8px;
  width: 100%;
  padding: 11px 12px;
  border-radius: 12px;
  border: 1px dashed var(--app-border);
  background: var(--app-surface);
  color: var(--app-text);
  font-family: inherit;
  font-size: 13.5px;
  cursor: pointer;
}

.inv-hint {
  font-size: 12.5px;
  color: var(--app-text-2);
}

.inv-checks {
  display: flex;
  flex-direction: column;
  gap: 6px;
  max-height: 220px;
  overflow-y: auto;
}

.inv-check-row {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 10px;
  border-radius: 10px;
  border: 1px solid var(--app-border);
  font-size: 12.5px;
  cursor: pointer;
}

.inv-check-row input {
  accent-color: var(--app-brand);
}

.inv-check-row__amount {
  margin-inline-start: auto;
  font-weight: 700;
}

.inv-total {
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 12px 14px;
  border-radius: 12px;
  background: var(--app-surface-2);
  font-size: 13px;
}

.inv-total__row {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.inv-total__row--grand {
  border-top: 1px solid var(--app-border);
  padding-top: 8px;
  font-size: 14.5px;
}

.inv-summary {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 10px;
}

.inv-summary div {
  display: flex;
  flex-direction: column;
  gap: 3px;
  padding: 10px 12px;
  border-radius: 12px;
  background: var(--app-surface-2);
  font-size: 12px;
}

.inv-summary strong {
  font-size: 14px;
}

.is-expense {
  color: var(--app-expense, #e11d48);
}

.inv-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.inv-section {
  font-size: 12.5px;
  font-weight: 700;
  color: var(--app-text-2);
  margin: 0;
}

.inv-item {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 12px;
  border-radius: 12px;
  border: 1px solid var(--app-border);
}

.inv-item__amount {
  font-weight: 700;
  font-size: 13px;
}

.inv-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.inv-act {
  width: auto;
  padding: 9px 13px;
  font-size: 12.5px;
}

.inv-act--danger {
  color: var(--app-expense, #e11d48);
}

.inv-mini {
  width: auto;
  padding: 6px 10px;
  font-size: 11.5px;
}
</style>
