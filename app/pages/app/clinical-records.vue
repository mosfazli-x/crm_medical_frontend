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
              <span
                v-if="d.codingSource === 'ai_assisted' || d.codingSource === 'icd_search'"
                class="app-pill app-pill--indigo"
              >
                {{ codingSourceLabel(d.codingSource) }}
              </span>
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
        <AppField label="ویزیت مرتبط (اختیاری)">
          <select v-model="diagnosisForm.visitId" class="cr-input">
            <option value="">— بدون ویزیت —</option>
            <option v-for="v in visits" :key="v.id" :value="v.id">
              {{ visitOptionLabel(v) }}
            </option>
          </select>
        </AppField>

        <section class="cr-ai">
          <div class="cr-ai__head">
            <span class="app-row__title">دستیار کدگذاری ICD-10</span>
            <span class="app-pill app-pill--indigo">هوش مصنوعی</span>
          </div>
          <p class="cr-ai__hint">
            متن تشخیص را وارد کنید؛ پیشنهادها فقط پیشنهاد هستند و تا زمان ذخیره هیچ کدی ثبت نمی‌شود.
          </p>

          <AppField label="متن آزاد تشخیص">
            <textarea
              v-model="aiText"
              class="cr-input"
              rows="3"
              placeholder="مثلاً GDM و کیست تخمدان راست"
            />
          </AppField>

          <div class="cr-grid">
            <AppField label="وضعیت بارداری (اختیاری)">
              <select v-model="aiPregnancyStatus" class="cr-input">
                <option value="">نامشخص / از پرونده</option>
                <option value="pregnant">باردار</option>
                <option value="not_pregnant">غیرباردار</option>
                <option value="unknown">نامشخص</option>
              </select>
            </AppField>
            <AppField v-if="aiPregnancyStatus === 'pregnant'" label="سن بارداری (هفته / روز)">
              <div class="cr-ga">
                <input v-model="aiGaWeeks" class="cr-input" type="number" min="0" max="45" placeholder="هفته" dir="ltr">
                <input v-model="aiGaDays" class="cr-input" type="number" min="0" max="6" placeholder="روز" dir="ltr">
              </div>
            </AppField>
          </div>

          <button
            type="button"
            class="app-btn app-btn--ghost cr-ai__run"
            :disabled="aiLoading || !aiText.trim()"
            @click="runIcdSuggest"
          >
            <Icon v-if="aiLoading" name="lucide:loader-2" size="15" class="app-spin" />
            <Icon v-else name="lucide:sparkles" size="15" />
            دریافت پیشنهاد ICD-10
          </button>

          <div v-if="aiResponse" class="cr-ai__response">
            <div class="cr-chips">
              <span class="app-pill app-pill--neutral">{{ aiStatusLabel(aiResponse.meta.aiStatus) }}</span>
              <span v-if="aiResponse.meta.fallbackUsed" class="app-pill app-pill--amber">رتبه‌بندی واژگانی</span>
              <span class="app-pill app-pill--neutral">{{ pn(aiResponse.meta.catalogueSize) }} کد فعال</span>
            </div>
            <p v-for="(warning, wi) in aiResponse.warnings" :key="`aw-${wi}`" class="cr-ai__warning">
              {{ warning }}
            </p>

            <div v-for="seg in aiResponse.segments" :key="`seg-${seg.index}`" class="cr-ai-seg">
              <div class="cr-ai-seg__head">
                <span class="app-row__title">{{ seg.originalText }}</span>
                <span
                  class="app-pill"
                  :class="seg.eligibleForConfirmation ? 'app-pill--neutral' : 'app-pill--rose'"
                >
                  {{ clinicalStatusLabel(seg.clinicalStatus) }}
                </span>
              </div>
              <span v-if="seg.requiresClarification" class="app-pill app-pill--amber">
                نیاز به شفاف‌سازی
              </span>
              <p v-for="(warning, wi) in seg.warnings" :key="`sw-${seg.index}-${wi}`" class="cr-ai__warning">
                {{ warning }}
              </p>
              <p
                v-for="(item, ri) in seg.requiredInformation"
                :key="`sr-${seg.index}-${ri}`"
                class="cr-notes"
              >
                • {{ item }}
              </p>
              <p v-if="seg.noConfidentMatch" class="cr-ai__hint">
                کد فعالی با تطابق کافی پیدا نشد؛ از جستجوی دستی ICD استفاده کنید.
              </p>

              <div v-if="visibleSuggestions(seg).length" class="cr-sugg-list">
                <article
                  v-for="s in visibleSuggestions(seg)"
                  :key="`${seg.index}-${s.code}`"
                  class="cr-sugg"
                  :class="{ 'cr-sugg--on': diagnosisForm.icdCode === s.code }"
                >
                  <div class="cr-sugg__head">
                    <span class="cr-icd__code" dir="ltr">{{ s.code }}</span>
                    <span class="app-pill app-pill--neutral">{{ matchTypeLabel(s.matchType) }}</span>
                    <span class="app-pill app-pill--neutral">{{ scorePct(s.relevanceScore) }}</span>
                    <span
                      v-if="s.codingSpecificity === 'unspecified'"
                      class="app-pill app-pill--amber"
                    >
                      کد غیراختصاصی
                    </span>
                  </div>
                  <div class="cr-sugg__title">{{ s.titleFa || s.description }}</div>
                  <div v-if="s.titleFa" class="cr-sugg__sub" dir="ltr">{{ s.description }}</div>
                  <p v-if="s.explanation" class="cr-notes">{{ s.explanation }}</p>
                  <p
                    v-for="(warning, wi) in s.warnings"
                    :key="`s-${seg.index}-${s.code}-w-${wi}`"
                    class="cr-ai__warning"
                  >
                    {{ warning }}
                  </p>
                  <p
                    v-for="(item, ri) in s.requiredInformation"
                    :key="`s-${seg.index}-${s.code}-r-${ri}`"
                    class="cr-notes"
                  >
                    • {{ item }}
                  </p>
                  <div class="cr-sugg__actions">
                    <button
                      type="button"
                      class="app-btn app-btn--primary cr-sugg__btn"
                      :disabled="!s.eligibleForConfirmation"
                      @click="pickSuggestion(s)"
                    >
                      {{ s.eligibleForConfirmation ? 'انتخاب کد' : 'غیرقابل انتخاب' }}
                    </button>
                    <button type="button" class="app-btn app-btn--ghost cr-sugg__btn" @click="rejectSuggestion(s)">
                      رد
                    </button>
                  </div>
                </article>
              </div>
            </div>
          </div>
        </section>

        <div class="cr-divider">یا جستجوی دستی ICD-10</div>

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

        <div v-if="diagnosisForm.icdCode" class="cr-chips">
          <span class="app-pill app-pill--indigo" dir="ltr">{{ diagnosisForm.icdCode }}</span>
          <span class="app-pill app-pill--neutral">{{ codingSourceLabel(diagnosisForm.codingSource) }}</span>
          <button type="button" class="app-btn app-btn--ghost cr-clear-btn" @click="clearSelectedIcd">
            حذف کد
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
import { ref, watch } from 'vue'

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
  visitId?: string | null
  icdCode?: string | null
  description?: string | null
  icdTitleFa?: string | null
  diagnosisType: string
  certainty: string
  diagnosedAt: string
  notes?: string | null
  originalText?: string | null
  codingSource?: string | null
  codingMeta?: Record<string, unknown> | null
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

interface VisitOption {
  id: string
  visitDate?: string | null
  visitType?: string | null
}

interface IcdSuggestion {
  segmentIndex: number
  originalDiagnosis: string
  code: string
  description: string
  titleFa?: string | null
  relevanceScore: number
  matchType: string
  codingSpecificity: string
  explanation?: string | null
  requiredInformation?: string[] | null
  warnings?: string[] | null
  requiresDoctorConfirmation: boolean
  clinicalStatus: string
  eligibleForConfirmation: boolean
}

interface IcdSegmentSuggestion {
  index: number
  originalText: string
  normalizedText: string
  clinicalStatus: string
  requiresClarification: boolean
  eligibleForConfirmation: boolean
  noConfidentMatch: boolean
  warnings: string[]
  requiredInformation: string[]
  suggestions: IcdSuggestion[]
}

interface IcdSuggestResponse {
  originalDiagnosis: string
  normalizedDiagnosis: string
  segments: IcdSegmentSuggestion[]
  suggestions: IcdSuggestion[]
  warnings: string[]
  meta: {
    catalogueSize: number
    candidateLimit: number
    maxSuggestions: number
    aiEnabled: boolean
    aiAvailable: boolean
    aiStatus: string
    fallbackUsed: boolean
    provider: string | null
    model: string | null
    promptVersion: string
    cacheHit: boolean
  }
}

const { apiFetch } = useApi()
const { $toast } = useNuxtApp()
const { pn } = useLang()
const { formatJalaliDateShort } = useFormatting()

const patientSearchOpen = ref(false)
const selectedPatient = ref<PatientOption | null>(null)
const diagnoses = ref<Diagnosis[]>([])
const plans = ref<Plan[]>([])
const visits = ref<VisitOption[]>([])
const loading = ref(false)
const saving = ref(false)
const activeTab = ref<'diagnoses' | 'plans'>('diagnoses')

const diagnosisOpen = ref(false)
const planOpen = ref(false)

const icdQuery = ref('')
const icdResults = ref<IcdCode[]>([])

const aiText = ref('')
const aiPregnancyStatus = ref<'' | 'pregnant' | 'not_pregnant' | 'unknown'>('')
const aiGaWeeks = ref<string | number>('')
const aiGaDays = ref<string | number>('')
const aiLoading = ref(false)
const aiResponse = ref<IcdSuggestResponse | null>(null)
const rejectedSuggestionKeys = ref<string[]>([])

const diagnosisForm = ref<ReturnType<typeof emptyDiagnosis>>(emptyDiagnosis())
const planForm = ref<ReturnType<typeof emptyPlan>>(emptyPlan())

let icdTimer: ReturnType<typeof setTimeout> | null = null

function emptyDiagnosis() {
  return {
    id: undefined as string | undefined,
    visitId: '',
    icdCode: '',
    description: '',
    diagnosisType: 'preliminary',
    certainty: 'provisional',
    notes: '',
    originalText: '',
    codingSource: 'manual',
    codingMeta: null as Record<string, unknown> | null,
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

function visitOptionLabel(visit: VisitOption) {
  const date = visit.visitDate ? formatJalaliDateShort(visit.visitDate) : ''
  const type = visit.visitType?.trim() || 'ویزیت'
  return [date, type].filter(Boolean).join(' — ')
}

function scorePct(score: number) {
  return `${Math.round(Math.max(0, Math.min(1, Number(score) || 0)) * 100)}٪`
}

function matchTypeLabel(value: string) {
  const labels: Record<string, string> = {
    code: 'کد دقیق',
    exact: 'تطابق دقیق',
    synonym: 'معادل بالینی',
    lexical: 'تطابق واژگانی',
    fuzzy: 'تطابق تقریبی',
    semantic: 'شباهت معنایی',
  }
  return labels[value] || value
}

function clinicalStatusLabel(value: string) {
  const labels: Record<string, string> = {
    stated: 'گفته‌شده',
    confirmed: 'تأییدشده',
    suspected: 'مشکوک',
    differential: 'افتراقی',
    historical: 'سابقه‌ای',
    negated: 'منفی',
    ruled_out: 'ردشده',
    symptom: 'علامت',
  }
  return labels[value] || value
}

function aiStatusLabel(value: string) {
  const labels: Record<string, string> = {
    used: 'رتبه‌بندی هوش مصنوعی',
    partial: 'رتبه‌بندی ناقص',
    disabled: 'هوش مصنوعی غیرفعال',
    unavailable: 'هوش مصنوعی در دسترس نیست',
    failed: 'خطای هوش مصنوعی',
    not_needed: 'جستجوی کاتالوگ',
  }
  return labels[value] || value
}

function codingSourceLabel(value?: string | null) {
  if (value === 'ai_assisted') return 'پیشنهاد هوش مصنوعی'
  if (value === 'icd_search') return 'جستجوی ICD'
  return 'کدگذاری دستی'
}

function clearSelectedIcd() {
  diagnosisForm.value.icdCode = ''
  diagnosisForm.value.codingSource = 'manual'
  diagnosisForm.value.codingMeta = null
  icdQuery.value = ''
  icdResults.value = []
}

function suggestionKey(suggestion: IcdSuggestion) {
  return `${suggestion.segmentIndex}:${suggestion.code}`
}

function visibleSuggestions(segment: IcdSegmentSuggestion) {
  return segment.suggestions.filter(
    (suggestion) => !rejectedSuggestionKeys.value.includes(suggestionKey(suggestion)),
  )
}

function resetAiState() {
  aiResponse.value = null
  rejectedSuggestionKeys.value = []
  aiLoading.value = false
}

async function loadVisits(patientId: string) {
  try {
    const res = await apiFetch<{ success: boolean; data?: { visits?: VisitOption[] } }>(
      `/api/patients/${patientId}/profile`,
    )
    visits.value = res?.success ? res.data?.visits || [] : []
  } catch {
    visits.value = []
  }
}

async function runIcdSuggest() {
  const pid = selectedPatient.value?.id
  const text = aiText.value.trim()
  if (!pid || !text || aiLoading.value) return

  const body: Record<string, unknown> = {
    text,
    patientId: pid,
    maxSuggestions: 5,
  }
  if (diagnosisForm.value.visitId) body.visitId = diagnosisForm.value.visitId
  if (aiPregnancyStatus.value) body.pregnancyStatus = aiPregnancyStatus.value

  if (aiPregnancyStatus.value === 'pregnant' && aiGaWeeks.value !== '' && aiGaWeeks.value !== null) {
    const weeks = Number(aiGaWeeks.value)
    if (Number.isFinite(weeks)) {
      body.gestationalAgeWeeks = weeks
      if (aiGaDays.value !== '' && aiGaDays.value !== null) {
        const days = Number(aiGaDays.value)
        if (Number.isFinite(days)) body.gestationalAgeDays = days
      }
    }
  }

  aiLoading.value = true
  aiResponse.value = null
  rejectedSuggestionKeys.value = []
  try {
    const res = await apiFetch<{ success: boolean; data: IcdSuggestResponse; error?: string }>(
      '/api/diagnoses/icd/suggest',
      { method: 'POST', body },
    )
    if (res?.success && res.data) {
      aiResponse.value = res.data
    } else {
      $toast.error(res?.error || 'دریافت پیشنهاد ICD ناموفق بود')
    }
  } catch (err) {
    const e = err as { data?: { error?: string } }
    $toast.error(e.data?.error || 'دریافت پیشنهاد ICD ناموفق بود')
  } finally {
    aiLoading.value = false
  }
}

function pickSuggestion(suggestion: IcdSuggestion) {
  diagnosisForm.value.icdCode = suggestion.code
  diagnosisForm.value.description = suggestion.titleFa || suggestion.description
  diagnosisForm.value.originalText =
    suggestion.originalDiagnosis || aiText.value.trim() || diagnosisForm.value.originalText
  diagnosisForm.value.codingSource = 'ai_assisted'
  diagnosisForm.value.codingMeta = {
    provider: aiResponse.value?.meta.provider ?? null,
    model: aiResponse.value?.meta.model ?? null,
    promptVersion: aiResponse.value?.meta.promptVersion ?? null,
    aiStatus: aiResponse.value?.meta.aiStatus ?? null,
    fallbackUsed: aiResponse.value?.meta.fallbackUsed ?? false,
    segmentIndex: suggestion.segmentIndex,
    matchType: suggestion.matchType,
    relevanceScore: suggestion.relevanceScore,
    codingSpecificity: suggestion.codingSpecificity,
  }
}

function rejectSuggestion(suggestion: IcdSuggestion) {
  const key = suggestionKey(suggestion)
  if (!rejectedSuggestionKeys.value.includes(key)) {
    rejectedSuggestionKeys.value = [...rejectedSuggestionKeys.value, key]
  }
  if (
    diagnosisForm.value.icdCode === suggestion.code &&
    diagnosisForm.value.codingSource === 'ai_assisted'
  ) {
    diagnosisForm.value.icdCode = ''
    diagnosisForm.value.codingSource = 'manual'
    diagnosisForm.value.codingMeta = null
  }
}

function onPatientSelected(patient: PatientOption) {
  selectedPatient.value = patient
}

watch(selectedPatient, (p) => {
  diagnoses.value = []
  plans.value = []
  visits.value = []
  if (p) {
    void loadAll()
    void loadVisits(p.id)
  }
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
  diagnosisForm.value.codingSource = 'icd_search'
  diagnosisForm.value.codingMeta = null
  if (!diagnosisForm.value.originalText?.trim() && aiText.value.trim()) {
    diagnosisForm.value.originalText = aiText.value.trim()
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
  resetAiState()
  const pid = selectedPatient.value?.id
  if (pid && !visits.value.length) void loadVisits(pid)

  if (row) {
    diagnosisForm.value = {
      id: row.id,
      visitId: row.visitId ?? '',
      icdCode: row.icdCode ?? '',
      description: row.description ?? '',
      diagnosisType: row.diagnosisType,
      certainty: row.certainty,
      notes: row.notes ?? '',
      originalText: row.originalText ?? '',
      codingSource: row.codingSource ?? 'manual',
      codingMeta: row.codingMeta ?? null,
    }
    icdQuery.value = row.icdCode ? `${row.icdCode} — ${row.icdTitleFa || ''}`.trim() : ''
    aiText.value = row.originalText ?? ''
  } else {
    diagnosisForm.value = emptyDiagnosis()
    icdQuery.value = ''
    aiText.value = ''
  }
  aiPregnancyStatus.value = ''
  aiGaWeeks.value = ''
  aiGaDays.value = ''
  icdResults.value = []
  diagnosisOpen.value = true
}

async function saveDiagnosis() {
  const pid = selectedPatient.value?.id
  if (!pid) return
  saving.value = true
  try {
    const body: Record<string, unknown> = {
      visitId: diagnosisForm.value.visitId || null,
      description: diagnosisForm.value.description.trim() || undefined,
      diagnosisType: diagnosisForm.value.diagnosisType,
      certainty: diagnosisForm.value.certainty,
      notes: diagnosisForm.value.notes.trim() || undefined,
      originalText: diagnosisForm.value.originalText?.trim() || null,
      codingSource: diagnosisForm.value.codingSource || 'manual',
      codingMeta: diagnosisForm.value.codingMeta ?? null,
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
      medications: planForm.value.medications.filter((m) => m.name.trim()),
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

.cr-ai {
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 12px;
  border-radius: 14px;
  border: 1px solid var(--app-border);
  background: var(--app-surface-2);
}

.cr-ai__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.cr-ai__hint {
  margin: 0;
  font-size: 12px;
  line-height: 1.7;
  color: var(--app-text-2);
}

.cr-ai__run {
  width: auto;
  align-self: flex-start;
}

.cr-ai__response {
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding-top: 10px;
  border-top: 1px solid var(--app-border);
}

.cr-ai__warning {
  margin: 0;
  padding: 7px 9px;
  border-radius: 9px;
  background: var(--app-amber-soft);
  color: var(--app-amber);
  font-size: 12px;
  line-height: 1.6;
}

.cr-ga {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 8px;
}

.cr-divider {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 11.5px;
  font-weight: 700;
  color: var(--app-text-2);
}

.cr-divider::before,
.cr-divider::after {
  content: '';
  flex: 1 1 auto;
  height: 1px;
  background: var(--app-border);
}

.cr-ai-seg {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 10px;
  border-radius: 12px;
  background: var(--app-surface);
  border: 1px solid var(--app-border);
}

.cr-ai-seg__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  flex-wrap: wrap;
}

.cr-sugg-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.cr-sugg {
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 10px;
  border-radius: 11px;
  border: 1px solid var(--app-border);
  background: var(--app-surface-2);
}

.cr-sugg--on {
  border-color: var(--app-brand);
  box-shadow: 0 0 0 2px var(--app-brand-soft);
}

.cr-sugg__head {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
}

.cr-sugg__title {
  font-size: 13.5px;
  font-weight: 700;
  color: var(--app-text);
}

.cr-sugg__sub {
  font-size: 11.5px;
  color: var(--app-text-2);
}

.cr-sugg__actions {
  display: flex;
  justify-content: flex-end;
  gap: 6px;
}

.cr-sugg__btn {
  width: auto;
}

.cr-clear-btn {
  width: auto;
  padding: 5px 10px;
  font-size: 11.5px;
}
</style>
