<template>
  <div class="app-rise">
    <div class="app-seg ins-tabs">
      <button
        v-for="tab in tabs"
        :key="tab.key"
        type="button"
        class="app-seg__btn"
        :class="{ active: activeTab === tab.key }"
        @click="activeTab = tab.key"
      >
        {{ tab.label }}
      </button>
    </div>

    <!-- ══════════ PROVIDERS ══════════ -->
    <template v-if="activeTab === 'providers'">
      <div class="ins-toolbar app-mt-16">
        <div class="app-search ins-search">
          <Icon class="app-search__icon" name="lucide:search" size="17" />
          <input v-model="providerSearch" class="app-input" type="search" placeholder="جستجوی بیمه‌گر">
        </div>
        <button type="button" class="app-iconbtn" aria-label="بیمه‌گر جدید" @click="openProvider()">
          <Icon name="lucide:plus" size="20" />
        </button>
      </div>

      <AppEmpty v-if="!filteredProviders.length" icon="lucide:shield" text="بیمه‌گری ثبت نشده است" />

      <div v-else class="app-list app-mt-16">
        <article v-for="p in filteredProviders" :key="p.id" class="app-card app-pad ins-row">
          <span class="app-row__body">
            <span class="app-row__title">{{ p.name }}</span>
            <span class="app-row__sub">
              {{ providerTypeLabel(p.type) }}
              <template v-if="p.code"> · {{ p.code }}</template>
              · {{ pn(p.planCount) }} طرح · {{ pn(p.policyCount) }} بیمه‌نامه
            </span>
          </span>
          <span class="app-pill" :class="p.isActive ? 'app-pill--green' : 'app-pill--neutral'">
            {{ p.isActive ? 'فعال' : 'غیرفعال' }}
          </span>
          <button type="button" class="app-iconbtn" aria-label="ویرایش" @click="openProvider(p)">
            <Icon name="lucide:pencil" size="15" />
          </button>
        </article>
      </div>
    </template>

    <!-- ══════════ PLANS ══════════ -->
    <template v-else-if="activeTab === 'plans'">
      <div class="ins-toolbar app-mt-16">
        <select v-model="planProviderFilter" class="ins-input ins-filter">
          <option value="">همه بیمه‌گرها</option>
          <option v-for="p in providers" :key="p.id" :value="p.id">{{ p.name }}</option>
        </select>
        <button type="button" class="app-iconbtn" aria-label="طرح جدید" @click="openPlan()">
          <Icon name="lucide:plus" size="20" />
        </button>
      </div>

      <AppEmpty v-if="!filteredPlans.length" icon="lucide:layers" text="طرحی ثبت نشده است" />

      <div v-else class="app-list app-mt-16">
        <article v-for="plan in filteredPlans" :key="plan.id" class="app-card app-pad ins-plan">
          <div class="ins-plan__head">
            <span class="app-row__title">{{ plan.name }}</span>
            <span class="app-pill app-pill--teal">{{ pn(Number(plan.coverageRate)) }}٪ پوشش</span>
          </div>
          <p class="app-row__sub">{{ plan.providerName }}</p>
          <div class="ins-chips">
            <span class="app-pill app-pill--neutral">فرانشیز بیمار {{ pn(Number(plan.copaymentRate)) }}٪</span>
            <span v-if="Number(plan.deductibleAmount) > 0" class="app-pill app-pill--amber">
              کسر ثابت {{ formatPrice(plan.deductibleAmount) }}
            </span>
            <span v-if="plan.maxCoverageAmount" class="app-pill app-pill--indigo">
              سقف {{ formatPrice(plan.maxCoverageAmount) }}
            </span>
          </div>
          <button type="button" class="app-iconbtn ins-plan__edit" aria-label="ویرایش" @click="openPlan(plan)">
            <Icon name="lucide:pencil" size="15" />
          </button>
        </article>
      </div>
    </template>

    <!-- ══════════ CLAIMS ══════════ -->
    <template v-else-if="activeTab === 'claims'">
      <section class="app-grid-2 app-mt-16">
        <div class="app-stat">
          <span class="app-stat__label"><Icon name="lucide:file-clock" size="15" /> در جریان</span>
          <span class="app-stat__value">{{ pn(claimSummary.submitted + claimSummary.approved) }}</span>
        </div>
        <div class="app-stat">
          <span class="app-stat__label"><Icon name="lucide:wallet" size="15" /> مطالبات</span>
          <span class="app-stat__value app-stat__value--expense">{{ formatPrice(claimSummary.outstandingTotal) }}</span>
        </div>
      </section>

      <div class="ins-toolbar app-mt-16">
        <select v-model="claimStatusFilter" class="ins-input ins-filter">
          <option value="">همه وضعیت‌ها</option>
          <option value="draft">پیش‌نویس</option>
          <option value="submitted">ارسال‌شده</option>
          <option value="under_review">در بررسی</option>
          <option value="approved">تأییدشده</option>
          <option value="partially_approved">تأیید جزئی</option>
          <option value="rejected">ردشده</option>
          <option value="settled">تسویه‌شده</option>
        </select>
        <button type="button" class="app-iconbtn" aria-label="خسارت جدید" @click="openClaim()">
          <Icon name="lucide:plus" size="20" />
        </button>
      </div>

      <div v-if="loading" class="app-list app-mt-16" aria-busy="true">
        <div v-for="i in 3" :key="i" class="app-skel" style="height: 88px;" />
      </div>

      <AppEmpty v-else-if="!claims.length" icon="lucide:file-text" text="پرونده خسارتی ثبت نشده است" />

      <div v-else class="app-list app-mt-16">
        <button
          v-for="claim in claims"
          :key="claim.id"
          type="button"
          class="app-card app-pad ins-claim"
          @click="openClaimDetail(claim.id)"
        >
          <div class="ins-claim__head">
            <span class="app-row__title">{{ claim.claimNumber }}</span>
            <span class="app-pill" :class="claimPill(claim.status)">{{ claimStatusLabel(claim.status) }}</span>
          </div>
          <p class="app-row__sub">
            {{ claim.patientFirstName }} {{ claim.patientLastName }} · {{ claim.providerName }}
          </p>
          <div class="ins-chips">
            <span class="app-pill app-pill--neutral">مطالبه {{ formatPrice(claim.claimedAmount) }}</span>
            <span class="app-pill app-pill--green">تأیید {{ formatPrice(claim.approvedAmount) }}</span>
            <span v-if="Number(claim.outstandingAmount) > 0" class="app-pill app-pill--amber">
              مانده {{ formatPrice(claim.outstandingAmount) }}
            </span>
          </div>
        </button>
      </div>
    </template>

    <!-- ══════════ RECEIVABLES ══════════ -->
    <template v-else>
      <section class="app-grid-2 app-mt-16">
        <div class="app-stat">
          <span class="app-stat__label">کل تأییدشده</span>
          <span class="app-stat__value app-stat__value--income">{{ formatPrice(claimSummary.approvedTotal) }}</span>
        </div>
        <div class="app-stat">
          <span class="app-stat__label">کل تسویه‌شده</span>
          <span class="app-stat__value">{{ formatPrice(claimSummary.settledTotal) }}</span>
        </div>
        <div class="app-stat">
          <span class="app-stat__label">مانده مطالبات</span>
          <span class="app-stat__value app-stat__value--expense">{{ formatPrice(claimSummary.outstandingTotal) }}</span>
        </div>
        <div class="app-stat">
          <span class="app-stat__label">سهم بیماران</span>
          <span class="app-stat__value">{{ formatPrice(claimSummary.patientShareTotal) }}</span>
        </div>
      </section>

      <h2 class="app-section app-mt-24">مطالبات به تفکیک بیمه‌گر</h2>

      <AppEmpty v-if="!receivables.length" icon="lucide:inbox" text="مطالبه‌ای وجود ندارد" />

      <div v-else class="app-list app-mt-8">
        <div v-for="row in receivables" :key="row.providerId" class="app-card app-pad">
          <div class="ins-claim__head">
            <span class="app-row__title">{{ row.providerName }}</span>
            <span class="app-pill app-pill--amber">{{ formatPrice(row.outstandingTotal) }}</span>
          </div>
          <p class="app-row__sub">
            {{ pn(row.claimCount) }} پرونده · تأیید {{ formatPrice(row.approvedTotal) }} · تسویه {{ formatPrice(row.settledTotal) }}
          </p>
        </div>
      </div>
    </template>

    <!-- ══════════ PROVIDER SHEET ══════════ -->
    <AppSheet v-model="providerOpen" :title="providerForm.id ? 'ویرایش بیمه‌گر' : 'بیمه‌گر جدید'">
      <div class="ins-form">
        <AppField label="نام" required>
          <input v-model="providerForm.name" class="ins-input" type="text" placeholder="مثلاً بیمه سلامت">
        </AppField>
        <div class="ins-grid">
          <AppField label="کد">
            <input v-model="providerForm.code" class="ins-input" type="text">
          </AppField>
          <AppField label="نوع">
            <select v-model="providerForm.type" class="ins-input">
              <option value="basic">پایه</option>
              <option value="supplementary">تکمیلی</option>
              <option value="other">سایر</option>
            </select>
          </AppField>
        </div>
        <div class="ins-grid">
          <AppField label="تلفن">
            <input v-model="providerForm.phone" class="ins-input" type="text" dir="ltr">
          </AppField>
          <AppField label="ایمیل">
            <input v-model="providerForm.email" class="ins-input" type="email" dir="ltr">
          </AppField>
        </div>
        <AppField label="آدرس">
          <textarea v-model="providerForm.address" class="ins-input" rows="2" />
        </AppField>
      </div>
      <template #footer>
        <button type="button" class="app-btn app-btn--ghost" @click="providerOpen = false">انصراف</button>
        <button type="button" class="app-btn app-btn--primary" :disabled="saving || !providerForm.name.trim()" @click="saveProvider">
          <Icon v-if="saving" name="lucide:loader-2" size="16" class="app-spin" /> ذخیره
        </button>
      </template>
    </AppSheet>

    <!-- ══════════ PLAN SHEET ══════════ -->
    <AppSheet v-model="planOpen" :title="planForm.id ? 'ویرایش طرح' : 'طرح بیمه جدید'">
      <div class="ins-form">
        <AppField label="بیمه‌گر" required>
          <select v-model="planForm.providerId" class="ins-input">
            <option value="">— انتخاب —</option>
            <option v-for="p in providers" :key="p.id" :value="p.id">{{ p.name }}</option>
          </select>
        </AppField>
        <AppField label="نام طرح" required>
          <input v-model="planForm.name" class="ins-input" type="text">
        </AppField>
        <div class="ins-grid">
          <AppField label="درصد پوشش">
            <input v-model.number="planForm.coverageRate" class="ins-input" type="number" min="0" max="100">
          </AppField>
          <AppField label="فرانشیز بیمار (٪)">
            <input v-model.number="planForm.copaymentRate" class="ins-input" type="number" min="0" max="100">
          </AppField>
        </div>
        <div class="ins-grid">
          <AppField label="کسر ثابت (تومان)">
            <input v-model.number="planForm.deductibleAmount" class="ins-input" type="number" min="0">
          </AppField>
          <AppField label="سقف پوشش (تومان)">
            <input v-model.number="planForm.maxCoverageAmount" class="ins-input" type="number" min="0">
          </AppField>
        </div>
      </div>
      <template #footer>
        <button type="button" class="app-btn app-btn--ghost" @click="planOpen = false">انصراف</button>
        <button
          type="button"
          class="app-btn app-btn--primary"
          :disabled="saving || !planForm.providerId || !planForm.name.trim()"
          @click="savePlan"
        >
          <Icon v-if="saving" name="lucide:loader-2" size="16" class="app-spin" /> ذخیره
        </button>
      </template>
    </AppSheet>

    <!-- ══════════ CLAIM SHEET ══════════ -->
    <AppSheet v-model="claimOpen" title="پرونده خسارت جدید">
      <div class="ins-form">
        <AppField label="بیمار" required>
          <button type="button" class="ins-pick" @click="patientSearchOpen = true">
            <Icon name="lucide:search" size="16" />
            <span>{{ claimPatient ? `${claimPatient.firstName ?? ''} ${claimPatient.lastName ?? ''}`.trim() : 'انتخاب بیمار' }}</span>
          </button>
        </AppField>

        <AppField label="بیمه‌گر" required>
          <select v-model="claimForm.providerId" class="ins-input" @change="onClaimProviderChange">
            <option value="">— انتخاب —</option>
            <option v-for="p in providers" :key="p.id" :value="p.id">{{ p.name }}</option>
          </select>
        </AppField>

        <AppField v-if="claimPolicies.length" label="بیمه‌نامه">
          <select v-model="claimForm.policyId" class="ins-input">
            <option value="">— بدون بیمه‌نامه —</option>
            <option v-for="pol in claimPolicies" :key="pol.id" :value="pol.id">
              {{ pol.planName || 'بدون طرح' }} — {{ pol.policyNumber || 'بدون شماره' }}
            </option>
          </select>
        </AppField>

        <AppField label="اقلام از صورتحساب‌ها">
          <div v-if="!claimBilling.length" class="ins-hint">صورتحساب بدون فاکتور برای این بیمار یافت نشد.</div>
          <div v-else class="ins-checks">
            <label v-for="rec in claimBilling" :key="rec.id" class="ins-check">
              <input v-model="claimForm.billingRecordIds" type="checkbox" :value="rec.id">
              <span>{{ rec.description }}</span>
              <span class="ins-check__amount">{{ formatPrice(rec.amount) }}</span>
            </label>
          </div>
        </AppField>

        <AppField label="یادداشت">
          <textarea v-model="claimForm.notes" class="ins-input" rows="2" />
        </AppField>
      </div>
      <template #footer>
        <button type="button" class="app-btn app-btn--ghost" @click="claimOpen = false">انصراف</button>
        <button
          type="button"
          class="app-btn app-btn--primary"
          :disabled="saving || !claimPatient || !claimForm.providerId || !claimForm.billingRecordIds.length"
          @click="saveClaim"
        >
          <Icon v-if="saving" name="lucide:loader-2" size="16" class="app-spin" /> تشکیل پرونده
        </button>
      </template>
    </AppSheet>

    <!-- ══════════ CLAIM DETAIL ══════════ -->
    <AppSheet v-model="detailOpen" :title="detail?.claimNumber || 'پرونده خسارت'" :subtitle="detail ? claimStatusLabel(detail.status) : ''">
      <div v-if="detail" class="ins-form">
        <div class="ins-summary">
          <div><span>مطالبه</span><strong>{{ formatPrice(detail.claimedAmount) }}</strong></div>
          <div><span>تأیید</span><strong class="is-income">{{ formatPrice(detail.approvedAmount) }}</strong></div>
          <div><span>تسویه</span><strong>{{ formatPrice(detail.settledAmount) }}</strong></div>
          <div><span>مانده</span><strong class="is-expense">{{ formatPrice(detail.outstandingAmount) }}</strong></div>
        </div>

        <div class="ins-list">
          <div v-for="item in detail.items" :key="item.id" class="ins-item">
            <span class="app-row__body">
              <span class="app-row__title">{{ item.description }}</span>
              <span class="app-row__sub">
                {{ formatPrice(item.amount) }} · تأیید {{ formatPrice(item.approvedAmount) }}
              </span>
            </span>
            <span class="app-pill" :class="itemPill(item.status)">{{ itemStatusLabel(item.status) }}</span>
          </div>
        </div>

        <div class="ins-actions">
          <button
            v-if="detail.status === 'draft'"
            type="button"
            class="app-btn app-btn--primary"
            @click="respondClaim('submitted')"
          >
            ارسال به بیمه‌گر
          </button>
          <button
            v-if="['submitted', 'under_review'].includes(detail.status)"
            type="button"
            class="app-btn app-btn--ghost"
            @click="respondClaim('under_review')"
          >
            در حال بررسی
          </button>
          <button
            v-if="['submitted', 'under_review'].includes(detail.status)"
            type="button"
            class="app-btn app-btn--primary"
            @click="respondClaim('approved')"
          >
            تأیید کامل
          </button>
          <button
            v-if="['submitted', 'under_review'].includes(detail.status)"
            type="button"
            class="app-btn app-btn--ghost"
            @click="respondClaim('rejected')"
          >
            رد
          </button>
          <button
            v-if="['approved', 'partially_approved'].includes(detail.status)"
            type="button"
            class="app-btn app-btn--primary"
            @click="settlementOpen = true"
          >
            ثبت تسویه
          </button>
        </div>

        <div v-if="detail.settlements?.length" class="ins-list">
          <p class="ins-section-title">تسویه‌ها</p>
          <div v-for="s in detail.settlements" :key="s.id" class="ins-item">
            <span class="app-row__body">
              <span class="app-row__title">{{ formatPrice(s.amount) }}</span>
              <span class="app-row__sub">{{ formatJalaliDateShort(s.receivedAt) }} · {{ s.reference || s.method }}</span>
            </span>
          </div>
        </div>
      </div>
    </AppSheet>

    <!-- Settlement sheet -->
    <AppSheet v-model="settlementOpen" title="ثبت تسویه بیمه">
      <div class="ins-form">
        <AppField label="مبلغ (تومان)" required>
          <input v-model.number="settlementForm.amount" class="ins-input" type="number" min="0">
        </AppField>
        <div class="ins-grid">
          <AppField label="روش">
            <select v-model="settlementForm.method" class="ins-input">
              <option value="bank_transfer">انتقال بانکی</option>
              <option value="cash">نقدی</option>
              <option value="cheque">چک</option>
              <option value="other">سایر</option>
            </select>
          </AppField>
          <AppField label="شماره مرجع">
            <input v-model="settlementForm.reference" class="ins-input" type="text" dir="ltr">
          </AppField>
        </div>
      </div>
      <template #footer>
        <button type="button" class="app-btn app-btn--ghost" @click="settlementOpen = false">انصراف</button>
        <button type="button" class="app-btn app-btn--primary" :disabled="saving || !settlementForm.amount" @click="saveSettlement">
          <Icon v-if="saving" name="lucide:loader-2" size="16" class="app-spin" /> ثبت
        </button>
      </template>
    </AppSheet>

    <PatientSearchDialog v-model="patientSearchOpen" @select="onClaimPatientSelected" />
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'

definePageMeta({ layout: 'app', appTitle: 'بیمه', appSubtitle: 'بیمه‌گران، طرح‌ها و خسارت‌ها' })

interface Provider {
  id: string
  name: string
  code?: string | null
  type: string
  contactName?: string | null
  phone?: string | null
  email?: string | null
  address?: string | null
  isActive: boolean
  planCount?: number
  policyCount?: number
}

interface Plan {
  id: string
  providerId: string
  providerName?: string | null
  name: string
  coverageRate: string | number
  copaymentRate: string | number
  deductibleAmount: string | number
  maxCoverageAmount?: string | number | null
}

interface Claim {
  id: string
  claimNumber: string
  patientFirstName?: string | null
  patientLastName?: string | null
  providerName?: string | null
  status: string
  claimedAmount: string | number
  approvedAmount: string | number
  outstandingAmount?: string | number
}

interface Policy {
  id: string
  planName?: string | null
  policyNumber?: string | null
}

interface BillingRecord {
  id: string
  description: string
  amount: string | number
  status: string
}

const { apiFetch } = useApi()
const { $toast } = useNuxtApp()
const { pn } = useLang()
const { formatPrice, formatJalaliDateShort } = useFormatting()

const tabs = [
  { key: 'providers' as const, label: 'بیمه‌گران' },
  { key: 'plans' as const, label: 'طرح‌ها' },
  { key: 'claims' as const, label: 'خسارت‌ها' },
  { key: 'receivables' as const, label: 'مطالبات' },
]
const activeTab = ref<'providers' | 'plans' | 'claims' | 'receivables'>('providers')

const providers = ref<Provider[]>([])
const plans = ref<Plan[]>([])
const claims = ref<Claim[]>([])
const receivables = ref<Array<{ providerId: string; providerName: string; claimCount: number; approvedTotal: number; settledTotal: number; outstandingTotal: number }>>([])
const claimSummary = ref({ submitted: 0, approved: 0, approvedTotal: 0, settledTotal: 0, outstandingTotal: 0, patientShareTotal: 0 })

const loading = ref(false)
const saving = ref(false)
const providerSearch = ref('')
const planProviderFilter = ref('')
const claimStatusFilter = ref('')

const providerOpen = ref(false)
const planOpen = ref(false)
const claimOpen = ref(false)
const detailOpen = ref(false)
const settlementOpen = ref(false)
const patientSearchOpen = ref(false)

const providerForm = ref<{ id?: string; name: string; code: string; type: string; phone: string; email: string; address: string }>({
  name: '', code: '', type: 'basic', phone: '', email: '', address: '',
})
const planForm = ref<{ id?: string; providerId: string; name: string; coverageRate: number; copaymentRate: number; deductibleAmount: number; maxCoverageAmount: number | null }>({
  providerId: '', name: '', coverageRate: 70, copaymentRate: 0, deductibleAmount: 0, maxCoverageAmount: null,
})
const claimPatient = ref<{ id: string; firstName?: string | null; lastName?: string | null } | null>(null)
const claimPolicies = ref<Policy[]>([])
const claimBilling = ref<BillingRecord[]>([])
const claimForm = ref<{ providerId: string; policyId: string; billingRecordIds: string[]; notes: string }>({
  providerId: '', policyId: '', billingRecordIds: [], notes: '',
})
const detail = ref<any>(null)
const settlementForm = ref({ amount: 0, method: 'bank_transfer', reference: '' })

const filteredProviders = computed(() => {
  const q = providerSearch.value.trim().toLowerCase()
  return providers.value.filter((p) => !q || `${p.name} ${p.code ?? ''}`.toLowerCase().includes(q))
})

const filteredPlans = computed(() =>
  plans.value.filter((p) => !planProviderFilter.value || p.providerId === planProviderFilter.value),
)

function providerTypeLabel(type: string) {
  return type === 'supplementary' ? 'تکمیلی' : type === 'other' ? 'سایر' : 'پایه'
}

function claimStatusLabel(status: string) {
  const map: Record<string, string> = {
    draft: 'پیش‌نویس',
    submitted: 'ارسال‌شده',
    under_review: 'در بررسی',
    approved: 'تأییدشده',
    partially_approved: 'تأیید جزئی',
    rejected: 'ردشده',
    settled: 'تسویه‌شده',
    cancelled: 'لغوشده',
  }
  return map[status] || status
}

function claimPill(status: string) {
  if (status === 'settled' || status === 'approved') return 'app-pill--green'
  if (status === 'rejected' || status === 'cancelled') return 'app-pill--rose'
  if (status === 'partially_approved') return 'app-pill--amber'
  if (status === 'under_review' || status === 'submitted') return 'app-pill--teal'
  return 'app-pill--neutral'
}

function itemStatusLabel(status: string) {
  const map: Record<string, string> = {
    pending: 'در انتظار',
    approved: 'تأیید',
    partially_approved: 'تأیید جزئی',
    rejected: 'رد',
  }
  return map[status] || status
}

function itemPill(status: string) {
  return status === 'approved'
    ? 'app-pill--green'
    : status === 'rejected'
      ? 'app-pill--rose'
      : status === 'partially_approved'
        ? 'app-pill--amber'
        : 'app-pill--neutral'
}

async function loadProviders() {
  try {
    const res = await apiFetch<{ success: boolean; data: Provider[] }>('/api/insurance/providers')
    providers.value = res?.success ? res.data || [] : []
  } catch {
    providers.value = []
  }
}

async function loadPlans() {
  try {
    const res = await apiFetch<{ success: boolean; data: Plan[] }>('/api/insurance/plans')
    plans.value = res?.success ? res.data || [] : []
  } catch {
    plans.value = []
  }
}

async function loadClaims() {
  loading.value = true
  try {
    const qs = claimStatusFilter.value ? `?status=${claimStatusFilter.value}` : ''
    const res = await apiFetch<{ success: boolean; data: Claim[] }>(`/api/insurance/claims${qs}`)
    claims.value = res?.success ? res.data || [] : []
  } catch {
    claims.value = []
  } finally {
    loading.value = false
  }
}

async function loadReports() {
  try {
    const [summary, rows] = await Promise.all([
      apiFetch<{ success: boolean; data: any }>('/api/insurance/reports/summary'),
      apiFetch<{ success: boolean; data: any[] }>('/api/insurance/reports/receivables'),
    ])
    if (summary?.success) claimSummary.value = { ...claimSummary.value, ...summary.data }
    receivables.value = rows?.success ? (rows.data as any) || [] : []
  } catch {
    /* keep last known values */
  }
}

function openProvider(p?: Provider) {
  providerForm.value = p
    ? { id: p.id, name: p.name, code: p.code ?? '', type: p.type, phone: p.phone ?? '', email: p.email ?? '', address: p.address ?? '' }
    : { name: '', code: '', type: 'basic', phone: '', email: '', address: '' }
  providerOpen.value = true
}

async function saveProvider() {
  saving.value = true
  try {
    const body = {
      name: providerForm.value.name.trim(),
      code: providerForm.value.code.trim() || undefined,
      type: providerForm.value.type,
      phone: providerForm.value.phone.trim() || undefined,
      email: providerForm.value.email.trim() || undefined,
      address: providerForm.value.address.trim() || undefined,
    }
    const res = providerForm.value.id
      ? await apiFetch<{ success: boolean }>(`/api/insurance/providers/${providerForm.value.id}`, { method: 'PUT', body })
      : await apiFetch<{ success: boolean }>('/api/insurance/providers', { method: 'POST', body })
    if (res?.success) {
      $toast.success('ذخیره شد')
      providerOpen.value = false
      await loadProviders()
    }
  } catch (err) {
    const e = err as { data?: { error?: string } }
    $toast.error(e.data?.error || 'ذخیره ناموفق بود')
  } finally {
    saving.value = false
  }
}

function openPlan(plan?: Plan) {
  planForm.value = plan
    ? {
        id: plan.id,
        providerId: plan.providerId,
        name: plan.name,
        coverageRate: Number(plan.coverageRate),
        copaymentRate: Number(plan.copaymentRate),
        deductibleAmount: Number(plan.deductibleAmount),
        maxCoverageAmount: plan.maxCoverageAmount ? Number(plan.maxCoverageAmount) : null,
      }
    : { providerId: planProviderFilter.value || '', name: '', coverageRate: 70, copaymentRate: 0, deductibleAmount: 0, maxCoverageAmount: null }
  planOpen.value = true
}

async function savePlan() {
  saving.value = true
  try {
    const body = {
      providerId: planForm.value.providerId,
      name: planForm.value.name.trim(),
      coverageRate: planForm.value.coverageRate,
      copaymentRate: planForm.value.copaymentRate,
      deductibleAmount: planForm.value.deductibleAmount,
      maxCoverageAmount: planForm.value.maxCoverageAmount,
    }
    const res = planForm.value.id
      ? await apiFetch<{ success: boolean }>(`/api/insurance/plans/${planForm.value.id}`, { method: 'PUT', body })
      : await apiFetch<{ success: boolean }>('/api/insurance/plans', { method: 'POST', body })
    if (res?.success) {
      $toast.success('ذخیره شد')
      planOpen.value = false
      await loadPlans()
    }
  } catch (err) {
    const e = err as { data?: { error?: string } }
    $toast.error(e.data?.error || 'ذخیره ناموفق بود')
  } finally {
    saving.value = false
  }
}

function openClaim() {
  claimPatient.value = null
  claimPolicies.value = []
  claimBilling.value = []
  claimForm.value = { providerId: '', policyId: '', billingRecordIds: [], notes: '' }
  claimOpen.value = true
}

async function onClaimPatientSelected(patient: { id: string; firstName?: string | null; lastName?: string | null }) {
  claimPatient.value = patient
  await Promise.all([loadClaimPolicies(), loadClaimBilling()])
}

async function loadClaimPolicies() {
  const pid = claimPatient.value?.id
  if (!pid) return
  try {
    const res = await apiFetch<{ success: boolean; data: Policy[] }>(`/api/insurance/patients/${pid}/policies`)
    claimPolicies.value = res?.success ? res.data || [] : []
    const primary = claimPolicies.value[0]
    if (primary) claimForm.value.policyId = primary.id
  } catch {
    claimPolicies.value = []
  }
}

async function loadClaimBilling() {
  const pid = claimPatient.value?.id
  if (!pid) return
  try {
    const res = await apiFetch<{ success: boolean; data: BillingRecord[] }>(`/api/billing/records?patientId=${pid}`)
    const rows = res?.success ? res.data || [] : []
    claimBilling.value = rows.filter((row) => row.status !== 'cancelled' && row.status !== 'paid')
    claimForm.value.billingRecordIds = claimBilling.value.map((row) => row.id)
  } catch {
    claimBilling.value = []
  }
}

function onClaimProviderChange() {
  const policy = claimPolicies.value.find((p) => {
    const full = claimPolicies.value.find((x) => x.id === p.id)
    return full?.id === claimForm.value.policyId
  })
  if (!policy) claimForm.value.policyId = ''
}

async function saveClaim() {
  if (!claimPatient.value) return
  saving.value = true
  try {
    const res = await apiFetch<{ success: boolean }>('/api/insurance/claims', {
      method: 'POST',
      body: {
        patientId: claimPatient.value.id,
        providerId: claimForm.value.providerId,
        policyId: claimForm.value.policyId || undefined,
        billingRecordIds: claimForm.value.billingRecordIds,
        notes: claimForm.value.notes.trim() || undefined,
      },
    })
    if (res?.success) {
      $toast.success('پرونده خسارت تشکیل شد')
      claimOpen.value = false
      await Promise.all([loadClaims(), loadReports()])
    }
  } catch (err) {
    const e = err as { data?: { error?: string } }
    $toast.error(e.data?.error || 'تشکیل پرونده ناموفق بود')
  } finally {
    saving.value = false
  }
}

async function openClaimDetail(id: string) {
  try {
    const res = await apiFetch<{ success: boolean; data: any }>(`/api/insurance/claims/${id}`)
    if (res?.success) {
      detail.value = res.data
      detailOpen.value = true
    }
  } catch {
    $toast.error('دریافت پرونده ناموفق بود')
  }
}

async function respondClaim(status: string) {
  if (!detail.value) return
  try {
    const res = await apiFetch<{ success: boolean }>(`/api/insurance/claims/${detail.value.id}/respond`, {
      method: 'POST',
      body: { status },
    })
    if (res?.success) {
      $toast.success('وضعیت ثبت شد')
      await Promise.all([openClaimDetail(detail.value.id), loadClaims(), loadReports()])
    }
  } catch (err) {
    const e = err as { data?: { error?: string } }
    $toast.error(e.data?.error || 'ثبت وضعیت ناموفق بود')
  }
}

async function saveSettlement() {
  if (!detail.value) return
  saving.value = true
  try {
    const res = await apiFetch<{ success: boolean }>(`/api/insurance/claims/${detail.value.id}/settle`, {
      method: 'POST',
      body: {
        amount: settlementForm.value.amount,
        method: settlementForm.value.method,
        reference: settlementForm.value.reference.trim() || undefined,
      },
    })
    if (res?.success) {
      $toast.success('تسویه ثبت شد')
      settlementOpen.value = false
      settlementForm.value = { amount: 0, method: 'bank_transfer', reference: '' }
      await Promise.all([openClaimDetail(detail.value.id), loadClaims(), loadReports()])
    }
  } catch (err) {
    const e = err as { data?: { error?: string } }
    $toast.error(e.data?.error || 'ثبت تسویه ناموفق بود')
  } finally {
    saving.value = false
  }
}

onMounted(async () => {
  await Promise.all([loadProviders(), loadPlans(), loadClaims(), loadReports()])
})
</script>

<style scoped>
.ins-tabs {
  display: flex;
  width: 100%;
  overflow-x: auto;
}

.ins-tabs .app-seg__btn {
  flex: 1 0 auto;
  white-space: nowrap;
}

.ins-toolbar {
  display: flex;
  align-items: center;
  gap: 8px;
}

.ins-search {
  flex: 1 1 auto;
}

.ins-filter {
  flex: 1 1 auto;
}

.ins-row {
  display: flex;
  align-items: center;
  gap: 10px;
}

.ins-plan {
  position: relative;
}

.ins-plan__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.ins-plan__edit {
  position: absolute;
  inset-inline-end: 10px;
  top: 10px;
}

.ins-chips {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-top: 8px;
}

.ins-claim {
  display: flex;
  flex-direction: column;
  gap: 6px;
  width: 100%;
  text-align: start;
  cursor: pointer;
}

.ins-claim__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.ins-form {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.ins-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
}

.ins-input {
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

.ins-input:focus {
  border-color: var(--app-brand);
  box-shadow: 0 0 0 3px var(--app-brand-soft);
}

.ins-pick {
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

.ins-hint {
  font-size: 12.5px;
  color: var(--app-text-2);
}

.ins-checks {
  display: flex;
  flex-direction: column;
  gap: 6px;
  max-height: 220px;
  overflow-y: auto;
}

.ins-check {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 10px;
  border-radius: 10px;
  border: 1px solid var(--app-border);
  font-size: 12.5px;
  cursor: pointer;
}

.ins-check input {
  accent-color: var(--app-brand);
}

.ins-check__amount {
  margin-inline-start: auto;
  font-weight: 700;
}

.ins-summary {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 10px;
}

.ins-summary div {
  display: flex;
  flex-direction: column;
  gap: 3px;
  padding: 10px 12px;
  border-radius: 12px;
  background: var(--app-surface-2);
  font-size: 12px;
}

.ins-summary strong {
  font-size: 14px;
}

.is-income {
  color: var(--app-income, #16a34a);
}

.is-expense {
  color: var(--app-expense, #e11d48);
}

.ins-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.ins-item {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 12px;
  border-radius: 12px;
  border: 1px solid var(--app-border);
}

.ins-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.ins-actions .app-btn {
  width: auto;
}

.ins-section-title {
  font-size: 12.5px;
  font-weight: 700;
  color: var(--app-text-2);
  margin: 0;
}
</style>
