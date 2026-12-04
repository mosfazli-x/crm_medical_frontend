<template>
  <div class="app-rise">
    <div class="app-seg pr-tabs">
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

    <!-- ══════════ SUPPLIERS ══════════ -->
    <template v-if="activeTab === 'suppliers'">
      <div class="pr-toolbar app-mt-16">
        <div class="app-search pr-search">
          <Icon class="app-search__icon" name="lucide:search" size="17" />
          <input v-model="supplierSearch" class="app-input" type="search" placeholder="جستجوی تأمین‌کننده">
        </div>
        <button type="button" class="app-iconbtn" aria-label="تأمین‌کننده جدید" @click="openSupplier()">
          <Icon name="lucide:plus" size="20" />
        </button>
      </div>

      <AppEmpty v-if="!filteredSuppliers.length" icon="lucide:truck" text="تأمین‌کننده‌ای ثبت نشده است" />

      <div v-else class="app-list app-mt-16">
        <article v-for="s in filteredSuppliers" :key="s.id" class="app-card app-pad pr-row">
          <span class="app-row__body">
            <span class="app-row__title">{{ s.name }}</span>
            <span class="app-row__sub">
              <template v-if="s.contactName">{{ s.contactName }} · </template>
              <template v-if="s.phone">{{ s.phone }} · </template>
              {{ pn(s.orderCount || 0) }} سفارش
            </span>
          </span>
          <span v-if="Number(s.outstandingOrders) > 0" class="app-pill app-pill--amber">
            {{ pn(s.outstandingOrders) }} باز
          </span>
          <button type="button" class="app-iconbtn" aria-label="ویرایش" @click="openSupplier(s)">
            <Icon name="lucide:pencil" size="15" />
          </button>
        </article>
      </div>
    </template>

    <!-- ══════════ PURCHASE ORDERS ══════════ -->
    <template v-else-if="activeTab === 'orders'">
      <div class="pr-toolbar app-mt-16">
        <select v-model="orderStatusFilter" class="pr-input pr-filter" @change="loadOrders">
          <option value="">همه وضعیت‌ها</option>
          <option value="draft">پیش‌نویس</option>
          <option value="ordered">سفارش‌شده</option>
          <option value="partially_received">تحویل جزئی</option>
          <option value="received">تحویل کامل</option>
          <option value="cancelled">لغوشده</option>
        </select>
        <button type="button" class="app-iconbtn" aria-label="سفارش جدید" @click="openOrder()">
          <Icon name="lucide:plus" size="20" />
        </button>
      </div>

      <div v-if="ordersLoading" class="app-list app-mt-16" aria-busy="true">
        <div v-for="i in 3" :key="i" class="app-skel" style="height: 88px;" />
      </div>

      <AppEmpty v-else-if="!orders.length" icon="lucide:file-text" text="سفارش خریدی ثبت نشده است" />

      <div v-else class="app-list app-mt-16">
        <article v-for="o in orders" :key="o.id" class="app-card app-pad pr-order">
          <div class="pr-order__head">
            <span class="app-row__title">{{ o.orderNumber }}</span>
            <span class="app-pill" :class="orderPill(o.status)">{{ orderStatusLabel(o.status) }}</span>
          </div>
          <p class="app-row__sub">{{ o.supplierName }} · {{ formatJalaliDateShort(o.orderDate) }}</p>
          <div class="pr-chips">
            <span class="app-pill app-pill--neutral">{{ pn(o.itemCount) }} قلم</span>
            <span class="app-pill app-pill--indigo">{{ formatPrice(o.totalAmount) }}</span>
          </div>
          <div class="pr-actions">
            <button v-if="o.status === 'draft'" type="button" class="app-btn app-btn--primary pr-act" @click="approveOrder(o)">
              <Icon name="lucide:check" size="14" /> تأیید
            </button>
            <button
              v-if="o.status === 'ordered' || o.status === 'partially_received'"
              type="button"
              class="app-btn app-btn--ghost pr-act"
              @click="openReceipt(o)"
            >
              <Icon name="lucide:package-check" size="14" /> ثبت رسید
            </button>
            <button
              v-if="o.status !== 'received' && o.status !== 'cancelled'"
              type="button"
              class="app-iconbtn"
              aria-label="لغو"
              @click="cancelOrder(o)"
            >
              <Icon name="lucide:x" size="15" />
            </button>
          </div>
        </article>
      </div>
    </template>

    <!-- ══════════ GOODS RECEIPTS ══════════ -->
    <template v-else-if="activeTab === 'receipts'">
      <div class="pr-toolbar app-mt-16">
        <button type="button" class="app-btn app-btn--primary pr-add" @click="openReceipt()">
          <Icon name="lucide:package-plus" size="17" /> رسید کالای جدید
        </button>
        <button type="button" class="app-iconbtn" aria-label="به‌روزرسانی" @click="loadReceipts">
          <Icon name="lucide:refresh-cw" size="17" />
        </button>
      </div>

      <AppEmpty v-if="!receipts.length" icon="lucide:package" text="رسیدی ثبت نشده است" />

      <div v-else class="app-list app-mt-16">
        <article v-for="r in receipts" :key="r.id" class="app-card app-pad pr-order">
          <div class="pr-order__head">
            <span class="app-row__title">{{ r.receiptNumber }}</span>
            <span class="app-pill app-pill--green">{{ formatPrice(r.totalAmount) }}</span>
          </div>
          <p class="app-row__sub">
            {{ r.supplierName }} · {{ formatJalaliDateShort(r.receivedDate) }} · {{ pn(r.itemCount) }} قلم
          </p>
          <p v-if="r.supplierInvoiceNumber" class="app-row__sub" dir="ltr">
            فاکتور تأمین‌کننده: {{ r.supplierInvoiceNumber }}
          </p>
        </article>
      </div>
    </template>

    <!-- ══════════ BATCHES & EXPIRY ══════════ -->
    <template v-else>
      <section class="app-grid-2 app-mt-16">
        <div class="app-stat">
          <span class="app-stat__label">دسته فعال</span>
          <span class="app-stat__value">{{ pn(summary.batches.activeBatches) }}</span>
        </div>
        <div class="app-stat">
          <span class="app-stat__label">نزدیک انقضا</span>
          <span class="app-stat__value app-stat__value--expense">{{ pn(summary.batches.expiringSoon) }}</span>
        </div>
        <div class="app-stat">
          <span class="app-stat__label">منقضی‌شده</span>
          <span class="app-stat__value app-stat__value--expense">{{ pn(summary.batches.expired) }}</span>
        </div>
        <div class="app-stat">
          <span class="app-stat__label">ارزش سفارش‌های باز</span>
          <span class="app-stat__value">{{ formatPrice(summary.orders.openValue) }}</span>
        </div>
      </section>

      <div class="pr-toolbar app-mt-16">
        <select v-model="batchFilter" class="pr-input pr-filter" @change="loadBatches">
          <option value="">همه دسته‌ها</option>
          <option value="expiring">نزدیک انقضا (۳۰ روز)</option>
          <option value="expired">منقضی‌شده</option>
        </select>
        <button type="button" class="app-iconbtn" aria-label="همگام‌سازی انقضا" @click="syncExpiry">
          <Icon name="lucide:refresh-ccw" size="17" />
        </button>
      </div>

      <div v-if="batchesLoading" class="app-list app-mt-16" aria-busy="true">
        <div v-for="i in 3" :key="i" class="app-skel" style="height: 80px;" />
      </div>

      <AppEmpty v-else-if="!batches.length" icon="lucide:calendar-clock" text="دسته‌ای ثبت نشده است" />

      <div v-else class="app-list app-mt-16">
        <article v-for="b in batches" :key="b.id" class="app-card app-pad pr-batch">
          <div class="pr-order__head">
            <span class="app-row__title">{{ b.productName }}</span>
            <span class="app-pill" :class="batchPill(b)">{{ batchLabel(b) }}</span>
          </div>
          <div class="pr-chips">
            <span v-if="b.batchNumber" class="app-pill app-pill--neutral">دسته {{ b.batchNumber }}</span>
            <span v-if="b.lotNumber" class="app-pill app-pill--neutral">لات {{ b.lotNumber }}</span>
            <span class="app-pill app-pill--indigo">
              موجود {{ pn(Number(b.quantityRemaining)) }}
            </span>
            <span v-if="b.expiryDate" class="app-pill app-pill--neutral">
              انقضا {{ formatJalaliDateShort(b.expiryDate) }}
            </span>
          </div>
          <div class="pr-actions">
            <button
              type="button"
              class="app-btn app-btn--ghost pr-act"
              :disabled="Number(b.quantityRemaining) <= 0"
              @click="openWriteOff(b)"
            >
              <Icon name="lucide:trash-2" size="14" /> کسر موجودی
            </button>
          </div>
        </article>
      </div>
    </template>

    <!-- ══════════ SUPPLIER SHEET ══════════ -->
    <AppSheet v-model="supplierOpen" :title="supplierForm.id ? 'ویرایش تأمین‌کننده' : 'تأمین‌کننده جدید'">
      <div class="pr-form">
        <AppField label="نام" required>
          <input v-model="supplierForm.name" class="pr-input" type="text">
        </AppField>
        <div class="pr-grid">
          <AppField label="شخص رابط">
            <input v-model="supplierForm.contactName" class="pr-input" type="text">
          </AppField>
          <AppField label="تلفن">
            <input v-model="supplierForm.phone" class="pr-input" type="text" dir="ltr">
          </AppField>
        </div>
        <div class="pr-grid">
          <AppField label="کد اقتصادی">
            <input v-model="supplierForm.taxId" class="pr-input" type="text" dir="ltr">
          </AppField>
          <AppField label="شرایط پرداخت">
            <input v-model="supplierForm.paymentTerms" class="pr-input" type="text" placeholder="مثلاً ۳۰ روزه">
          </AppField>
        </div>
        <AppField label="آدرس">
          <textarea v-model="supplierForm.address" class="pr-input" rows="2" />
        </AppField>
      </div>
      <template #footer>
        <button type="button" class="app-btn app-btn--ghost" @click="supplierOpen = false">انصراف</button>
        <button type="button" class="app-btn app-btn--primary" :disabled="saving || !supplierForm.name.trim()" @click="saveSupplier">
          <Icon v-if="saving" name="lucide:loader-2" size="16" class="app-spin" /> ذخیره
        </button>
      </template>
    </AppSheet>

    <!-- ══════════ ORDER SHEET ══════════ -->
    <AppSheet v-model="orderOpen" title="سفارش خرید جدید">
      <div class="pr-form">
        <AppField label="تأمین‌کننده" required>
          <select v-model="orderForm.supplierId" class="pr-input">
            <option value="">— انتخاب —</option>
            <option v-for="s in suppliers" :key="s.id" :value="s.id">{{ s.name }}</option>
          </select>
        </AppField>
        <div class="pr-grid">
          <AppField label="تاریخ سفارش">
            <input v-model="orderForm.orderDate" class="pr-input" type="date" dir="ltr">
          </AppField>
          <AppField label="تاریخ تحویل مورد انتظار">
            <input v-model="orderForm.expectedDate" class="pr-input" type="date" dir="ltr">
          </AppField>
        </div>

        <AppField label="اقلام سفارش" required>
          <div class="pr-lines">
            <div v-for="(line, index) in orderForm.items" :key="index" class="pr-line">
              <select v-model="line.productId" class="pr-input pr-line__product" @change="onLineProduct(index)">
                <option value="">— کالا —</option>
                <option v-for="p in products" :key="p.id" :value="p.id">{{ p.name }}</option>
              </select>
              <input v-model.number="line.quantity" class="pr-input pr-line__num" type="number" min="0.001" step="1" placeholder="تعداد" dir="ltr">
              <input v-model.number="line.unitCost" class="pr-input pr-line__num" type="number" min="0" step="1000" placeholder="قیمت" dir="ltr">
              <button type="button" class="app-iconbtn" aria-label="حذف" @click="orderForm.items.splice(index, 1)">
                <Icon name="lucide:x" size="14" />
              </button>
            </div>
            <button type="button" class="app-btn app-btn--ghost pr-line-add" @click="addOrderLine">
              <Icon name="lucide:plus" size="14" /> افزودن قلم
            </button>
          </div>
        </AppField>

        <div class="pr-total">
          <span>مبلغ سفارش</span>
          <strong>{{ formatPrice(orderTotal) }}</strong>
        </div>

        <AppField label="یادداشت">
          <textarea v-model="orderForm.notes" class="pr-input" rows="2" />
        </AppField>
      </div>
      <template #footer>
        <button type="button" class="app-btn app-btn--ghost" @click="orderOpen = false">انصراف</button>
        <button
          type="button"
          class="app-btn app-btn--primary"
          :disabled="saving || !orderForm.supplierId || !validOrderLines"
          @click="saveOrder"
        >
          <Icon v-if="saving" name="lucide:loader-2" size="16" class="app-spin" /> ثبت سفارش
        </button>
      </template>
    </AppSheet>

    <!-- ══════════ RECEIPT SHEET ══════════ -->
    <AppSheet v-model="receiptOpen" title="ثبت رسید کالا" subtitle="ورود موجودی با شماره دسته و تاریخ انقضا">
      <div class="pr-form">
        <AppField label="تأمین‌کننده" required>
          <select v-model="receiptForm.supplierId" class="pr-input" :disabled="Boolean(receiptForm.purchaseOrderId)">
            <option value="">— انتخاب —</option>
            <option v-for="s in suppliers" :key="s.id" :value="s.id">{{ s.name }}</option>
          </select>
        </AppField>

        <AppField v-if="!receiptForm.purchaseOrderId" label="سفارش خرید مرتبط">
          <select v-model="receiptForm.purchaseOrderId" class="pr-input" @change="onReceiptOrderChange">
            <option value="">— بدون سفارش —</option>
            <option v-for="o in openOrders" :key="o.id" :value="o.id">
              {{ o.orderNumber }} — {{ o.supplierName }}
            </option>
          </select>
        </AppField>

        <div class="pr-grid">
          <AppField label="تاریخ رسید">
            <input v-model="receiptForm.receivedDate" class="pr-input" type="date" dir="ltr">
          </AppField>
          <AppField label="شماره فاکتور تأمین‌کننده">
            <input v-model="receiptForm.supplierInvoiceNumber" class="pr-input" type="text" dir="ltr">
          </AppField>
        </div>

        <AppField label="اقلام دریافتی" required>
          <div class="pr-lines">
            <div v-for="(line, index) in receiptForm.items" :key="index" class="pr-line pr-line--stack">
              <select v-model="line.productId" class="pr-input pr-line__product">
                <option value="">— کالا —</option>
                <option v-for="p in products" :key="p.id" :value="p.id">{{ p.name }}</option>
              </select>
              <div class="pr-line__row">
                <input v-model.number="line.quantity" class="pr-input pr-line__num" type="number" min="0.001" placeholder="تعداد" dir="ltr">
                <input v-model.number="line.unitCost" class="pr-input pr-line__num" type="number" min="0" placeholder="قیمت" dir="ltr">
                <input v-model="line.batchNumber" class="pr-input pr-line__num" type="text" placeholder="دسته" dir="ltr">
                <input v-model="line.expiryDate" class="pr-input pr-line__num" type="date" dir="ltr">
                <button type="button" class="app-iconbtn" aria-label="حذف" @click="receiptForm.items.splice(index, 1)">
                  <Icon name="lucide:x" size="14" />
                </button>
              </div>
            </div>
            <button type="button" class="app-btn app-btn--ghost pr-line-add" @click="addReceiptLine">
              <Icon name="lucide:plus" size="14" /> افزودن قلم
            </button>
          </div>
        </AppField>
      </div>
      <template #footer>
        <button type="button" class="app-btn app-btn--ghost" @click="receiptOpen = false">انصراف</button>
        <button
          type="button"
          class="app-btn app-btn--primary"
          :disabled="saving || !receiptForm.supplierId || !validReceiptLines"
          @click="saveReceipt"
        >
          <Icon v-if="saving" name="lucide:loader-2" size="16" class="app-spin" /> ثبت رسید
        </button>
      </template>
    </AppSheet>

    <!-- ══════════ WRITE-OFF SHEET ══════════ -->
    <AppSheet v-model="writeOffOpen" title="کسر موجودی" :subtitle="writeOffTarget?.productName || ''">
      <div class="pr-form">
        <div class="pr-grid">
          <AppField label="مقدار" required>
            <input v-model.number="writeOffForm.quantity" class="pr-input" type="number" min="0.001" step="1" dir="ltr">
          </AppField>
          <AppField label="علت" required>
            <select v-model="writeOffForm.reason" class="pr-input">
              <option value="expired">منقضی</option>
              <option value="damaged">آسیب‌دیده</option>
              <option value="lost">مفقود</option>
              <option value="other">سایر</option>
            </select>
          </AppField>
        </div>
        <AppField label="یادداشت">
          <textarea v-model="writeOffForm.notes" class="pr-input" rows="2" />
        </AppField>
      </div>
      <template #footer>
        <button type="button" class="app-btn app-btn--ghost" @click="writeOffOpen = false">انصراف</button>
        <button type="button" class="app-btn app-btn--primary" :disabled="saving || !writeOffForm.quantity" @click="saveWriteOff">
          <Icon v-if="saving" name="lucide:loader-2" size="16" class="app-spin" /> ثبت
        </button>
      </template>
    </AppSheet>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'

definePageMeta({ layout: 'app', appTitle: 'خرید و تأمین', appSubtitle: 'تأمین‌کنندگان، سفارش خرید و دسته‌های انقضا' })

interface Supplier {
  id: string
  name: string
  contactName?: string | null
  phone?: string | null
  taxId?: string | null
  paymentTerms?: string | null
  address?: string | null
  isActive?: boolean
  orderCount?: number
  outstandingOrders?: number
}

interface Product {
  id: string
  name: string
  purchasePrice?: string | number | null
}

interface Order {
  id: string
  orderNumber: string
  supplierId: string
  supplierName?: string | null
  status: string
  orderDate: string
  totalAmount: string | number
  itemCount?: number
}

interface Receipt {
  id: string
  receiptNumber: string
  supplierName?: string | null
  receivedDate: string
  totalAmount: string | number
  supplierInvoiceNumber?: string | null
  itemCount?: number
}

interface Batch {
  id: string
  productId: string
  productName?: string | null
  batchNumber?: string | null
  lotNumber?: string | null
  expiryDate?: string | null
  quantityRemaining: string | number
  status: string
  daysToExpiry?: number | null
}

const { apiFetch } = useApi()
const { $toast } = useNuxtApp()
const { pn } = useLang()
const { formatPrice, formatJalaliDateShort, toDateStr } = useFormatting()

const tabs = [
  { key: 'suppliers' as const, label: 'تأمین‌کنندگان' },
  { key: 'orders' as const, label: 'سفارش خرید' },
  { key: 'receipts' as const, label: 'رسید کالا' },
  { key: 'batches' as const, label: 'دسته و انقضا' },
]
const activeTab = ref<'suppliers' | 'orders' | 'receipts' | 'batches'>('suppliers')

const suppliers = ref<Supplier[]>([])
const products = ref<Product[]>([])
const orders = ref<Order[]>([])
const receipts = ref<Receipt[]>([])
const batches = ref<Batch[]>([])
const summary = ref({
  orders: { openValue: 0 },
  batches: { activeBatches: 0, expiringSoon: 0, expired: 0 },
})

const supplierSearch = ref('')
const orderStatusFilter = ref('')
const batchFilter = ref('')
const ordersLoading = ref(false)
const batchesLoading = ref(false)
const saving = ref(false)

const supplierOpen = ref(false)
const orderOpen = ref(false)
const receiptOpen = ref(false)
const writeOffOpen = ref(false)

const supplierForm = ref<any>({ name: '', contactName: '', phone: '', taxId: '', paymentTerms: '', address: '' })
const orderForm = ref<any>({ supplierId: '', orderDate: toDateStr(new Date()), expectedDate: '', notes: '', items: [] as any[] })
const receiptForm = ref<any>({
  purchaseOrderId: '',
  supplierId: '',
  receivedDate: toDateStr(new Date()),
  supplierInvoiceNumber: '',
  items: [] as any[],
})
const writeOffTarget = ref<Batch | null>(null)
const writeOffForm = ref({ quantity: 0, reason: 'expired', notes: '' })

const filteredSuppliers = computed(() => {
  const q = supplierSearch.value.trim().toLowerCase()
  return suppliers.value.filter((s) => !q || `${s.name} ${s.contactName ?? ''} ${s.phone ?? ''}`.toLowerCase().includes(q))
})

const openOrders = computed(() =>
  orders.value.filter((o) => o.status === 'ordered' || o.status === 'partially_received' || o.status === 'draft'),
)

const orderTotal = computed(() =>
  orderForm.value.items.reduce(
    (sum: number, line: any) => sum + (Number(line.quantity) || 0) * (Number(line.unitCost) || 0),
    0,
  ),
)

const validOrderLines = computed(() =>
  orderForm.value.items.some((line: any) => line.productId && Number(line.quantity) > 0),
)

const validReceiptLines = computed(() =>
  receiptForm.value.items.some((line: any) => line.productId && Number(line.quantity) > 0),
)

function orderStatusLabel(status: string) {
  const map: Record<string, string> = {
    draft: 'پیش‌نویس',
    ordered: 'سفارش‌شده',
    partially_received: 'تحویل جزئی',
    received: 'تحویل کامل',
    cancelled: 'لغوشده',
  }
  return map[status] || status
}

function orderPill(status: string) {
  if (status === 'received') return 'app-pill--green'
  if (status === 'cancelled') return 'app-pill--rose'
  if (status === 'partially_received') return 'app-pill--amber'
  if (status === 'ordered') return 'app-pill--teal'
  return 'app-pill--neutral'
}

function batchLabel(batch: Batch) {
  if (batch.status === 'expired') return 'منقضی'
  if (batch.status === 'damaged') return 'آسیب‌دیده'
  if (batch.status === 'written_off') return 'کسرشده'
  const days = batch.daysToExpiry
  if (typeof days === 'number' && days <= 30) return `${pn(days)} روز تا انقضا`
  return 'فعال'
}

function batchPill(batch: Batch) {
  if (batch.status === 'expired' || (typeof batch.daysToExpiry === 'number' && batch.daysToExpiry < 0)) {
    return 'app-pill--rose'
  }
  if (typeof batch.daysToExpiry === 'number' && batch.daysToExpiry <= 30) return 'app-pill--amber'
  return 'app-pill--green'
}

async function loadSuppliers() {
  try {
    const res = await apiFetch<{ success: boolean; data: Supplier[] }>('/api/procurement/suppliers')
    suppliers.value = res?.success ? res.data || [] : []
  } catch {
    suppliers.value = []
  }
}

async function loadProducts() {
  try {
    const res = await apiFetch<{ success: boolean; data: Product[] }>('/api/inventory/products')
    products.value = res?.success ? res.data || [] : []
  } catch {
    products.value = []
  }
}

async function loadOrders() {
  ordersLoading.value = true
  try {
    const qs = orderStatusFilter.value ? `?status=${orderStatusFilter.value}` : ''
    const res = await apiFetch<{ success: boolean; data: Order[] }>(`/api/procurement/purchase-orders${qs}`)
    orders.value = res?.success ? res.data || [] : []
  } catch {
    orders.value = []
  } finally {
    ordersLoading.value = false
  }
}

async function loadReceipts() {
  try {
    const res = await apiFetch<{ success: boolean; data: Receipt[] }>('/api/procurement/goods-receipts')
    receipts.value = res?.success ? res.data || [] : []
  } catch {
    receipts.value = []
  }
}

async function loadBatches() {
  batchesLoading.value = true
  try {
    const qs =
      batchFilter.value === 'expiring'
        ? '?expiringInDays=30'
        : batchFilter.value === 'expired'
          ? '?status=expired'
          : ''
    const res = await apiFetch<{ success: boolean; data: Batch[] }>(`/api/procurement/batches${qs}`)
    batches.value = res?.success ? res.data || [] : []
  } catch {
    batches.value = []
  } finally {
    batchesLoading.value = false
  }
}

async function loadSummary() {
  try {
    const res = await apiFetch<{ success: boolean; data: any }>('/api/procurement/summary')
    if (res?.success) summary.value = res.data
  } catch {
    /* keep defaults */
  }
}

function openSupplier(row?: Supplier) {
  supplierForm.value = row
    ? {
        id: row.id,
        name: row.name,
        contactName: row.contactName ?? '',
        phone: row.phone ?? '',
        taxId: row.taxId ?? '',
        paymentTerms: row.paymentTerms ?? '',
        address: row.address ?? '',
      }
    : { name: '', contactName: '', phone: '', taxId: '', paymentTerms: '', address: '' }
  supplierOpen.value = true
}

async function saveSupplier() {
  saving.value = true
  try {
    const body = {
      name: supplierForm.value.name.trim(),
      contactName: supplierForm.value.contactName.trim() || undefined,
      phone: supplierForm.value.phone.trim() || undefined,
      taxId: supplierForm.value.taxId.trim() || undefined,
      paymentTerms: supplierForm.value.paymentTerms.trim() || undefined,
      address: supplierForm.value.address.trim() || undefined,
    }
    const res = supplierForm.value.id
      ? await apiFetch<{ success: boolean }>(`/api/procurement/suppliers/${supplierForm.value.id}`, { method: 'PUT', body })
      : await apiFetch<{ success: boolean }>('/api/procurement/suppliers', { method: 'POST', body })
    if (res?.success) {
      $toast.success('ذخیره شد')
      supplierOpen.value = false
      await loadSuppliers()
    }
  } catch (err) {
    const e = err as { data?: { error?: string } }
    $toast.error(e.data?.error || 'ذخیره ناموفق بود')
  } finally {
    saving.value = false
  }
}

function addOrderLine() {
  orderForm.value.items.push({ productId: '', quantity: 1, unitCost: 0 })
}

function onLineProduct(index: number) {
  const line = orderForm.value.items[index]
  const product = products.value.find((p) => p.id === line.productId)
  if (product?.purchasePrice && !Number(line.unitCost)) {
    line.unitCost = Number(product.purchasePrice)
  }
}

function openOrder() {
  orderForm.value = {
    supplierId: '',
    orderDate: toDateStr(new Date()),
    expectedDate: '',
    notes: '',
    items: [{ productId: '', quantity: 1, unitCost: 0 }],
  }
  orderOpen.value = true
}

async function saveOrder() {
  saving.value = true
  try {
    const items = orderForm.value.items
      .filter((line: any) => line.productId && Number(line.quantity) > 0)
      .map((line: any) => {
        const product = products.value.find((p) => p.id === line.productId)
        return {
          productId: line.productId,
          description: product?.name || 'کالا',
          quantity: Number(line.quantity),
          unitCost: Number(line.unitCost) || 0,
        }
      })

    const res = await apiFetch<{ success: boolean }>('/api/procurement/purchase-orders', {
      method: 'POST',
      body: {
        supplierId: orderForm.value.supplierId,
        orderDate: orderForm.value.orderDate || undefined,
        expectedDate: orderForm.value.expectedDate || undefined,
        notes: orderForm.value.notes.trim() || undefined,
        items,
      },
    })
    if (res?.success) {
      $toast.success('سفارش ثبت شد')
      orderOpen.value = false
      await Promise.all([loadOrders(), loadSummary()])
    }
  } catch (err) {
    const e = err as { data?: { error?: string } }
    $toast.error(e.data?.error || 'ثبت سفارش ناموفق بود')
  } finally {
    saving.value = false
  }
}

async function approveOrder(order: Order) {
  try {
    const res = await apiFetch<{ success: boolean }>(`/api/procurement/purchase-orders/${order.id}/approve`, { method: 'POST' })
    if (res?.success) {
      $toast.success('سفارش تأیید شد')
      await Promise.all([loadOrders(), loadSummary()])
    }
  } catch (err) {
    const e = err as { data?: { error?: string } }
    $toast.error(e.data?.error || 'تأیید ناموفق بود')
  }
}

async function cancelOrder(order: Order) {
  if (!window.confirm(`سفارش ${order.orderNumber} لغو شود؟`)) return
  try {
    const res = await apiFetch<{ success: boolean }>(`/api/procurement/purchase-orders/${order.id}/cancel`, { method: 'POST' })
    if (res?.success) {
      $toast.success('سفارش لغو شد')
      await Promise.all([loadOrders(), loadSummary()])
    }
  } catch (err) {
    const e = err as { data?: { error?: string } }
    $toast.error(e.data?.error || 'لغو ناموفق بود')
  }
}

function addReceiptLine() {
  receiptForm.value.items.push({ productId: '', quantity: 1, unitCost: 0, batchNumber: '', expiryDate: '' })
}

function openReceipt(order?: Order) {
  if (order) {
    receiptForm.value = {
      purchaseOrderId: order.id,
      supplierId: order.supplierId,
      receivedDate: toDateStr(new Date()),
      supplierInvoiceNumber: '',
      items: [{ productId: '', quantity: 1, unitCost: 0, batchNumber: '', expiryDate: '' }],
    }
  } else {
    receiptForm.value = {
      purchaseOrderId: '',
      supplierId: '',
      receivedDate: toDateStr(new Date()),
      supplierInvoiceNumber: '',
      items: [{ productId: '', quantity: 1, unitCost: 0, batchNumber: '', expiryDate: '' }],
    }
  }
  receiptOpen.value = true
}

function onReceiptOrderChange() {
  const order = orders.value.find((o) => o.id === receiptForm.value.purchaseOrderId)
  if (order) receiptForm.value.supplierId = order.supplierId
}

async function saveReceipt() {
  saving.value = true
  try {
    const items = receiptForm.value.items
      .filter((line: any) => line.productId && Number(line.quantity) > 0)
      .map((line: any) => ({
        productId: line.productId,
        quantity: Number(line.quantity),
        unitCost: Number(line.unitCost) || 0,
        batchNumber: line.batchNumber || undefined,
        expiryDate: line.expiryDate || undefined,
      }))

    const res = await apiFetch<{ success: boolean }>('/api/procurement/goods-receipts', {
      method: 'POST',
      body: {
        purchaseOrderId: receiptForm.value.purchaseOrderId || undefined,
        supplierId: receiptForm.value.supplierId,
        receivedDate: receiptForm.value.receivedDate || undefined,
        supplierInvoiceNumber: receiptForm.value.supplierInvoiceNumber.trim() || undefined,
        items,
      },
    })
    if (res?.success) {
      $toast.success('رسید ثبت شد و موجودی افزایش یافت')
      receiptOpen.value = false
      await Promise.all([loadReceipts(), loadOrders(), loadBatches(), loadSummary()])
    }
  } catch (err) {
    const e = err as { data?: { error?: string } }
    $toast.error(e.data?.error || 'ثبت رسید ناموفق بود')
  } finally {
    saving.value = false
  }
}

function openWriteOff(batch: Batch) {
  writeOffTarget.value = batch
  writeOffForm.value = { quantity: Number(batch.quantityRemaining), reason: 'expired', notes: '' }
  writeOffOpen.value = true
}

async function saveWriteOff() {
  const target = writeOffTarget.value
  if (!target) return
  saving.value = true
  try {
    const res = await apiFetch<{ success: boolean }>('/api/procurement/write-offs', {
      method: 'POST',
      body: {
        batchId: target.id,
        productId: target.productId,
        quantity: Number(writeOffForm.value.quantity),
        reason: writeOffForm.value.reason,
        notes: writeOffForm.value.notes.trim() || undefined,
      },
    })
    if (res?.success) {
      $toast.success('کسر موجودی ثبت شد')
      writeOffOpen.value = false
      await Promise.all([loadBatches(), loadSummary()])
    }
  } catch (err) {
    const e = err as { data?: { error?: string } }
    $toast.error(e.data?.error || 'ثبت ناموفق بود')
  } finally {
    saving.value = false
  }
}

async function syncExpiry() {
  try {
    const res = await apiFetch<{ success: boolean; data: { updated: number } }>('/api/procurement/batches/sync-expiry', {
      method: 'POST',
    })
    if (res?.success) {
      $toast.success(`${pn(res.data.updated)} دسته علامت‌گذاری شد`)
      await Promise.all([loadBatches(), loadSummary()])
    }
  } catch {
    $toast.error('همگام‌سازی ناموفق بود')
  }
}

onMounted(async () => {
  await Promise.all([loadSuppliers(), loadProducts(), loadOrders(), loadReceipts(), loadBatches(), loadSummary()])
})
</script>

<style scoped>
.pr-tabs {
  display: flex;
  width: 100%;
  overflow-x: auto;
}

.pr-tabs .app-seg__btn {
  flex: 1 0 auto;
  white-space: nowrap;
  font-size: 12px;
}

.pr-toolbar {
  display: flex;
  align-items: center;
  gap: 8px;
}

.pr-search {
  flex: 1 1 auto;
}

.pr-filter {
  flex: 1 1 auto;
}

.pr-add {
  flex: 1 1 auto;
  width: auto;
}

.pr-row {
  display: flex;
  align-items: center;
  gap: 10px;
}

.pr-order {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.pr-order__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.pr-chips {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.pr-actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
}

.pr-act {
  width: auto;
  padding: 8px 12px;
  font-size: 12.5px;
}

.pr-batch {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.pr-form {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.pr-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
}

.pr-input {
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

.pr-input:focus {
  border-color: var(--app-brand);
  box-shadow: 0 0 0 3px var(--app-brand-soft);
}

.pr-lines {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.pr-line {
  display: flex;
  align-items: center;
  gap: 6px;
}

.pr-line--stack {
  flex-direction: column;
  align-items: stretch;
  padding: 8px;
  border-radius: 12px;
  background: var(--app-surface-2);
}

.pr-line__row {
  display: flex;
  align-items: center;
  gap: 6px;
}

.pr-line__product {
  flex: 1 1 auto;
  min-width: 0;
}

.pr-line__num {
  max-width: 96px;
}

.pr-line-add {
  width: auto;
  align-self: flex-start;
}

.pr-total {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 11px 13px;
  border-radius: 12px;
  background: var(--app-brand-soft);
  font-size: 13px;
  font-weight: 600;
}
</style>
