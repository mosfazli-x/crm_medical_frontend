<template>
  <div class="app-rise">
    <!-- Tabs -->
    <div class="app-seg inv-tabs">
      <button type="button" class="app-seg__btn" :class="{ active: tab === 'products' }" @click="tab = 'products'">
        محصولات
      </button>
      <button
        v-if="canUsage"
        type="button"
        class="app-seg__btn"
        :class="{ active: tab === 'usage' }"
        @click="tab = 'usage'"
      >
        مصرف بیمار
      </button>
    </div>

    <!-- ═══════ Products ═══════ -->
    <template v-if="tab === 'products'">
      <div class="app-search app-mt-16">
        <Icon class="app-search__icon" name="lucide:search" size="18" />
        <input v-model="search" class="app-input" type="search" placeholder="جستجوی محصول یا کد…" aria-label="جستجو">
      </div>

      <div v-if="loading" class="app-list app-mt-16" aria-busy="true">
        <div v-for="i in 4" :key="i" class="app-skel" style="height: 92px;" />
      </div>

      <div v-else-if="error" class="app-empty app-mt-16">
        <span class="app-empty__icon"><Icon name="lucide:triangle-alert" size="26" /></span>
        <p>دریافت انبار ناموفق بود</p>
        <button type="button" class="app-btn app-btn--ghost" style="width: auto;" @click="fetchAll">
          <Icon name="lucide:refresh-cw" size="16" /> تلاش دوباره
        </button>
      </div>

      <AppEmpty v-else-if="!filteredProducts.length" icon="lucide:package" text="محصولی یافت نشد" />

      <div v-else class="app-list app-mt-16">
        <button
          v-for="p in filteredProducts"
          :key="p.id"
          type="button"
          class="app-card app-pad inv"
          :class="{ 'inv--low': stockState(p) !== 'healthy' }"
          @click="canStock && openStock(p)"
        >
          <div class="inv__head">
            <h3 class="inv__name">{{ p.name }}</h3>
            <span class="app-pill" :class="stockPill(p)">{{ stockLabel(p) }}</span>
          </div>
          <div class="inv__meta">
            <span v-if="p.categoryName" class="app-pill app-pill--neutral">{{ p.categoryName }}</span>
            <span v-if="p.sku" class="inv__sku" dir="ltr">{{ p.sku }}</span>
          </div>
          <div class="inv__foot">
            <span class="inv__stock">موجودی: {{ pn(toNum(p.currentStock)) }} {{ p.unit || '' }}</span>
            <span v-if="p.sellingPrice" class="inv__price">{{ formatPrice(p.sellingPrice) }}</span>
          </div>
        </button>
      </div>
    </template>

    <!-- ═══════ Patient usage ═══════ -->
    <template v-else>
      <button type="button" class="app-btn app-btn--primary app-mt-16" @click="openUsage">
        <Icon name="lucide:plus" size="17" /> ثبت مصرف
      </button>

      <div v-if="usagesLoading" class="app-list app-mt-16" aria-busy="true">
        <div v-for="i in 4" :key="i" class="app-skel" style="height: 84px;" />
      </div>

      <AppEmpty v-else-if="!usages.length" icon="lucide:pill" text="مصرفی ثبت نشده است" />

      <div v-else class="app-list app-mt-16">
        <article v-for="u in usages" :key="u.id" class="app-card app-pad inv-use">
          <div class="inv-use__head">
            <h3 class="inv-use__patient">{{ u.patientName }} {{ u.patientLastName }}</h3>
            <span class="inv-use__qty">{{ pn(toNum(u.quantity)) }} {{ u.productUnit || '' }}</span>
          </div>
          <p class="inv-use__product">{{ u.productName }}</p>
          <div class="inv-use__foot">
            <span>{{ formatJalaliDateShort(u.usedAt) }}</span>
            <span v-if="u.totalPrice">{{ formatPrice(u.totalPrice) }}</span>
          </div>
        </article>
      </div>
    </template>

    <!-- Stock movement sheet -->
    <AppSheet v-model="stockOpen" :title="stockProduct?.name || ''" subtitle="ثبت گردش انبار">
      <div class="inv-form">
        <AppField label="نوع">
          <select v-model="stockForm.movement_type" class="inv-select">
            <option value="in">ورود</option>
            <option value="out">خروج</option>
            <option value="adjustment">اصلاح</option>
          </select>
        </AppField>
        <AppField label="تعداد" required>
          <input v-model="stockForm.quantity" class="inv-select" type="number" min="0" inputmode="numeric" placeholder="0">
        </AppField>
        <AppField label="قیمت واحد">
          <input v-model="stockForm.unit_price" class="inv-select" type="number" min="0" inputmode="numeric" placeholder="اختیاری">
        </AppField>
        <AppField label="مرجع">
          <input v-model="stockForm.reference" class="inv-select" type="text" placeholder="اختیاری">
        </AppField>
      </div>
      <template #footer>
        <button type="button" class="app-btn app-btn--ghost" @click="stockOpen = false">انصراف</button>
        <button type="button" class="app-btn app-btn--primary" :disabled="saving" @click="submitStock">
          <Icon v-if="saving" name="lucide:loader-2" size="16" class="app-spin" /> ثبت
        </button>
      </template>
    </AppSheet>

    <!-- Usage sheet -->
    <AppSheet v-model="usageOpen" title="ثبت مصرف بیمار">
      <div class="inv-form">
        <AppField label="بیمار" required>
          <div v-if="usagePatient" class="inv-chip">
            <span>{{ usagePatient.firstName }} {{ usagePatient.lastName }}</span>
            <button type="button" class="inv-chip__x" aria-label="تغییر" @click="usagePatient = null">
              <Icon name="lucide:x" size="13" />
            </button>
          </div>
          <template v-else>
            <input v-model="patientQuery" class="inv-select" type="search" placeholder="جستجوی نام یا موبایل…">
            <div v-if="patientResults.length" class="inv-results">
              <button
                v-for="p in patientResults"
                :key="p.id"
                type="button"
                class="inv-result"
                @click="pickPatient(p)"
              >
                {{ p.firstName }} {{ p.lastName }}
                <span class="app-muted" dir="ltr">{{ p.phone || '' }}</span>
              </button>
            </div>
          </template>
        </AppField>

        <AppField label="محصول" required>
          <select v-model="usageForm.product_id" class="inv-select">
            <option :value="null" disabled>انتخاب محصول…</option>
            <option v-for="p in products" :key="p.id" :value="p.id">{{ p.name }}</option>
          </select>
        </AppField>

        <div class="inv-grid">
          <AppField label="تعداد" required>
            <input v-model="usageForm.quantity" class="inv-select" type="number" min="0" inputmode="numeric" placeholder="0">
          </AppField>
          <AppField label="قیمت واحد">
            <input v-model="usageForm.unit_price" class="inv-select" type="number" min="0" inputmode="numeric" placeholder="اختیاری">
          </AppField>
        </div>

        <AppField label="یادداشت">
          <input v-model="usageForm.notes" class="inv-select" type="text" placeholder="اختیاری">
        </AppField>
      </div>
      <template #footer>
        <button type="button" class="app-btn app-btn--ghost" @click="usageOpen = false">انصراف</button>
        <button type="button" class="app-btn app-btn--primary" :disabled="savingUsage" @click="submitUsage">
          <Icon v-if="savingUsage" name="lucide:loader-2" size="16" class="app-spin" /> ثبت
        </button>
      </template>
    </AppSheet>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch, onMounted } from 'vue'

definePageMeta({ layout: 'app', appTitle: 'انبار', appSubtitle: 'محصولات، گردش و مصرف' })

interface ProductRow {
  id: string
  name: string
  sku: string | null
  categoryName: string | null
  unit: string | null
  sellingPrice: string | null
  currentStock: string | null
  minStockLevel: string | null
}
interface UsageRow {
  id: string
  patientName: string | null
  patientLastName: string | null
  productName: string | null
  productUnit: string | null
  quantity: string | number | null
  totalPrice: string | null
  usedAt: string
}
interface PatientOption {
  id: string
  firstName: string
  lastName: string
  phone?: string | null
}

const { apiFetch } = useApi()
const { $toast } = useNuxtApp()
const { pn } = useLang()
const { formatPrice, formatJalaliDateShort } = useFormatting()
const { user } = useAuth()

const canStock = computed(() => ['admin_doctor', 'pharmacy'].includes(user.value?.role || ''))
const canUsage = canStock

const tab = ref<'products' | 'usage'>('products')
const search = ref('')
const products = ref<ProductRow[]>([])
const usages = ref<UsageRow[]>([])
const loading = ref(false)
const usagesLoading = ref(false)
const error = ref(false)

const toNum = (v: string | number | null | undefined) => Number(v) || 0

type StockState = 'healthy' | 'low' | 'out'
function stockState(p: ProductRow): StockState {
  const stock = toNum(p.currentStock)
  const min = toNum(p.minStockLevel)
  if (stock <= 0) return 'out'
  if (min > 0 && stock <= min) return 'low'
  return 'healthy'
}
const stockPill = (p: ProductRow) =>
  ({ healthy: 'app-pill--green', low: 'app-pill--amber', out: 'app-pill--rose' })[stockState(p)]
const stockLabel = (p: ProductRow) =>
  ({ healthy: 'موجود', low: 'کم‌موجود', out: 'ناموجود' })[stockState(p)]

const filteredProducts = computed(() => {
  const q = search.value.trim().toLowerCase()
  if (!q) return products.value
  return products.value.filter(
    (p) => p.name.toLowerCase().includes(q) || (p.sku || '').toLowerCase().includes(q),
  )
})

async function fetchAll() {
  loading.value = true
  error.value = false
  try {
    const res = await apiFetch<{ success: boolean; data: ProductRow[] }>('/api/inventory/products')
    products.value = res?.success ? (res.data || []) : []
  } catch {
    error.value = true
    $toast.error('دریافت انبار ناموفق بود')
  } finally {
    loading.value = false
  }
}

async function fetchUsages() {
  if (!canUsage.value) return
  usagesLoading.value = true
  try {
    const res = await apiFetch<{ success: boolean; data: UsageRow[] }>('/api/patient-usage')
    usages.value = res?.success ? (res.data || []) : []
  } catch {
    usages.value = []
  } finally {
    usagesLoading.value = false
  }
}

// ── Stock movement ────────────────────────────────────
const stockOpen = ref(false)
const stockProduct = ref<ProductRow | null>(null)
const stockForm = ref({ movement_type: 'in', quantity: '', unit_price: '', reference: '' })
const saving = ref(false)

function openStock(p: ProductRow) {
  stockProduct.value = p
  stockForm.value = { movement_type: 'in', quantity: '', unit_price: '', reference: '' }
  stockOpen.value = true
}

async function submitStock() {
  const product = stockProduct.value
  if (!product || !stockForm.value.quantity || toNum(stockForm.value.quantity) <= 0) {
    $toast.error('تعداد را وارد کنید')
    return
  }
  saving.value = true
  try {
    const res = await apiFetch<{ success: boolean }>('/api/inventory/stock-movements', {
      method: 'POST',
      body: {
        product_id: product.id,
        movement_type: stockForm.value.movement_type,
        quantity: toNum(stockForm.value.quantity),
        unit_price: stockForm.value.unit_price === '' ? null : toNum(stockForm.value.unit_price),
        reference: stockForm.value.reference.trim() || null,
      },
    })
    if (res?.success) {
      $toast.success('گردش انبار ثبت شد')
      stockOpen.value = false
      await fetchAll()
    } else {
      $toast.error('ثبت گردش ناموفق بود')
    }
  } catch (err) {
    const e = err as { data?: { error?: string } }
    $toast.error(e.data?.error || 'ثبت گردش ناموفق بود')
  } finally {
    saving.value = false
  }
}

// ── Patient usage ─────────────────────────────────────
const usageOpen = ref(false)
const usagePatient = ref<PatientOption | null>(null)
const usageForm = ref<{ product_id: string | null; quantity: string; unit_price: string; notes: string }>({
  product_id: null, quantity: '', unit_price: '', notes: '',
})
const savingUsage = ref(false)

const patientQuery = ref('')
const patientResults = ref<PatientOption[]>([])
let timer: ReturnType<typeof setTimeout> | undefined

watch(patientQuery, (q) => {
  if (timer) clearTimeout(timer)
  const query = q.trim()
  if (query.length < 2) {
    patientResults.value = []
    return
  }
  timer = setTimeout(() => searchPatients(query), 350)
})

async function searchPatients(q: string) {
  try {
    const res = await apiFetch<{ success: boolean; data: PatientOption[] }>(
      `/api/patient-usage/patients/search?q=${encodeURIComponent(q)}`,
    )
    patientResults.value = res?.success ? (res.data || []) : []
  } catch {
    patientResults.value = []
  }
}

function pickPatient(p: PatientOption) {
  usagePatient.value = p
  patientQuery.value = ''
  patientResults.value = []
}

function openUsage() {
  usagePatient.value = null
  patientQuery.value = ''
  patientResults.value = []
  usageForm.value = { product_id: null, quantity: '', unit_price: '', notes: '' }
  usageOpen.value = true
}

async function submitUsage() {
  if (!usagePatient.value || !usageForm.value.product_id || !usageForm.value.quantity) {
    $toast.error('بیمار، محصول و تعداد الزامی است')
    return
  }
  savingUsage.value = true
  try {
    const res = await apiFetch<{ success: boolean }>('/api/patient-usage', {
      method: 'POST',
      body: {
        patient_id: usagePatient.value.id,
        product_id: usageForm.value.product_id,
        quantity: toNum(usageForm.value.quantity),
        unit_price: usageForm.value.unit_price === '' ? null : toNum(usageForm.value.unit_price),
        notes: usageForm.value.notes.trim() || null,
      },
    })
    if (res?.success) {
      $toast.success('مصرف ثبت شد')
      usageOpen.value = false
      await Promise.all([fetchAll(), fetchUsages()])
    } else {
      $toast.error('ثبت مصرف ناموفق بود')
    }
  } catch (err) {
    const e = err as { data?: { error?: string } }
    $toast.error(e.data?.error || 'ثبت مصرف ناموفق بود')
  } finally {
    savingUsage.value = false
  }
}

onMounted(() => {
  void fetchAll()
  void fetchUsages()
})
</script>

<style scoped>
.inv-tabs {
  display: flex;
  width: 100%;
}

.inv-tabs .app-seg__btn {
  flex: 1 1 0;
}

.inv {
  display: flex;
  flex-direction: column;
  width: 100%;
  text-align: start;
  cursor: pointer;
}

.inv--low {
  border-color: var(--app-amber);
}

.inv__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.inv__name {
  margin: 0;
  font-size: 14.5px;
  font-weight: 700;
  color: var(--app-text);
}

.inv__meta {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-top: 8px;
}

.inv__sku {
  font-size: 11.5px;
  color: var(--app-muted);
}

.inv__foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-top: 10px;
  padding-top: 10px;
  border-top: 1px solid var(--app-border);
  font-size: 12.5px;
}

.inv__stock {
  font-weight: 700;
  color: var(--app-text-2);
}

.inv__price {
  color: var(--app-muted);
}

.inv-use__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.inv-use__patient {
  margin: 0;
  font-size: 14px;
  font-weight: 700;
  color: var(--app-text);
}

.inv-use__qty {
  font-size: 13px;
  font-weight: 800;
  color: var(--app-text-2);
}

.inv-use__product {
  margin: 6px 0 0;
  font-size: 12.5px;
  color: var(--app-text-2);
}

.inv-use__foot {
  display: flex;
  justify-content: space-between;
  margin-top: 8px;
  font-size: 11.5px;
  color: var(--app-muted);
}

.inv-form {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.inv-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
}

.inv-select {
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

.inv-select:focus {
  border-color: var(--app-brand);
  box-shadow: 0 0 0 3px var(--app-brand-soft);
}

.inv-results {
  display: flex;
  flex-direction: column;
  gap: 4px;
  margin-top: 8px;
  max-height: 180px;
  overflow-y: auto;
}

.inv-result {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 10px 12px;
  border-radius: 10px;
  border: 1px solid var(--app-border);
  background: var(--app-surface);
  font-family: inherit;
  font-size: 13px;
  color: var(--app-text);
  cursor: pointer;
  text-align: start;
}

.inv-chip {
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

.inv-chip__x {
  display: inline-flex;
  border: none;
  background: transparent;
  color: inherit;
  cursor: pointer;
}
</style>
