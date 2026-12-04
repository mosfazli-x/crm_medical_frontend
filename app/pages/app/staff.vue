<template>
  <div class="app-rise">
    <!-- Stats -->
    <section class="app-grid-2">
      <div class="app-stat"><span class="app-stat__label">کل کارکنان</span><span class="app-stat__value">{{ pn(staff.length) }}</span></div>
      <div class="app-stat"><span class="app-stat__label">فعال</span><span class="app-stat__value app-stat__value--income">{{ pn(activeCount) }}</span></div>
      <div class="app-stat"><span class="app-stat__label">غیرفعال</span><span class="app-stat__value">{{ pn(staff.length - activeCount) }}</span></div>
      <div class="app-stat"><span class="app-stat__label">حاضر امروز</span><span class="app-stat__value">{{ pn(presentToday) }}</span></div>
    </section>

    <!-- Filters -->
    <div class="app-search app-mt-16">
      <Icon class="app-search__icon" name="lucide:search" size="18" />
      <input v-model="query" class="app-input" type="search" placeholder="جستجوی نام یا سمت…" aria-label="جستجو">
    </div>
    <div class="app-seg stf-seg app-mt-8">
      <button v-for="s in statusSegments" :key="s.value" type="button" class="app-seg__btn" :class="{ active: statusFilter === s.value }" @click="statusFilter = s.value">
        {{ s.label }}
      </button>
    </div>

    <!-- Loading -->
    <div v-if="loading" class="app-list app-mt-16" aria-busy="true">
      <div v-for="i in 5" :key="i" class="app-skel" style="height: 80px;" />
    </div>

    <div v-else-if="error" class="app-empty app-mt-16">
      <span class="app-empty__icon"><Icon name="lucide:triangle-alert" size="26" /></span>
      <p>دریافت کارکنان ناموفق بود</p>
      <button type="button" class="app-btn app-btn--ghost" style="width: auto;" @click="refreshAll">
        <Icon name="lucide:refresh-cw" size="16" /> تلاش دوباره
      </button>
    </div>

    <AppEmpty v-else-if="!filtered.length" icon="lucide:users-round" text="کارمندی یافت نشد" />

    <div v-else class="app-list app-mt-16">
      <button v-for="m in filtered" :key="m.id" type="button" class="app-card app-pad stf" @click="openDetail(m)">
        <span class="app-avatar stf__avatar" :class="{ 'stf__avatar--off': !isActive(m) }">{{ initials(m) }}</span>
        <span class="app-row__body">
          <span class="app-row__title">{{ m.fullName }}</span>
          <span class="app-row__sub">{{ m.position || roleLabel(m.role) }}</span>
        </span>
        <span class="app-pill" :class="isActive(m) ? 'app-pill--green' : 'app-pill--neutral'">{{ isActive(m) ? 'فعال' : 'غیرفعال' }}</span>
        <Icon class="app-muted" name="lucide:chevron-left" size="17" />
      </button>
    </div>

    <!-- Detail sheet -->
    <AppSheet v-model="detailOpen" :title="detail?.fullName || ''" :subtitle="detail?.position || ''">
      <div v-if="detailLoading" class="app-list"><div class="app-skel" style="height: 80px;" /></div>
      <div v-else-if="detail" class="stf-detail">
        <div class="stf-detail__row"><span>موبایل</span><b dir="ltr">{{ detail.phone || '—' }}</b></div>
        <div class="stf-detail__row"><span>نقش</span><b>{{ roleLabel(detail.role) }}</b></div>
        <div class="stf-detail__row"><span>سمت</span><b>{{ detail.position || '—' }}</b></div>
        <div class="stf-detail__row"><span>تاریخ استخدام</span><b>{{ detail.employmentDate ? formatGregorianDate(detail.employmentDate) : '—' }}</b></div>
        <div v-if="detail.notes" class="stf-detail__notes">{{ detail.notes }}</div>
        <div class="stf-detail__actions">
          <button type="button" class="app-btn app-btn--ghost" @click="toggle(detail)">
            <Icon :name="isActive(detail) ? 'lucide:user-x' : 'lucide:user-check'" size="15" />
            {{ isActive(detail) ? 'غیرفعال‌سازی' : 'فعال‌سازی' }}
          </button>
          <button type="button" class="app-btn app-btn--danger" @click="remove(detail)">
            <Icon name="lucide:trash-2" size="15" /> حذف
          </button>
        </div>
      </div>
    </AppSheet>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'

definePageMeta({ layout: 'app', appTitle: 'کارکنان', appSubtitle: 'مدیریت کادر کلینیک' })

interface StaffMember {
  id: string
  fullName: string
  phone: string
  role: string
  position: string | null
  employmentDate: string | null
  isActive: boolean | null
  notes?: string | null
}

const { apiFetch } = useApi()
const { $toast } = useNuxtApp()
const { pn } = useLang()
const { formatGregorianDate } = useFormatting()

const staff = ref<StaffMember[]>([])
const loading = ref(false)
const error = ref(false)
const presentToday = ref(0)
const query = ref('')
const statusFilter = ref<'all' | 'active' | 'inactive'>('all')

const isActive = (m: StaffMember | null | undefined) => m?.isActive !== false
const activeCount = computed(() => staff.value.filter(isActive).length)

const statusSegments = computed(() => [
  { value: 'all' as const, label: 'همه' },
  { value: 'active' as const, label: 'فعال' },
  { value: 'inactive' as const, label: 'غیرفعال' },
])

const ROLE_LABELS: Record<string, string> = {
  admin_doctor: 'مدیر', doctor: 'پزشک', lab: 'آزمایشگاه', pharmacy: 'داروخانه',
  clinic_staff: 'کارمند', receptionist: 'پذیرش',
}
const roleLabel = (r: string) => ROLE_LABELS[r] || r

const initials = (m: StaffMember) => {
  const parts = (m.fullName || '').trim().split(/\s+/).filter(Boolean)
  if (!parts.length) return '?'
  return (parts[0][0] + (parts[parts.length - 1][0] || '')).toUpperCase()
}

const filtered = computed(() => {
  const q = query.value.trim().toLowerCase()
  return staff.value.filter((m) => {
    if (statusFilter.value === 'active' && !isActive(m)) return false
    if (statusFilter.value === 'inactive' && isActive(m)) return false
    if (!q) return true
    return `${m.fullName} ${m.position || ''} ${roleLabel(m.role)}`.toLowerCase().includes(q)
  })
})

async function refreshAll() {
  loading.value = true
  error.value = false
  try {
    const res = await apiFetch<{ success: boolean; data: StaffMember[] }>('/api/staff')
    staff.value = res?.success ? (res.data || []) : []
  } catch {
    error.value = true
    $toast.error('دریافت کارکنان ناموفق بود')
  } finally {
    loading.value = false
  }
  void loadPresent()
}

async function loadPresent() {
  try {
    const d = new Date()
    const today = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
    const res = await apiFetch<{ success: boolean; data: { records?: { status?: string }[] } }>(
      `/api/staff/attendance/report?startDate=${today}&endDate=${today}`,
    )
    const records = res?.data?.records || []
    presentToday.value = records.filter((r) => r.status && r.status !== 'absent').length
  } catch {
    presentToday.value = 0
  }
}

// ── Detail ────────────────────────────────────────────
const detailOpen = ref(false)
const detailLoading = ref(false)
const detail = ref<StaffMember | null>(null)

async function openDetail(m: StaffMember) {
  detail.value = m
  detailOpen.value = true
  detailLoading.value = true
  try {
    const res = await apiFetch<{ success: boolean; data: StaffMember }>(`/api/staff/${m.id}`)
    if (res?.success) detail.value = res.data
  } catch {
    // keep the list row as a fallback
  } finally {
    detailLoading.value = false
  }
}

async function toggle(m: StaffMember) {
  const action = isActive(m) ? 'deactivate' : 'activate'
  if (!window.confirm(`${action === 'deactivate' ? 'غیرفعال‌سازی' : 'فعال‌سازی'} «${m.fullName}»؟`)) return
  try {
    const res = await apiFetch<{ success: boolean }>(`/api/staff/${m.id}/${action}`, { method: 'POST' })
    if (res?.success) {
      $toast.success('انجام شد')
      detailOpen.value = false
      await refreshAll()
    }
  } catch {
    $toast.error('عملیات ناموفق بود')
  }
}

async function remove(m: StaffMember) {
  if (!window.confirm(`حذف «${m.fullName}»؟`)) return
  try {
    const res = await apiFetch<{ success: boolean }>(`/api/staff/${m.id}`, { method: 'DELETE' })
    if (res?.success) {
      $toast.success('حذف شد')
      detailOpen.value = false
      await refreshAll()
    }
  } catch {
    $toast.error('حذف ناموفق بود')
  }
}

onMounted(() => refreshAll())
</script>

<style scoped>
.stf-seg {
  display: flex;
  width: 100%;
}

.stf-seg .app-seg__btn {
  flex: 1 1 0;
}

.stf {
  display: flex;
  align-items: center;
  gap: 12px;
  width: 100%;
  text-align: start;
  cursor: pointer;
}

.stf__avatar {
  width: 40px;
  height: 40px;
  font-size: 13px;
}

.stf__avatar--off {
  background: var(--app-surface-2);
  color: var(--app-muted);
}

.stf-detail {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.stf-detail__row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  font-size: 13.5px;
  color: var(--app-muted);
}

.stf-detail__row b {
  color: var(--app-text);
  font-weight: 700;
}

.stf-detail__notes {
  padding: 12px;
  border-radius: 12px;
  background: var(--app-surface-2);
  font-size: 12.5px;
  line-height: 1.7;
  color: var(--app-text-2);
}

.stf-detail__actions {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 10px;
  margin-top: 6px;
}
</style>
