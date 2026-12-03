<template>
  <div class="app-rise">
    <div v-if="loading" class="app-list" aria-busy="true">
      <div class="app-skel" style="height: 120px;" />
      <div class="app-skel" style="height: 220px;" />
    </div>

    <div v-else-if="!patient" class="app-empty">
      <span class="app-empty__icon"><Icon name="lucide:user-x" size="26" /></span>
      <p>اطلاعات پروفایل یافت نشد</p>
    </div>

    <template v-else>
      <!-- Hero -->
      <section class="app-card prf-hero">
        <span class="app-avatar prf-hero__avatar">{{ initials }}</span>
        <div class="prf-hero__copy">
          <h1 class="prf-hero__name">{{ fullName }}</h1>
          <p class="prf-hero__sub">{{ insuranceLabel(patient.insurance_type) }}</p>
        </div>
      </section>

      <button type="button" class="app-btn app-btn--primary app-mt-16" @click="openEdit">
        <Icon name="lucide:pencil" size="16" /> ویرایش اطلاعات
      </button>

      <!-- Details -->
      <div class="app-section app-mt-16"><h2>مشخصات</h2></div>
      <section class="app-card app-pad">
        <dl class="prf-dl">
          <div v-for="row in details" :key="row.label" class="prf-dl__row">
            <dt>{{ row.label }}</dt>
            <dd :dir="row.ltr ? 'ltr' : undefined">{{ row.value }}</dd>
          </div>
        </dl>
      </section>
    </template>

    <!-- Edit sheet -->
    <AppSheet v-model="editOpen" title="ویرایش اطلاعات">
      <div class="prf-form">
        <AppField label="موبایل">
          <input v-model="form.phone" class="prf-input" type="tel" inputmode="numeric" dir="ltr" placeholder="09XXXXXXXXX">
        </AppField>
        <AppField label="بیمه">
          <select v-model="form.insurance_type" class="prf-input">
            <option value="">بدون بیمه</option>
            <option v-for="key in INSURANCE_TYPE_KEYS" :key="key" :value="key">{{ INSURANCE_TYPES[key].label }}</option>
          </select>
        </AppField>
        <AppField label="آدرس">
          <textarea v-model="form.address" class="prf-textarea" rows="3" placeholder="آدرس محل سکونت" />
        </AppField>
      </div>
      <template #footer>
        <button type="button" class="app-btn app-btn--ghost" @click="editOpen = false">انصراف</button>
        <button type="button" class="app-btn app-btn--primary" :disabled="saving" @click="save">
          <Icon v-if="saving" name="lucide:loader-2" size="16" class="app-spin" /> ذخیره
        </button>
      </template>
    </AppSheet>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { INSURANCE_TYPES, INSURANCE_TYPE_KEYS } from '~/types/insurance'

definePageMeta({ layout: 'app', appTitle: 'پروفایل', appSubtitle: 'اطلاعات شخصی' })

interface PatientProfile {
  first_name?: string
  last_name?: string
  national_id?: string
  phone?: string
  address?: string
  insurance_type?: string
  birth_date?: string
  marital_status?: string
}

const { apiFetch } = useApi()
const { $toast } = useNuxtApp()
const { formatGregorianDate } = useFormatting()

const patient = ref<PatientProfile | null>(null)
const loading = ref(false)

const editOpen = ref(false)
const saving = ref(false)
const form = ref({ phone: '', address: '', insurance_type: '' })

const fullName = computed(() => `${patient.value?.first_name || ''} ${patient.value?.last_name || ''}`.trim() || 'بیمار')
const initials = computed(() => {
  const f = patient.value?.first_name?.charAt(0) || ''
  const l = patient.value?.last_name?.charAt(0) || ''
  return (f + l).toUpperCase() || '·'
})

const insuranceLabel = (key?: string) =>
  (key && INSURANCE_TYPES[key as keyof typeof INSURANCE_TYPES]?.label) || 'بدون بیمه'

const details = computed(() => {
  const p = patient.value
  return [
    { label: 'نام', value: `${p?.first_name || ''} ${p?.last_name || ''}`.trim() || '—' },
    { label: 'کد ملی', value: p?.national_id || '—', ltr: true },
    { label: 'موبایل', value: p?.phone || '—', ltr: true },
    { label: 'تاریخ تولد', value: p?.birth_date ? formatGregorianDate(p.birth_date) : '—' },
    { label: 'بیمه', value: insuranceLabel(p?.insurance_type) },
    { label: 'وضعیت تاهل', value: p?.marital_status || '—' },
    { label: 'آدرس', value: p?.address || '—' },
  ]
})

async function load() {
  loading.value = true
  try {
    const res = await apiFetch<{ success: boolean; data: { patient: PatientProfile } }>('/api/dashboard')
    patient.value = res?.success ? res.data.patient : null
  } catch {
    $toast.error('دریافت پروفایل ناموفق بود')
  } finally {
    loading.value = false
  }
}

function openEdit() {
  const p = patient.value
  form.value = { phone: p?.phone || '', address: p?.address || '', insurance_type: p?.insurance_type || '' }
  editOpen.value = true
}

async function save() {
  saving.value = true
  try {
    const res = await apiFetch<{ success: boolean; message?: string; patient: PatientProfile }>('/api/patient/me', {
      method: 'PATCH',
      body: {
        phone: form.value.phone,
        address: form.value.address,
        insurance_type: form.value.insurance_type,
      },
    })
    if (res?.success) {
      patient.value = res.patient
      $toast.success(res.message || 'ذخیره شد')
      editOpen.value = false
    }
  } catch (err) {
    const e = err as { data?: { error?: string } }
    $toast.error(e.data?.error || 'ذخیره ناموفق بود')
  } finally {
    saving.value = false
  }
}

onMounted(() => load())
</script>

<style scoped>
.prf-hero {
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 18px;
}

.prf-hero__avatar {
  width: 56px;
  height: 56px;
  font-size: 18px;
}

.prf-hero__name {
  margin: 0;
  font-size: 18px;
  font-weight: 800;
  color: var(--app-text);
}

.prf-hero__sub {
  margin: 4px 0 0;
  font-size: 12.5px;
  color: var(--app-muted);
}

.prf-dl {
  margin: 0;
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.prf-dl__row {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
}

.prf-dl__row dt {
  flex: 0 0 auto;
  font-size: 12.5px;
  color: var(--app-muted);
}

.prf-dl__row dd {
  margin: 0;
  text-align: end;
  font-size: 13.5px;
  font-weight: 600;
  color: var(--app-text);
  word-break: break-word;
}

.prf-form {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.prf-input,
.prf-textarea {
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

.prf-textarea {
  line-height: 1.7;
  resize: vertical;
}

.prf-input:focus,
.prf-textarea:focus {
  border-color: var(--app-brand);
  box-shadow: 0 0 0 3px var(--app-brand-soft);
}
</style>
