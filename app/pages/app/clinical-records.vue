<template>
  <div class="app-rise">
    <template v-if="!selectedPatient">
      <div class="app-empty" style="min-height: 55vh;">
        <span class="app-empty__icon"><Icon name="lucide:clipboard-plus" size="28" /></span>
        <p>برای ثبت تشخیص و طرح درمان، ابتدا بیمار را انتخاب کنید.</p>
        <button type="button" class="app-btn app-btn--primary" style="width: auto;" @click="patientSearchOpen = true">
          <Icon name="lucide:search" size="16" /> انتخاب بیمار
        </button>
      </div>
    </template>

    <template v-else>
      <div class="app-card app-pad cr-patient">
        <span class="app-avatar cr-patient__avatar">{{ initials(selectedPatient) }}</span>
        <span class="app-row__body">
          <span class="app-row__title">{{ fullName(selectedPatient) }}</span>
          <span class="app-row__sub" dir="ltr">{{ selectedPatient.nationalId || selectedPatient.phone || '—' }}</span>
        </span>
        <button type="button" class="app-iconbtn" aria-label="تغییر بیمار" @click="patientSearchOpen = true">
          <Icon name="lucide:repeat" size="17" />
        </button>
      </div>

      <div class="app-seg cr-tabs app-mt-16">
        <button type="button" class="app-seg__btn" :class="{ active: activeTab === 'diagnoses' }" @click="activeTab = 'diagnoses'">
          تشخیص‌ها
          <span class="cr-count">{{ pn(diagnoses.length) }}</span>
        </button>
        <button type="button" class="app-seg__btn" :class="{ active: activeTab === 'plans' }" @click="activeTab = 'plans'">
          طرح‌های درمان
          <span class="cr-count">{{ pn(plans.length) }}</span>
        </button>
      </div>

      <div class="cr-toolbar app-mt-16">
        <button
          v-if="activeTab === 'diagnoses'"
          type="button"
          class="app-btn app-btn--primary cr-add"
          @click="openDiagnosis()"
        >
          <Icon name="lucide:plus" size="17" /> ثبت تشخیص
        </button>
        <button v-else type="button" class="app-btn app-btn--primary cr-add" @click="openPlan()">
          <Icon name="lucide:plus" size="17" /> طرح درمان جدید
        </button>
        <button type="button" class="app-iconbtn" aria-label="به‌روزرسانی" :disabled="loading" @click="loadAll">
          <Icon name="lucide:refresh-cw" size="17" :class="{ 'app-spin': loading }" />
        </button>
      </div>

      <div v-if="loading" class="app-list app-mt-16" aria-busy="true">
        <div v-for="i in 3" :key="i" class="app-skel" style="height: 88px;" />
      </div>

      <template v-else-if="activeTab === 'diagnoses'">
        <AppEmpty v-if="!diagnoses.length" icon="lucide:stethoscope" text="تشخیصی ثبت نشده است" />
        <div v-else class="app-list app-mt-16">
          <article v-for="d in diagnoses" :key="d.id" class="app-card app-pad cr-card">
            <div class="cr-card__head">
              <span class="app-row__title">{{ d.description || d.icdTitleFa || 'تشخیص' }}</span>
              <span class="app-pill" :class="typePill(d.diagnosisType)">{{ typeLabel(d.diagnosisType) }}</span>
            </div>
            <div class="cr-chips">
              <span v-if="d.icdCode" class="app-pill app-pill--indigo" dir="ltr">{{ d.icdCode }}</span>
              <span class="app-pill" :class="d.certainty === 'confirmed' ? 'app-pill--green' : 'app-pill--neutral'">
                {{ certaintyLabel(d.certainty) }}
              </span>
              <span class="app-pill app-pill--neutral">{{ formatJalaliDateShort(d.diagnosedAt) }}</span>
            </div>
            <p v-if="d.notes" class="cr-notes">{{ d.notes }}</p>
            <div class="cr-actions">
              <button type="button" class="app-iconbtn" aria-label="ویرایش" @click="openDiagnosis(d)">
                <Icon name="lucide:pencil" size="14" />
              </button>
              <button type="button" class="app-iconbtn" aria-label="حذف" @click="removeDiagnosis(d)">
                <Icon name="lucide:trash-2" size="14" />
              </button>
            </div>
          </article>
        </div>
      </template>

      <template v-else>
        <AppEmpty v-if="!plans.length" icon="lucide:list-checks" text="طرح درمانی ثبت نشده است" />
        <div v-else class="app-list app-mt-16">
          <article v-for="p in plans" :key="p.id" class="app-card app-pad cr-card">
            <div class="cr-card__head">
              <span class="app-row__title">{{ p.title }}</span>
              <span class="app-pill" :class="planPill(p.status)">{{ planStatusLabel(p.status) }}</span>
            </div>
            <p v-if="p.diagnosisDescription" class="app-row__sub">
              تشخیص: {{ p.diagnosisDescription }}
              <template v-if="p.icdCode"> ({{ p.icdCode }})</template>
            </p>
            <p v-if="p.goals" class="cr-notes"><strong>اهداف:</strong> {{ p.goals }}</p>
            <p v-if="p.interventions" class="cr-notes"><strong>مداخلات:</strong> {{ p.interventions }}</p>
            <div v-if="p.medications?.length" class="cr-chips">
              <span v-for="(med, i) in p.medications" :key="i" class="app-pill app-pill--teal">
                {{ med.name }}<template v-if="med.dosage"> · {{ med.dosage }}</template>
              </span>
            </div>
            <div class="cr-chips">
              <span v-if="p.followUpDate" class="app-pill app-pill--amber">
                پیگیری {{ formatJalaliDateShort(p.followUpDate) }}
              </span>
            </div>
            <div class="cr-actions">
              <button type="button" class="app-iconbtn" aria-label="ویرایش" @click="openPlan(p)">
                <Icon name="lucide:pencil" size="14" />
              </button>
              <button type="button" class="app-iconbtn" aria-label="حذف" @click="removePlan(p)">
                <Icon name="lucide:trash-2" size="14" />
              </button>
            </div>
          </article>
        </div>
      </template>
    </template>

    <!-- ══════════ DIAGNOSIS SHEET ══════════ -->
    <AppSheet v-model="diagnosisOpen" :title="diagnosisForm.id ? 'ویرایش تشخیص' : 'ثبت تشخیص'">
      <div class="cr-form">
        <AppField label="جستجوی ICD-10">
          <input
            v-model="icdQuery"
            class="cr-input"
            type="search"
            placeholder="نام بیماری یا کد (مثلاً N80 یا اندومتریوز)"
          >
        </AppField>

        <div v-if="icdResults.length" class="cr-icd">
          <button
            v-for="code in icdResults"
            :key="code.code"
            type="button"
            class="cr-icd__row"
            :class="{ 'cr-icd__row--on': diagnosisForm.icdCode === code.code }"
            @click="pickIcd(code)"
          >
            <span class="cr-icd__code" dir="ltr">{{ code.code }}</span>
            <span class="cr-icd__title">{{ code.titleFa || code.title }}</span>
          </button>
        </div>

        <AppField label="شرح تشخیص" :required="!diagnosisForm.icdCode">
          <textarea v-model="diagnosisForm.description" class="cr-input" rows="2" placeholder="در صورت نداشتن کد، شرح آزاد" />
        </AppField>

        <div class="cr-grid">
          <AppField label="نوع تشخیص">
            <select v-model="diagnosisForm.diagnosisType" class="cr-input">
              <option value="preliminary">اولیه</option>
              <option value="final">نهایی</option>
              <option value="secondary">ثانویه</option>
            </select>
          </AppField>
          <AppField label="قطعیت">
            <select v-model="diagnosisForm.certainty" class="cr-input">
              <option value="provisional">احتمالی</option>
              <option value="confirmed">قطعی</option>
              <option value="ruled_out">رد شده</option>
            </select>
          </AppField>
        </div>

        <AppField label="یادداشت">
          <textarea v-model="diagnosisForm.notes" class="cr-input" rows="2" />
        </AppField>
      </div>
      <template #footer>
        <button type="button" class="app-btn app-btn--ghost" @click="diagnosisOpen = false">انصراف</button>
        <button
          type="button"
          class="app-btn app-btn--primary"
          :disabled="saving || (!diagnosisForm.icdCode && !diagnosisForm.description.trim())"
          @click="saveDiagnosis"
        >
          <Icon v-if="saving" name="lucide:loader-2" size="16" class="app-spin" /> ذخیره
        </button>
      </template>
    </AppSheet>

    <!-- ══════════ PLAN SHEET ══════════ -->
    <AppSheet v-model="planOpen" :title="planForm.id ? 'ویرایش طرح درمان' : 'طرح درمان جدید'">
      <div class="cr-form">
        <AppField label="عنوان" required>
          <input v-model="planForm.title" class="cr-input" type="text" placeholder="مثلاً درمان اندومتریوز مرحله ۲">
        </AppField>

        <AppField label="تشخیص مرتبط">
          <select v-model="planForm.diagnosisId" class="cr-input">
            <option value="">— بدون تشخیص —</option>
            <option v-for="d in diagnoses" :key="d.id" :value="d.id">
              {{ d.icdCode ? `${d.icdCode} — ` : '' }}{{ d.description || d.icdTitleFa }}
            </option>
          </select>
        </AppField>

        <AppField label="اهداف درمان">
          <textarea v-model="planForm.goals" class="cr-input" rows="2" />
        </AppField>

        <AppField label="مداخلات">
          <textarea v-model="planForm.interventions" class="cr-input" rows="2" />
        </AppField>

        <AppField label="داروهای طرح">
          <div class="cr-meds">
            <div v-for="(med, index) in planForm.medications" :key="index" class="cr-med">
              <input v-model="med.name" class="cr-input" type="text" placeholder="نام دارو">
              <input v-model="med.dosage" class="cr-input cr-med__sm" type="text" placeholder="دوز">
              <button type="button" class="app-iconbtn" aria-label="حذف" @click="planForm.medications.splice(index, 1)">
                <Icon name="lucide:x" size="14" />
              </button>
            </div>
            <button type="button" class="app-btn app-btn--ghost cr-med-add" @click="planForm.medications.push({ name: '', dosage: '', frequency: '', duration: '' })">
              <Icon name="lucide:plus" size="14" /> افزودن دارو
            </button>
          </div>
        </AppField>

        <div class="cr-grid">
          <AppField label="تاریخ پیگیری">
            <input v-model="planForm.followUpDate" class="cr-input" type="date" dir="ltr">
          </AppField>
          <AppField label="وضعیت">
            <select v-model="planForm.status" class="cr-input">
              <option value="active">فعال</option>
              <option value="completed">تکمیل‌شده</option>
              <option value="cancelled">لغوشده</option>
            </select>
          </AppField>
        </div>

        <AppField label="یادداشت پیشرفت">
          <textarea v-model="planForm.progressNotes" class="cr-input" rows="2" />
        </AppField>
      </div>
      <template #footer>
        <button type="button" class="app-btn app-btn--ghost" @click="planOpen = false">انصراف</button>
        <button type="button" class="app-btn app-btn--primary" :disabled="saving || !planForm.title.trim()" @click="savePlan">
          <Icon v-if="saving" name="lucide:loader-2" size="16" class="app-spin" /> ذخیره
        </button>
      </template>
    </AppSheet>

    <PatientSearchDialog v-model="patientSearchOpen" @select="onPatientSelected" />
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch } from 'vue'

definePageMeta({ layout: 'app', appTitle: 'پرونده بالینی', appSubtitle: 'تشخیص‌های ICD-10 و طرح درمان' })

interface PatientOption {
  id: string
  firstName?: string | null
  lastName?: string | null
  nationalId?: string | null
  phone?: string | null
}

interface Diagnosis {
  id: string
  icdCode?: string | null
  description?: string | null
  icdTitleFa?: string | null
  diagnosisType: string
  certainty: string
  diagnosedAt: string
  notes?: string | null
}

interface Plan {
  id: string
  title: string
  diagnosisId?: string | null
  diagnosisDescription?: string | null
  icdCode?: string | null
  goals?: string | null
  interventions?: string | null
  medications?: Array<{ name: string; dosage?: string; frequency?: string; duration?: string }> | null
  followUpDate?: string | null
  status: string
  progressNotes?: string | null
}

interface IcdCode {
  code: string
  title: string
  titleFa?: string | null
}

const { apiFetch } = useApi()
const { $toast } = useNuxtApp()
const { pn } = useLang()
const { formatJalaliDateShort } = useFormatting()

const patientSearchOpen = ref(false)
const selectedPatient = ref<PatientOption | null>(null)
const diagnoses = ref<Diagnosis[]>([])
const plans = ref<Plan[]>([])
const loading = ref(false)
const saving = ref(false)
const activeTab = ref<'diagnoses' | 'plans'>('diagnoses')

const diagnosisOpen = ref(false)
const planOpen = ref(false)

const icdQuery = ref('')
const icdResults = ref<IcdCode[]>([])

const diagnosisForm = ref<any>(emptyDiagnosis())
const planForm = ref<any>(emptyPlan())

let icdTimer: ReturnType<typeof setTimeout> | null = null

function emptyDiagnosis() {
  return {
    id: undefined as string | undefined,
    icdCode: '',
    description: '',
    diagnosisType: 'preliminary',
    certainty: 'provisional',
    notes: '',
  }
}

function emptyPlan() {
  return {
    id: undefined as string | undefined,
    title: '',
    diagnosisId: '',
    goals: '',
    interventions: '',
    medications: [] as Array<{ name: string; dosage?: string; frequency?: string; duration?: string }>,
    followUpDate: '',
    status: 'active',
    progressNotes: '',
  }
}

const fullName = (p: PatientOption) =>
  [p.firstName, p.lastName].filter(Boolean).join(' ').trim() || 'بیمار'
const initials = (p: PatientOption) => {
  const value = `${p.firstName?.charAt(0) || ''}${p.lastName?.charAt(0) || ''}`.toUpperCase()
  return value || '؟'
}

function typeLabel(type: string) {
  return type === 'final' ? 'نهایی' : type === 'secondary' ? 'ثانویه' : 'اولیه'
}
function typePill(type: string) {
  return type === 'final' ? 'app-pill--green' : type === 'secondary' ? 'app-pill--indigo' : 'app-pill--amber'
}
function certaintyLabel(value: string) {
  return value === 'confirmed' ? 'قطعی' : value === 'ruled_out' ? 'رد شده' : 'احتمالی'
}
function planStatusLabel(value: string) {
  return value === 'completed' ? 'تکمیل‌شده' : value === 'cancelled' ? 'لغوشده' : 'فعال'
}
function planPill(value: string) {
  return value === 'completed' ? 'app-pill--green' : value === 'cancelled' ? 'app-pill--rose' : 'app-pill--teal'
}

function onPatientSelected(patient: PatientOption) {
  selectedPatient.value = patient
}

watch(selectedPatient, (p) => {
  diagnoses.value = []
  plans.value = []
  if (p) void loadAll()
})

watch(icdQuery, (value) => {
  if (icdTimer) clearTimeout(icdTimer)
  const q = value.trim()
  if (!q) {
    icdResults.value = []
    return
  }
  icdTimer = setTimeout(() => void searchIcd(q), 300)
})

async function searchIcd(q: string) {
  try {
    const res = await apiFetch<{ success: boolean; data: IcdCode[] }>(
      `/api/diagnoses/icd?q=${encodeURIComponent(q)}&limit=20`,
    )
    icdResults.value = res?.success ? res.data || [] : []
  } catch {
    icdResults.value = []
  }
}

function pickIcd(code: IcdCode) {
  diagnosisForm.value.icdCode = code.code
  if (!diagnosisForm.value.description.trim()) {
    diagnosisForm.value.description = code.titleFa || code.title
  }
  icdResults.value = []
  icdQuery.value = `${code.code} — ${code.titleFa || code.title}`
}

async function loadAll() {
  const pid = selectedPatient.value?.id
  if (!pid) return
  loading.value = true
  try {
    const [diagRes, planRes] = await Promise.all([
      apiFetch<{ success: boolean; data: Diagnosis[] }>(`/api/diagnoses/patient/${pid}`),
      apiFetch<{ success: boolean; data: Plan[] }>(`/api/diagnoses/plans/patient/${pid}`),
    ])
    diagnoses.value = diagRes?.success ? diagRes.data || [] : []
    plans.value = planRes?.success ? planRes.data || [] : []
  } catch {
    $toast.error('دریافت پرونده بالینی ناموفق بود')
  } finally {
    loading.value = false
  }
}

function openDiagnosis(row?: Diagnosis) {
  if (row) {
    diagnosisForm.value = {
      id: row.id,
      icdCode: row.icdCode ?? '',
      description: row.description ?? '',
      diagnosisType: row.diagnosisType,
      certainty: row.certainty,
      notes: row.notes ?? '',
    }
    icdQuery.value = row.icdCode ? `${row.icdCode} — ${row.icdTitleFa || ''}`.trim() : ''
  } else {
    diagnosisForm.value = emptyDiagnosis()
    icdQuery.value = ''
  }
  icdResults.value = []
  diagnosisOpen.value = true
}

async function saveDiagnosis() {
  const pid = selectedPatient.value?.id
  if (!pid) return
  saving.value = true
  try {
    const body: Record<string, unknown> = {
      description: diagnosisForm.value.description.trim() || undefined,
      diagnosisType: diagnosisForm.value.diagnosisType,
      certainty: diagnosisForm.value.certainty,
      notes: diagnosisForm.value.notes.trim() || undefined,
    }
    if (diagnosisForm.value.icdCode) body.icdCode = diagnosisForm.value.icdCode

    const res = diagnosisForm.value.id
      ? await apiFetch<{ success: boolean }>(`/api/diagnoses/${diagnosisForm.value.id}`, { method: 'PUT', body })
      : await apiFetch<{ success: boolean }>('/api/diagnoses', { method: 'POST', body: { patientId: pid, ...body } })

    if (res?.success) {
      $toast.success('ذخیره شد')
      diagnosisOpen.value = false
      await loadAll()
    }
  } catch (err) {
    const e = err as { data?: { error?: string } }
    $toast.error(e.data?.error || 'ذخیره ناموفق بود')
  } finally {
    saving.value = false
  }
}

async function removeDiagnosis(row: Diagnosis) {
  if (!window.confirm('این تشخیص حذف شود؟')) return
  try {
    const res = await apiFetch<{ success: boolean }>(`/api/diagnoses/${row.id}`, { method: 'DELETE' })
    if (res?.success) {
      $toast.success('حذف شد')
      await loadAll()
    }
  } catch {
    $toast.error('حذف ناموفق بود')
  }
}

function openPlan(row?: Plan) {
  if (row) {
    planForm.value = {
      id: row.id,
      title: row.title,
      diagnosisId: row.diagnosisId ?? '',
      goals: row.goals ?? '',
      interventions: row.interventions ?? '',
      medications: (row.medications || []).map((m) => ({ ...m })),
      followUpDate: row.followUpDate ?? '',
      status: row.status,
      progressNotes: row.progressNotes ?? '',
    }
  } else {
    planForm.value = emptyPlan()
  }
  planOpen.value = true
}

async function savePlan() {
  const pid = selectedPatient.value?.id
  if (!pid) return
  saving.value = true
  try {
    const body: Record<string, unknown> = {
      title: planForm.value.title.trim(),
      goals: planForm.value.goals.trim() || undefined,
      interventions: planForm.value.interventions.trim() || undefined,
      medications: planForm.value.medications.filter((m: any) => m.name.trim()),
      followUpDate: planForm.value.followUpDate || undefined,
      status: planForm.value.status,
      progressNotes: planForm.value.progressNotes.trim() || undefined,
    }
    if (planForm.value.diagnosisId) body.diagnosisId = planForm.value.diagnosisId

    const res = planForm.value.id
      ? await apiFetch<{ success: boolean }>(`/api/diagnoses/plans/${planForm.value.id}`, { method: 'PUT', body })
      : await apiFetch<{ success: boolean }>('/api/diagnoses/plans', { method: 'POST', body: { patientId: pid, ...body } })

    if (res?.success) {
      $toast.success('ذخیره شد')
      planOpen.value = false
      await loadAll()
    }
  } catch (err) {
    const e = err as { data?: { error?: string } }
    $toast.error(e.data?.error || 'ذخیره ناموفق بود')
  } finally {
    saving.value = false
  }
}

async function removePlan(row: Plan) {
  if (!window.confirm('این طرح درمان حذف شود؟')) return
  try {
    const res = await apiFetch<{ success: boolean }>(`/api/diagnoses/plans/${row.id}`, { method: 'DELETE' })
    if (res?.success) {
      $toast.success('حذف شد')
      await loadAll()
    }
  } catch {
    $toast.error('حذف ناموفق بود')
  }
}
</script>

<style scoped>
.cr-patient {
  display: flex;
  align-items: center;
  gap: 12px;
}

.cr-patient__avatar {
  width: 44px;
  height: 44px;
}

.cr-tabs {
  display: flex;
  width: 100%;
}

.cr-tabs .app-seg__btn {
  flex: 1 1 0;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 5px;
}

.cr-count {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 17px;
  height: 17px;
  padding: 0 5px;
  border-radius: 999px;
  background: var(--app-surface-2);
  font-size: 10.5px;
  font-weight: 700;
}

.cr-toolbar {
  display: flex;
  align-items: center;
  gap: 8px;
}

.cr-add {
  flex: 1 1 auto;
  width: auto;
}

.cr-card {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.cr-card__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.cr-chips {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.cr-notes {
  margin: 0;
  font-size: 12.5px;
  color: var(--app-text-2);
}

.cr-actions {
  display: flex;
  gap: 4px;
  justify-content: flex-end;
}

.cr-form {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.cr-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
}

.cr-input {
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

.cr-input:focus {
  border-color: var(--app-brand);
  box-shadow: 0 0 0 3px var(--app-brand-soft);
}

.cr-icd {
  display: flex;
  flex-direction: column;
  gap: 4px;
  max-height: 220px;
  overflow-y: auto;
  padding: 6px;
  border-radius: 12px;
  background: var(--app-surface-2);
}

.cr-icd__row {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 10px;
  border-radius: 9px;
  border: none;
  background: transparent;
  color: var(--app-text);
  font-family: inherit;
  font-size: 12.5px;
  text-align: start;
  cursor: pointer;
}

.cr-icd__row:hover,
.cr-icd__row--on {
  background: var(--app-brand-soft);
}

.cr-icd__code {
  flex: 0 0 auto;
  font-weight: 700;
  font-size: 11.5px;
  color: var(--app-brand);
}

.cr-icd__title {
  flex: 1 1 auto;
  min-width: 0;
}

.cr-meds {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.cr-med {
  display: flex;
  align-items: center;
  gap: 6px;
}

.cr-med__sm {
  max-width: 110px;
}

.cr-med-add {
  width: auto;
  align-self: flex-start;
}
</style>
