<template>
  <div class="app-rise">
    <!-- Counts -->
    <section class="app-grid-2">
      <button
        v-for="m in metricCards"
        :key="m.key"
        type="button"
        class="app-stat us-metric"
        :class="{ 'us-metric--on': statusFilter === m.key }"
        @click="setStatus(m.key)"
      >
        <span class="app-stat__label">{{ m.label }}</span>
        <span class="app-stat__value">{{ pn(m.count) }}</span>
      </button>
    </section>

    <!-- Actions -->
    <button type="button" class="app-btn app-btn--primary app-mt-16" @click="openCreate">
      <Icon name="lucide:user-plus" size="17" /> کاربر جدید
    </button>

    <!-- Filters -->
    <div class="app-search app-mt-16">
      <Icon class="app-search__icon" name="lucide:search" size="18" />
      <input v-model="search" class="app-input" type="search" placeholder="جستجوی نام یا موبایل…" aria-label="جستجو" @input="onSearch">
    </div>
    <div class="app-seg us-roles app-mt-8">
      <button
        v-for="r in roleOptions"
        :key="r.value"
        type="button"
        class="app-seg__btn"
        :class="{ active: roleFilter === r.value }"
        @click="setRole(r.value)"
      >
        {{ r.label }}
      </button>
    </div>

    <!-- Loading -->
    <div v-if="loading" class="app-list app-mt-16" aria-busy="true">
      <div v-for="i in 5" :key="i" class="app-skel" style="height: 92px;" />
    </div>

    <AppEmpty v-else-if="!users.length" icon="lucide:users" text="کاربری یافت نشد" />

    <!-- List -->
    <div v-else class="app-list app-mt-16">
      <article v-for="u in users" :key="u.id" class="app-card app-pad us">
        <div class="us__head">
          <span class="app-avatar us__avatar">{{ initials(u) }}</span>
          <span class="app-row__body">
            <span class="app-row__title">{{ u.fullName || 'بدون نام' }}</span>
            <span class="app-row__sub" dir="ltr">{{ u.phone }}</span>
          </span>
        </div>
        <div class="us__pills">
          <span class="app-pill app-pill--indigo">{{ roleLabel(u.role) }}</span>
          <span class="app-pill" :class="statusPill(u.status)">{{ statusLabel(u.status) }}</span>
          <span v-if="u.organizationName" class="app-pill app-pill--neutral">{{ u.organizationName }}</span>
        </div>
        <div class="us__actions">
          <template v-if="u.status === 'pending'">
            <button type="button" class="app-btn app-btn--ghost us__act us__act--ok" :disabled="busyId === u.id" @click="act('approve', u)">
              <Icon name="lucide:check" size="15" /> تایید
            </button>
            <button type="button" class="app-btn app-btn--ghost us__act us__act--danger" :disabled="busyId === u.id" @click="act('reject', u)">
              <Icon name="lucide:x" size="15" /> رد
            </button>
          </template>
          <button
            v-else-if="u.status === 'approved'"
            type="button"
            class="app-btn app-btn--ghost us__act us__act--danger"
            :disabled="busyId === u.id"
            @click="act('deactivate', u)"
          >
            <Icon name="lucide:user-x" size="15" /> مسدودسازی
          </button>
          <button
            v-else
            type="button"
            class="app-btn app-btn--ghost us__act us__act--ok"
            :disabled="busyId === u.id"
            @click="act('activate', u)"
          >
            <Icon name="lucide:user-check" size="15" /> فعال‌سازی
          </button>
        </div>
      </article>

      <button v-if="hasMore" type="button" class="app-btn app-btn--ghost" :disabled="loadingMore" @click="loadMore">
        <Icon v-if="loadingMore" name="lucide:loader-2" size="15" class="app-spin" />
        نمایش بیشتر
      </button>
    </div>

    <!-- Create sheet -->
    <AppSheet v-model="createOpen" title="کاربر جدید">
      <div class="us-form">
        <AppField label="نام کامل" required>
          <input v-model="form.fullName" class="us-input" type="text" placeholder="نام و نام خانوادگی">
        </AppField>
        <AppField label="موبایل" required>
          <input v-model="form.phone" class="us-input" type="tel" inputmode="numeric" placeholder="09XXXXXXXXX" dir="ltr">
        </AppField>
        <AppField label="رمز عبور" required>
          <input v-model="form.password" class="us-input" type="password" placeholder="حداقل ۸ کاراکتر">
        </AppField>
        <AppField label="نقش" required>
          <select v-model="form.role" class="us-input">
            <option value="doctor">پزشک</option>
            <option value="receptionist">پذیرش</option>
            <option value="lab">آزمایشگاه</option>
            <option value="pharmacy">داروخانه</option>
          </select>
        </AppField>
        <AppField v-if="needsOrg" label="نام مرکز" required>
          <input v-model="form.organizationName" class="us-input" type="text" placeholder="نام مرکز">
        </AppField>
      </div>
      <template #footer>
        <button type="button" class="app-btn app-btn--ghost" @click="createOpen = false">انصراف</button>
        <button type="button" class="app-btn app-btn--primary" :disabled="saving" @click="submitCreate">
          <Icon v-if="saving" name="lucide:loader-2" size="16" class="app-spin" /> ایجاد
        </button>
      </template>
    </AppSheet>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import type { UserListRow } from '~/types/user'

definePageMeta({ layout: 'app', appTitle: 'کاربران', appSubtitle: 'مدیریت کاربران و دسترسی‌ها' })

const { apiFetch } = useApi()
const { listUsers } = useUsers()
const { $toast } = useNuxtApp()
const { pn } = useLang()

type StatusFilter = 'all' | 'pending' | 'approved' | 'rejected'

const users = ref<UserListRow[]>([])
const loading = ref(false)
const loadingMore = ref(false)
const busyId = ref<string | null>(null)
const statusFilter = ref<StatusFilter>('all')
const roleFilter = ref('')
const search = ref('')
const page = ref(1)
const total = ref(0)
const counts = ref({ all: 0, pending: 0, approved: 0, rejected: 0 })

const metricCards = computed(() => [
  { key: 'all' as StatusFilter, label: 'کل کاربران', count: counts.value.all },
  { key: 'pending' as StatusFilter, label: 'در انتظار', count: counts.value.pending },
  { key: 'approved' as StatusFilter, label: 'تاییدشده', count: counts.value.approved },
  { key: 'rejected' as StatusFilter, label: 'ردشده', count: counts.value.rejected },
])

const roleOptions = [
  { value: '', label: 'همه' },
  { value: 'doctor', label: 'پزشک' },
  { value: 'receptionist', label: 'پذیرش' },
  { value: 'lab', label: 'آزمایشگاه' },
  { value: 'pharmacy', label: 'داروخانه' },
  { value: 'patient', label: 'بیمار' },
]

const ROLE_LABELS: Record<string, string> = {
  admin_doctor: 'مدیر', doctor: 'پزشک', lab: 'آزمایشگاه', pharmacy: 'داروخانه',
  patient: 'بیمار', clinic_staff: 'کارمند', receptionist: 'پذیرش',
}
const roleLabel = (r: string) => ROLE_LABELS[r] || r

const STATUS_LABELS: Record<string, string> = { pending: 'در انتظار', approved: 'تاییدشده', rejected: 'ردشده' }
const statusLabel = (s: string) => STATUS_LABELS[s] || s
const statusPill = (s: string) =>
  ({ pending: 'app-pill--amber', approved: 'app-pill--green', rejected: 'app-pill--neutral' })[s] || 'app-pill--neutral'

const initials = (u: UserListRow) => {
  const parts = (u.fullName || '').trim().split(/\s+/).filter(Boolean)
  if (!parts.length) return '?'
  return (parts[0][0] + (parts[parts.length - 1][0] || '')).toUpperCase()
}

const hasMore = computed(() => users.value.length < total.value)

function setStatus(key: StatusFilter) {
  statusFilter.value = statusFilter.value === key ? 'all' : key
  page.value = 1
  void load()
}

function setRole(value: string) {
  roleFilter.value = value
  page.value = 1
  void load()
}

let searchDebounce: ReturnType<typeof setTimeout> | undefined
function onSearch() {
  if (searchDebounce) clearTimeout(searchDebounce)
  searchDebounce = setTimeout(() => {
    page.value = 1
    void load()
  }, 320)
}

async function load() {
  loading.value = true
  try {
    const res = await listUsers({
      page: page.value,
      limit: 20,
      status: statusFilter.value,
      role: roleFilter.value,
      q: search.value.trim(),
    })
    if (res?.success) {
      users.value = res.data || []
      total.value = res.pagination?.total ?? users.value.length
      if (res.counts) counts.value = res.counts
    }
  } catch {
    $toast.error('دریافت کاربران ناموفق بود')
  } finally {
    loading.value = false
  }
}

async function loadMore() {
  if (loadingMore.value) return
  loadingMore.value = true
  try {
    page.value += 1
    const res = await listUsers({
      page: page.value,
      limit: 20,
      status: statusFilter.value,
      role: roleFilter.value,
      q: search.value.trim(),
    })
    if (res?.success) {
      users.value = [...users.value, ...(res.data || [])]
      total.value = res.pagination?.total ?? total.value
    }
  } catch {
    $toast.error('بارگذاری بیشتر ناموفق بود')
  } finally {
    loadingMore.value = false
  }
}

const ACT_LABEL: Record<string, string> = { approve: 'تایید', reject: 'رد', deactivate: 'مسدودسازی', activate: 'فعال‌سازی' }

async function act(action: 'approve' | 'reject' | 'deactivate' | 'activate', u: UserListRow) {
  if (!window.confirm(`${ACT_LABEL[action]} کاربر «${u.fullName || u.phone}»؟`)) return
  busyId.value = u.id
  try {
    const res = await apiFetch<{ success: boolean }>(`/api/users/${action}/${u.id}`, { method: 'POST' })
    if (res?.success) {
      $toast.success('انجام شد')
      await load()
    } else {
      $toast.error('عملیات ناموفق بود')
    }
  } catch (err) {
    const e = err as { data?: { error?: string } }
    $toast.error(e.data?.error || 'عملیات ناموفق بود')
  } finally {
    busyId.value = null
  }
}

// ── Create ────────────────────────────────────────────
const createOpen = ref(false)
const saving = ref(false)
const form = ref({ fullName: '', phone: '', password: '', role: 'receptionist', organizationName: '' })
const needsOrg = computed(() => ['lab', 'pharmacy'].includes(form.value.role))

function openCreate() {
  form.value = { fullName: '', phone: '', password: '', role: 'receptionist', organizationName: '' }
  createOpen.value = true
}

async function submitCreate() {
  if (form.value.fullName.trim().length < 2 || !/^09\d{9}$/.test(form.value.phone.trim()) || form.value.password.length < 8) {
    $toast.error('نام، موبایل معتبر و رمز حداقل ۸ کاراکتر لازم است')
    return
  }
  if (needsOrg.value && !form.value.organizationName.trim()) {
    $toast.error('نام مرکز الزامی است')
    return
  }
  saving.value = true
  try {
    const payload: Record<string, string> = {
      fullName: form.value.fullName.trim(),
      phone: form.value.phone.trim(),
      password: form.value.password,
      role: form.value.role,
    }
    if (needsOrg.value) payload.organizationName = form.value.organizationName.trim()
    const res = await apiFetch<{ success: boolean }>('/api/users', { method: 'POST', body: payload })
    if (res?.success) {
      $toast.success('کاربر ایجاد شد')
      createOpen.value = false
      await load()
    } else {
      $toast.error('ایجاد کاربر ناموفق بود')
    }
  } catch (err) {
    const status = (err as { status?: number }).status
    $toast.error(status === 409 ? 'این شماره قبلاً ثبت شده است' : 'ایجاد کاربر ناموفق بود')
  } finally {
    saving.value = false
  }
}

onMounted(() => load())
</script>

<style scoped>
.us-metric {
  text-align: start;
  cursor: pointer;
}

.us-metric--on {
  border-color: var(--app-brand);
}

.us-roles {
  display: flex;
  width: 100%;
}

.us-roles .app-seg__btn {
  flex: 0 0 auto;
}

.us__head {
  display: flex;
  align-items: center;
  gap: 12px;
}

.us__avatar {
  width: 40px;
  height: 40px;
  font-size: 13px;
}

.us__pills {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-top: 10px;
}

.us__actions {
  display: flex;
  gap: 8px;
  margin-top: 12px;
  padding-top: 12px;
  border-top: 1px solid var(--app-border);
}

.us__act {
  flex: 1 1 0;
  padding: 9px;
}

.us__act--ok {
  color: var(--app-income);
}

.us__act--danger {
  color: var(--app-expense);
}

.us-form {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.us-input {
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

.us-input:focus {
  border-color: var(--app-brand);
  box-shadow: 0 0 0 3px var(--app-brand-soft);
}
</style>
