<template>
  <div class="app-rise">
    <!-- Patient picker -->
    <template v-if="!selectedPatient">
      <div class="app-empty" style="min-height: 55vh;">
        <span class="app-empty__icon"><Icon name="lucide:pill" size="28" /></span>
        <p>برای مشاهدهٔ نسخه‌ها، ابتدا یک بیمار را انتخاب کنید.</p>
        <button type="button" class="app-btn app-btn--primary" style="width: auto;" @click="patientSearchOpen = true">
          <Icon name="lucide:search" size="16" />
          انتخاب بیمار
        </button>
      </div>
    </template>

    <template v-else>
      <!-- Patient header -->
      <div class="app-card app-pad pr-patient">
        <span class="app-avatar pr-patient__avatar">{{ initials(selectedPatient) }}</span>
        <span class="app-row__body">
          <span class="app-row__title">{{ fullName(selectedPatient) }}</span>
          <span class="app-row__sub" dir="ltr">{{ selectedPatient.nationalId || selectedPatient.phone || '—' }}</span>
        </span>
        <button type="button" class="app-iconbtn" aria-label="تغییر بیمار" @click="patientSearchOpen = true">
          <Icon name="lucide:repeat" size="17" />
        </button>
      </div>

      <!-- Metrics -->
      <section class="app-grid-2 app-mt-16">
        <div v-for="m in metrics" :key="m.key" class="app-stat">
          <span class="app-stat__label"><Icon :name="m.icon" size="15" /> {{ m.label }}</span>
          <span class="app-stat__value" :class="m.class">{{ pn(m.value) }}</span>
        </div>
      </section>

      <!-- Status chips + search -->
      <div class="app-seg pr-status app-mt-16">
        <button
          v-for="chip in statusChips"
          :key="chip.key"
          type="button"
          class="app-seg__btn"
          :class="{ active: activeStatus === chip.key }"
          @click="activeStatus = chip.key"
        >
          {{ chip.label }}
          <span class="pr-count">{{ pn(chip.count) }}</span>
        </button>
      </div>

      <div class="app-search app-mt-16">
        <Icon class="app-search__icon" name="lucide:search" size="18" />
        <input
          v-model="searchQuery"
          class="app-input"
          type="search"
          placeholder="جستجوی دارو، دوز یا تکرار…"
          aria-label="جستجوی نسخه"
        >
      </div>

      <!-- Loading -->
      <div v-if="loading" class="app-list app-mt-16" aria-busy="true">
        <div v-for="i in 4" :key="i" class="app-skel" style="height: 104px;" />
      </div>

      <!-- Empty -->
      <AppEmpty
        v-else-if="!filteredPrescriptions.length"
        icon="lucide:clipboard-list"
        text="نسخه‌ای برای نمایش وجود ندارد"
      />

      <!-- List -->
      <div v-else class="app-list app-mt-16">
        <article v-for="r in filteredPrescriptions" :key="r.id" class="app-card app-pad pr">
          <div class="pr__head">
            <h3 class="pr__med">{{ r.medicationName }}</h3>
            <span class="app-pill" :class="r.isActive ? 'app-pill--green' : 'app-pill--rose'">
              {{ r.isActive ? 'فعال' : 'قطع‌شده' }}
            </span>
          </div>

          <div class="pr__dosage">{{ r.dosage }}</div>

          <div class="pr__meta">
            <span v-if="r.frequency" class="app-pill app-pill--neutral">
              <Icon name="lucide:clock" size="11" />
              {{ r.frequency }}
            </span>
            <span v-if="r.route" class="app-pill app-pill--neutral">{{ r.route }}</span>
            <span v-if="r.duration" class="app-pill app-pill--neutral">{{ r.duration }}</span>
            <span v-if="r.refills" class="app-pill app-pill--indigo">تمدید: {{ pn(r.refills) }}</span>
          </div>

          <p v-if="r.instructions" class="pr__instructions">{{ r.instructions }}</p>

          <div v-if="r.startDate || r.endDate" class="pr__dates">
            <span v-if="r.startDate">شروع: {{ formatJalaliDateShort(r.startDate) }}</span>
            <span v-if="r.endDate">پایان: {{ formatJalaliDateShort(r.endDate) }}</span>
          </div>
        </article>
      </div>
    </template>

    <PatientSearchDialog v-model="patientSearchOpen" @select="onPatientSelected" />
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch } from 'vue'

definePageMeta({ layout: 'app', appTitle: 'نسخه‌ها', appSubtitle: 'نسخه‌های دارویی بیماران' })

interface PatientOption {
  id: string
  firstName?: string | null
  lastName?: string | null
  nationalId?: string | null
  phone?: string | null
}

interface PrescriptionItem {
  id: string
  medicationName: string
  dosage: string
  frequency?: string | null
  route?: string | null
  duration?: string | null
  refills?: number | null
  instructions?: string | null
  startDate?: string | null
  endDate?: string | null
  isActive?: boolean | null
}

const { apiFetch } = useApi()
const { $toast } = useNuxtApp()
const { pn } = useLang()
const { formatJalaliDateShort } = useFormatting()

const patientSearchOpen = ref(false)
const selectedPatient = ref<PatientOption | null>(null)

const prescriptions = ref<PrescriptionItem[]>([])
const loading = ref(false)
const activeStatus = ref<'all' | 'active' | 'inactive'>('all')
const searchQuery = ref('')

const fullName = (p: PatientOption) =>
  [p.firstName, p.lastName].filter(Boolean).join(' ').trim() || 'بیمار'
const initials = (p: PatientOption) => {
  const i = `${p.firstName?.charAt(0) || ''}${p.lastName?.charAt(0) || ''}`.toUpperCase()
  return i || '·'
}

const countTotal = computed(() => prescriptions.value.length)
const countActive = computed(() => prescriptions.value.filter((r) => r.isActive).length)
const countInactive = computed(() => prescriptions.value.filter((r) => !r.isActive).length)
const refillsTotal = computed(() => prescriptions.value.reduce((s, r) => s + (Number(r.refills) || 0), 0))

const metrics = computed(() => [
  { key: 'total', icon: 'lucide:clipboard-list', label: 'کل نسخه‌ها', value: countTotal.value, class: '' },
  { key: 'active', icon: 'lucide:heart-pulse', label: 'فعال', value: countActive.value, class: 'app-stat__value--income' },
  { key: 'inactive', icon: 'lucide:x', label: 'قطع‌شده', value: countInactive.value, class: 'app-stat__value--expense' },
  { key: 'refills', icon: 'lucide:clock', label: 'کل تمدیدها', value: refillsTotal.value, class: '' },
])

const statusChips = computed(() => [
  { key: 'all' as const, label: 'همه', count: countTotal.value },
  { key: 'active' as const, label: 'فعال', count: countActive.value },
  { key: 'inactive' as const, label: 'قطع‌شده', count: countInactive.value },
])

const filteredPrescriptions = computed(() => {
  let list = prescriptions.value
  if (activeStatus.value === 'active') list = list.filter((r) => r.isActive)
  else if (activeStatus.value === 'inactive') list = list.filter((r) => !r.isActive)
  const q = searchQuery.value.trim().toLowerCase()
  if (q) {
    list = list.filter((r) =>
      [r.medicationName, r.dosage, r.frequency].some(
        (v) => typeof v === 'string' && v.toLowerCase().includes(q),
      ),
    )
  }
  return list
})

function onPatientSelected(p: PatientOption) {
  selectedPatient.value = p
}

watch(selectedPatient, (p) => {
  activeStatus.value = 'all'
  searchQuery.value = ''
  prescriptions.value = []
  if (p) void fetchPrescriptions()
})

async function fetchPrescriptions() {
  const pid = selectedPatient.value?.id
  if (!pid) return
  loading.value = true
  try {
    const res = await apiFetch<{ success: boolean; data: PrescriptionItem[] }>(`/api/prescriptions/patient/${pid}`)
    prescriptions.value = res?.success ? (res.data || []) : []
  } catch {
    prescriptions.value = []
    $toast.error('دریافت نسخه‌ها ناموفق بود')
  } finally {
    loading.value = false
  }
}
</script>

<style scoped>
.pr-patient {
  display: flex;
  align-items: center;
  gap: 12px;
}

.pr-patient__avatar {
  width: 44px;
  height: 44px;
}

.pr-status {
  display: flex;
  width: 100%;
}

.pr-status .app-seg__btn {
  flex: 1 1 0;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 5px;
}

.pr-count {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 16px;
  height: 16px;
  padding: 0 4px;
  border-radius: 999px;
  background: var(--app-surface-2);
  color: var(--app-muted);
  font-size: 10px;
  font-weight: 800;
}

.app-seg__btn.active .pr-count {
  background: var(--app-brand-soft);
  color: var(--app-brand-deep);
}

.pr__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.pr__med {
  margin: 0;
  font-size: 15px;
  font-weight: 800;
  color: var(--app-text);
}

.pr__dosage {
  margin-top: 6px;
  font-size: 14px;
  font-weight: 700;
  color: var(--app-text-2);
}

.pr__meta {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-top: 10px;
}

.pr__instructions {
  margin: 10px 0 0;
  font-size: 12.5px;
  line-height: 1.7;
  color: var(--app-text-2);
}

.pr__dates {
  display: flex;
  gap: 12px;
  margin-top: 10px;
  padding-top: 10px;
  border-top: 1px solid var(--app-border);
  font-size: 11.5px;
  color: var(--app-muted);
}
</style>
