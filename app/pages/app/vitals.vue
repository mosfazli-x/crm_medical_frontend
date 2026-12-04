<template>
  <div class="app-rise">
    <template v-if="!selectedPatient">
      <div class="app-empty" style="min-height: 55vh;">
        <span class="app-empty__icon"><Icon name="lucide:activity" size="28" /></span>
        <p>برای ثبت علائم حیاتی، ابتدا بیمار را انتخاب کنید.</p>
        <button type="button" class="app-btn app-btn--primary" style="width: auto;" @click="patientSearchOpen = true">
          <Icon name="lucide:search" size="16" /> انتخاب بیمار
        </button>
      </div>
    </template>

    <template v-else>
      <div class="app-card app-pad vt-patient">
        <span class="app-avatar vt-patient__avatar">{{ initials(selectedPatient) }}</span>
        <span class="app-row__body">
          <span class="app-row__title">{{ fullName(selectedPatient) }}</span>
          <span class="app-row__sub" dir="ltr">{{ selectedPatient.nationalId || selectedPatient.phone || '—' }}</span>
        </span>
        <button type="button" class="app-iconbtn" aria-label="تغییر بیمار" @click="patientSearchOpen = true">
          <Icon name="lucide:repeat" size="17" />
        </button>
      </div>

      <!-- Latest snapshot -->
      <section v-if="latest" class="app-card app-pad vt-latest app-mt-16">
        <div class="vt-latest__head">
          <span class="app-row__title">آخرین ثبت</span>
          <span class="app-row__sub">{{ formatJalaliDateShort(latest.recordedAt) }}</span>
          <span v-if="latest.isAbnormal" class="app-pill app-pill--rose">خارج از محدوده</span>
        </div>
        <div class="vt-metrics">
          <div v-for="m in latestMetrics" :key="m.key" class="vt-metric" :class="{ 'vt-metric--alert': m.alert }">
            <span class="vt-metric__label">{{ m.label }}</span>
            <span class="vt-metric__value" dir="ltr">{{ m.value }}</span>
          </div>
        </div>
      </section>

      <div class="vt-toolbar app-mt-16">
        <button type="button" class="app-btn app-btn--primary vt-add" @click="openForm()">
          <Icon name="lucide:plus" size="17" /> ثبت علائم حیاتی
        </button>
        <button type="button" class="app-iconbtn" aria-label="به‌روزرسانی" :disabled="loading" @click="load">
          <Icon name="lucide:refresh-cw" size="17" :class="{ 'app-spin': loading }" />
        </button>
      </div>

      <div v-if="loading" class="app-list app-mt-16" aria-busy="true">
        <div v-for="i in 3" :key="i" class="app-skel" style="height: 92px;" />
      </div>

      <AppEmpty v-else-if="!records.length" icon="lucide:activity" text="علائم حیاتی ثبت نشده است" />

      <div v-else class="app-list app-mt-16">
        <article v-for="row in records" :key="row.id" class="app-card app-pad vt-row">
          <div class="vt-row__head">
            <span class="app-row__title">{{ formatJalaliDateShort(row.recordedAt) }}</span>
            <span v-if="row.isAbnormal" class="app-pill app-pill--rose">هشدار</span>
            <span v-else class="app-pill app-pill--green">طبیعی</span>
            <button type="button" class="app-iconbtn" aria-label="ویرایش" @click="openForm(row)">
              <Icon name="lucide:pencil" size="14" />
            </button>
            <button type="button" class="app-iconbtn" aria-label="حذف" @click="remove(row)">
              <Icon name="lucide:trash-2" size="14" />
            </button>
          </div>
          <div class="vt-metrics">
            <div v-for="m in metricsFor(row)" :key="m.key" class="vt-metric" :class="{ 'vt-metric--alert': m.alert }">
              <span class="vt-metric__label">{{ m.label }}</span>
              <span class="vt-metric__value" dir="ltr">{{ m.value }}</span>
            </div>
          </div>
          <p v-if="row.notes" class="vt-notes">{{ row.notes }}</p>
        </article>
      </div>
    </template>

    <AppSheet v-model="formOpen" :title="form.id ? 'ویرایش علائم حیاتی' : 'ثبت علائم حیاتی'">
      <div class="vt-form">
        <div class="vt-grid">
          <AppField label="فشار خون سیستولیک">
            <input v-model.number="form.bloodPressureSystolic" class="vt-input" type="number" min="40" max="300" dir="ltr">
          </AppField>
          <AppField label="فشار خون دیاستولیک">
            <input v-model.number="form.bloodPressureDiastolic" class="vt-input" type="number" min="20" max="200" dir="ltr">
          </AppField>
        </div>
        <div class="vt-grid">
          <AppField label="ضربان قلب">
            <input v-model.number="form.heartRate" class="vt-input" type="number" min="20" max="300" dir="ltr">
          </AppField>
          <AppField label="تعداد تنفس">
            <input v-model.number="form.respiratoryRate" class="vt-input" type="number" min="4" max="80" dir="ltr">
          </AppField>
        </div>
        <div class="vt-grid">
          <AppField label="دمای بدن (°C)">
            <input v-model.number="form.temperatureCelsius" class="vt-input" type="number" step="0.1" min="30" max="45" dir="ltr">
          </AppField>
          <AppField label="اشباع اکسیژن (٪)">
            <input v-model.number="form.oxygenSaturation" class="vt-input" type="number" min="50" max="100" dir="ltr">
          </AppField>
        </div>
        <div class="vt-grid">
          <AppField label="وزن (kg)">
            <input v-model.number="form.weightKg" class="vt-input" type="number" step="0.1" min="0.5" max="500" dir="ltr">
          </AppField>
          <AppField label="قد (cm)">
            <input v-model.number="form.heightCm" class="vt-input" type="number" step="0.1" min="20" max="300" dir="ltr">
          </AppField>
        </div>

        <div class="vt-bmi">
          <span>شاخص توده بدنی (محاسبه خودکار)</span>
          <strong dir="ltr">{{ bmiPreview === null ? '—' : bmiPreview }}</strong>
        </div>

        <AppField label="شدت درد (۰ تا ۱۰)">
          <input v-model.number="form.painScore" class="vt-input" type="number" min="0" max="10" dir="ltr">
        </AppField>

        <AppField label="یادداشت">
          <textarea v-model="form.notes" class="vt-input" rows="2" placeholder="اختیاری" />
        </AppField>
      </div>
      <template #footer>
        <button type="button" class="app-btn app-btn--ghost" @click="formOpen = false">انصراف</button>
        <button type="button" class="app-btn app-btn--primary" :disabled="saving || !hasAnyValue" @click="save">
          <Icon v-if="saving" name="lucide:loader-2" size="16" class="app-spin" /> ذخیره
        </button>
      </template>
    </AppSheet>

    <PatientSearchDialog v-model="patientSearchOpen" @select="onPatientSelected" />
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch } from 'vue'

definePageMeta({ layout: 'app', appTitle: 'علائم حیاتی', appSubtitle: 'ثبت و پیگیری علائم حیاتی بیماران' })

interface PatientOption {
  id: string
  firstName?: string | null
  lastName?: string | null
  nationalId?: string | null
  phone?: string | null
}

interface VitalsRecord {
  id: string
  recordedAt: string
  bloodPressureSystolic?: number | null
  bloodPressureDiastolic?: number | null
  heartRate?: number | null
  respiratoryRate?: number | null
  temperatureCelsius?: number | null
  oxygenSaturation?: number | null
  weightKg?: number | null
  heightCm?: number | null
  bmi?: number | null
  painScore?: number | null
  notes?: string | null
  isAbnormal?: boolean
  abnormalFlags?: string[]
}

const { apiFetch } = useApi()
const { $toast } = useNuxtApp()
const { formatJalaliDateShort } = useFormatting()

const patientSearchOpen = ref(false)
const selectedPatient = ref<PatientOption | null>(null)
const records = ref<VitalsRecord[]>([])
const loading = ref(false)

const formOpen = ref(false)
const saving = ref(false)
const form = ref<any>(emptyForm())

function emptyForm() {
  return {
    id: undefined as string | undefined,
    bloodPressureSystolic: null,
    bloodPressureDiastolic: null,
    heartRate: null,
    respiratoryRate: null,
    temperatureCelsius: null,
    oxygenSaturation: null,
    weightKg: null,
    heightCm: null,
    painScore: null,
    notes: '',
  }
}

const fullName = (p: PatientOption) =>
  [p.firstName, p.lastName].filter(Boolean).join(' ').trim() || 'بیمار'
const initials = (p: PatientOption) => {
  const value = `${p.firstName?.charAt(0) || ''}${p.lastName?.charAt(0) || ''}`.toUpperCase()
  return value || '؟'
}

const latest = computed(() => records.value[0] ?? null)

const bmiPreview = computed(() => {
  const weight = Number(form.value.weightKg)
  const height = Number(form.value.heightCm)
  if (!weight || !height) return null
  const meters = height / 100
  const value = weight / (meters * meters)
  return Number.isFinite(value) ? Math.round(value * 100) / 100 : null
})

const hasAnyValue = computed(() =>
  [
    form.value.bloodPressureSystolic,
    form.value.bloodPressureDiastolic,
    form.value.heartRate,
    form.value.respiratoryRate,
    form.value.temperatureCelsius,
    form.value.oxygenSaturation,
    form.value.weightKg,
    form.value.heightCm,
    form.value.painScore,
  ].some((v) => v !== null && v !== undefined && v !== ''),
)

const latestMetrics = computed(() => (latest.value ? metricsFor(latest.value) : []))

function metricsFor(row: VitalsRecord) {
  const flags = new Set(row.abnormalFlags || [])
  const items = [
    {
      key: 'bp',
      label: 'فشار خون',
      value:
        row.bloodPressureSystolic && row.bloodPressureDiastolic
          ? `${row.bloodPressureSystolic}/${row.bloodPressureDiastolic}`
          : '—',
      alert: flags.has('bloodPressureSystolic:high') || flags.has('bloodPressureSystolic:low') || flags.has('bloodPressureDiastolic:high') || flags.has('bloodPressureDiastolic:low'),
    },
    { key: 'hr', label: 'ضربان', value: row.heartRate ?? '—', alert: flags.has('heartRate:high') || flags.has('heartRate:low') },
    { key: 'rr', label: 'تنفس', value: row.respiratoryRate ?? '—', alert: flags.has('respiratoryRate:high') || flags.has('respiratoryRate:low') },
    { key: 'temp', label: 'دما', value: row.temperatureCelsius ?? '—', alert: flags.has('temperatureCelsius:high') || flags.has('temperatureCelsius:low') },
    { key: 'spo2', label: 'SpO₂', value: row.oxygenSaturation ?? '—', alert: flags.has('oxygenSaturation:low') },
    { key: 'weight', label: 'وزن', value: row.weightKg ?? '—', alert: false },
    { key: 'bmi', label: 'BMI', value: row.bmi ?? '—', alert: flags.has('bmi:high') || flags.has('bmi:low') },
    { key: 'pain', label: 'درد', value: row.painScore ?? '—', alert: false },
  ]
  return items.filter((item) => item.value !== '—' && item.value !== null)
}

function onPatientSelected(patient: PatientOption) {
  selectedPatient.value = patient
}

watch(selectedPatient, (p) => {
  records.value = []
  if (p) void load()
})

async function load() {
  const pid = selectedPatient.value?.id
  if (!pid) return
  loading.value = true
  try {
    const res = await apiFetch<{ success: boolean; data: VitalsRecord[] }>(`/api/vitals/patient/${pid}?limit=50`)
    records.value = res?.success ? res.data || [] : []
  } catch {
    records.value = []
    $toast.error('دریافت علائم حیاتی ناموفق بود')
  } finally {
    loading.value = false
  }
}

function openForm(row?: VitalsRecord) {
  if (row) {
    form.value = {
      id: row.id,
      bloodPressureSystolic: row.bloodPressureSystolic ?? null,
      bloodPressureDiastolic: row.bloodPressureDiastolic ?? null,
      heartRate: row.heartRate ?? null,
      respiratoryRate: row.respiratoryRate ?? null,
      temperatureCelsius: row.temperatureCelsius ?? null,
      oxygenSaturation: row.oxygenSaturation ?? null,
      weightKg: row.weightKg ?? null,
      heightCm: row.heightCm ?? null,
      painScore: row.painScore ?? null,
      notes: row.notes ?? '',
    }
  } else {
    form.value = emptyForm()
  }
  formOpen.value = true
}

async function save() {
  const pid = selectedPatient.value?.id
  if (!pid) return
  saving.value = true
  try {
    const payload: Record<string, unknown> = {}
    for (const key of [
      'bloodPressureSystolic',
      'bloodPressureDiastolic',
      'heartRate',
      'respiratoryRate',
      'temperatureCelsius',
      'oxygenSaturation',
      'weightKg',
      'heightCm',
      'painScore',
    ]) {
      const value = form.value[key]
      if (value !== null && value !== undefined && value !== '') payload[key] = Number(value)
    }
    if (form.value.notes.trim()) payload.notes = form.value.notes.trim()

    const res = form.value.id
      ? await apiFetch<{ success: boolean }>(`/api/vitals/${form.value.id}`, { method: 'PUT', body: payload })
      : await apiFetch<{ success: boolean }>('/api/vitals', { method: 'POST', body: { patientId: pid, ...payload } })

    if (res?.success) {
      $toast.success('ذخیره شد')
      formOpen.value = false
      await load()
    }
  } catch (err) {
    const e = err as { data?: { error?: string } }
    $toast.error(e.data?.error || 'ذخیره ناموفق بود')
  } finally {
    saving.value = false
  }
}

async function remove(row: VitalsRecord) {
  if (!window.confirm('این رکورد حذف شود؟')) return
  try {
    const res = await apiFetch<{ success: boolean }>(`/api/vitals/${row.id}`, { method: 'DELETE' })
    if (res?.success) {
      $toast.success('حذف شد')
      await load()
    }
  } catch {
    $toast.error('حذف ناموفق بود')
  }
}
</script>

<style scoped>
.vt-patient {
  display: flex;
  align-items: center;
  gap: 12px;
}

.vt-patient__avatar {
  width: 44px;
  height: 44px;
}

.vt-latest__head {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 10px;
}

.vt-metrics {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(84px, 1fr));
  gap: 8px;
}

.vt-metric {
  display: flex;
  flex-direction: column;
  gap: 2px;
  padding: 8px 10px;
  border-radius: 11px;
  background: var(--app-surface-2);
}

.vt-metric--alert {
  background: #fee2e2;
}

.vt-metric__label {
  font-size: 10.5px;
  color: var(--app-text-2);
}

.vt-metric__value {
  font-size: 13.5px;
  font-weight: 700;
}

.vt-toolbar {
  display: flex;
  align-items: center;
  gap: 8px;
}

.vt-add {
  flex: 1 1 auto;
  width: auto;
}

.vt-row__head {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 10px;
}

.vt-notes {
  margin: 10px 0 0;
  font-size: 12.5px;
  color: var(--app-text-2);
}

.vt-form {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.vt-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
}

.vt-input {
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

.vt-input:focus {
  border-color: var(--app-brand);
  box-shadow: 0 0 0 3px var(--app-brand-soft);
}

.vt-bmi {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 10px 12px;
  border-radius: 12px;
  background: var(--app-brand-soft);
  font-size: 12.5px;
  font-weight: 600;
}
</style>
