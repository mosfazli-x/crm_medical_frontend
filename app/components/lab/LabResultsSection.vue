<template>
  <div class="lab-root">
    <LabReviewPanel
      mode="results"
      :results="results"
      :patient-id="patientId"
      :loading="loadingResults"
      @add-result="openAddDialog"
      @trend="showTrend"
      @acknowledge="acknowledgeResult"
      @remove="confirmDeleteResult"
      @review="reviewPendingResults"
    />

    <LabIntelligencePanel
      ref="intelligenceRef"
      :patient-id="patientId"
      :result-ids="resultIds"
      :results-loading="loadingResults"
    />

    <!-- Add Result Dialog -->
    <v-dialog v-model="addDialog" max-width="580" persistent class="backdrop-blur-sm">
      <div class="!bg-white !rounded-2xl !border !border-zinc-200/80 !shadow-2xl !overflow-hidden">
        <div class="!flex !items-center justify-between !px-6 !py-4 !border-b !border-zinc-100">
          <h3 class="!text-xs !font-bold !text-zinc-900">{{ t('labResults.addResultTitle') }}</h3>
          <button class="!text-zinc-400 hover:!text-zinc-900 !transition-colors" @click="addDialog = false">
            <X class="!w-4 !h-4" />
          </button>
        </div>

        <div class="!p-6 !bg-zinc-50/20">
          <v-form ref="manualFormRef" @submit.prevent="submitManualResult">
            <div class="!grid !grid-cols-1 md:!grid-cols-2 !gap-4">

              <div class="md:!col-span-2">
                <label class="!text-[10px] !font-bold !text-zinc-500 !mb-1.5 !block !uppercase !tracking-wider">{{
                  t('labResults.testName') }}</label>
                <v-combobox
v-model="form.test_name" variant="outlined" density="compact" :items="commonTestNames"
                  :rules="[v => !!v || t('labResults.testNameRequired')]" hide-details="auto" class="custom-v-input"
                  color="#18181b" base-color="#e4e4e7"
                  append-inner-icon="mdi-draw-pen" @click:append-inner="openHandwriting(t('labResults.testName'), false, (text) => form.test_name = text)" />
              </div>

              <div>
                <label class="!text-[10px] !font-bold !text-zinc-500 !mb-1.5 !block !uppercase !tracking-wider">{{
                  t('labResults.category') }}</label>
                <v-select
v-model="form.category" :items="categoryOptions" item-title="label" item-value="value"
                  variant="outlined" density="compact" :rules="[v => !!v || t('labResults.categoryRequired')]"
                  hide-details="auto" class="custom-v-input" color="#18181b" base-color="#e4e4e7" />
              </div>

              <div>
                <label class="!text-[10px] !font-bold !text-zinc-500 !mb-1.5 !block !uppercase !tracking-wider">{{
                  t('labResults.value') }}</label>
                <v-text-field
v-model="form.value" variant="outlined" density="compact" type="number" step="any"
                  :rules="[v => !!v || t('labResults.valueRequired')]" hide-details="auto"
                  class="custom-v-input !font-mono" color="#18181b" base-color="#e4e4e7" />
              </div>

              <div>
                <label class="!text-[10px] !font-bold !text-zinc-500 !mb-1.5 !block !uppercase !tracking-wider">{{
                  t('labResults.unit') }}</label>
                <v-text-field
v-model="form.unit" variant="outlined" density="compact" hide-details="auto"
                  placeholder="e.g. mIU/L" class="custom-v-input !font-mono" color="#18181b" base-color="#e4e4e7"
                  append-inner-icon="mdi-draw-pen" @click:append-inner="openHandwriting(t('labResults.unit'), false, (text) => form.unit = text)" />
              </div>

              <div>
                <label class="!text-[10px] !font-bold !text-zinc-500 !mb-1.5 !block !uppercase !tracking-wider">{{
                  t('labResults.refRange') }}</label>
                <v-text-field
v-model="form.reference_range" variant="outlined" density="compact" hide-details="auto"
                  placeholder="e.g. 0.5 - 4.5" class="custom-v-input !font-mono" color="#18181b" base-color="#e4e4e7"
                  append-inner-icon="mdi-draw-pen" @click:append-inner="openHandwriting(t('labResults.refRange'), false, (text) => form.reference_range = text)" />
              </div>

              <div
                class="md:!col-span-2 !bg-white !border !border-zinc-200/80 !rounded-xl !p-3.5 !flex !items-center !justify-between !mt-1">
                <div>
                  <label class="!text-xs !font-semibold !text-zinc-900 !block">{{ t('labResults.abnormalFlag')
                    }}</label>
                  <span class="!text-[10px] !text-zinc-400 !block !mt-0.5">{{ t('labResults.abnormalDesc') }}</span>
                </div>
                <v-switch
v-model="form.abnormal_flag" color="error" inset hide-details
                  class="!pt-0 !mt-0 !flex-none" />
              </div>

              <div
                class="md:!col-span-2 !bg-rose-50/60 !border !border-rose-200 !rounded-xl !p-3.5 !flex !items-center !justify-between">
                <div>
                  <label class="!text-xs !font-semibold !text-rose-900 !block">{{ t('labResults.criticalFlag')
                    }}</label>
                  <span class="!text-[10px] !text-rose-500/80 !block !mt-0.5">{{ t('labResults.criticalDesc') }}</span>
                </div>
                <v-switch
v-model="form.is_critical" color="error" inset hide-details
                  class="!pt-0 !mt-0 !flex-none" />
              </div>

              <div class="md:!col-span-2 !mt-1">
                <label class="!text-[10px] !font-bold !text-zinc-500 !mb-1.5 !block !uppercase !tracking-wider">{{
                  t('labResults.samplingDate') }}</label>
                <div class="relative h-[40px] border rounded overflow-hidden lg:w-[200px] w-full">
                  <PersianDatetimePicker
v-model="form.performed_date" format="YYYY-MM-DD"
                    :placeholder="t('labResults.solarDatePlaceholder')" class="custom-picker-input" />
                </div>
                <p v-if="formDateError" class="!text-red-500 !text-[10px] !font-semibold !mt-1">{{ formDateError }}</p>
              </div>

              <div class="md:!col-span-2">
                <label class="!text-[10px] !font-bold !text-zinc-500 !mb-1.5 !block !uppercase !tracking-wider">{{
                  t('labResults.clinicalNotes') }}</label>
                <v-textarea
v-model="form.notes" variant="outlined" density="compact" rows="2" hide-details
                  class="custom-v-input" color="#18181b" base-color="#e4e4e7"
                  append-inner-icon="mdi-draw-pen" @click:append-inner="openHandwriting(t('labResults.clinicalNotes'), false, (text) => form.notes = text)" />
              </div>
            </div>
          </v-form>
        </div>

        <div class="!px-6 !py-4 !bg-white !border-t !border-zinc-100 !flex !justify-end !gap-2.5">
          <button
            class="!px-4 !py-2 !text-xs !font-semibold !text-zinc-500 hover:!bg-zinc-100 !rounded-xl !transition-colors"
            @click="addDialog = false">{{ $t('common.cancel') }}</button>
          <button
            class="!px-5 !py-2 !text-xs !font-semibold !text-white !bg-zinc-900 hover:!bg-zinc-800 !rounded-xl !transition-colors !shadow-sm !flex !items-center !justify-center !min-w-[110px]"
            :disabled="submitting" @click="submitManualResult()">
            <v-progress-circular v-if="submitting" indeterminate size="12" width="2" color="white" class="!ml-2" />
            {{ t('labResults.saveAndFinalize') }}
          </button>
        </div>
      </div>
    </v-dialog>

    <!-- Trend Dialog -->
    <v-dialog v-model="trendDialog" max-width="680" class="backdrop-blur-sm">
      <div
v-if="trendData.length > 0 || trendLoading"
        class="!bg-white !rounded-2xl !border !border-zinc-200/80 !shadow-2xl !overflow-hidden">
        <div class="!flex !items-center justify-between !px-6 !py-4 !border-b !border-zinc-100">
          <div>
            <h3 class="!text-xs !font-bold !text-zinc-900 !flex !items-center !gap-2">
              <Activity class="!text-zinc-900 !w-4 !h-4" />
              {{ t('labResults.trendTitle', { name: trendTestName }) }}
            </h3>
          </div>
          <button class="!text-zinc-400 hover:!text-zinc-900 !transition-colors" @click="trendDialog = false">
            <X class="!w-4 !h-4" />
          </button>
        </div>

        <div class="!p-6">
          <div v-if="trendLoading" class="!flex !justify-center !py-12">
            <v-progress-circular indeterminate color="#18181b" size="24" width="2" />
          </div>
          <template v-else>
            <div
              class="!bg-white !border !border-zinc-200/60 !rounded-xl !p-4 !mb-5 !shadow-sm !overflow-hidden !relative">
              <span
v-if="trendUnit"
                class="!absolute !top-4 !left-4 !text-[9px] !font-mono !text-zinc-400 !border !border-zinc-100 !px-2 !py-0.5 !rounded !bg-zinc-50/50">{{
                  trendUnit }}</span>

              <svg
:viewBox="`0 0 ${svgWidth} ${svgHeight}`" class="!w-full !max-h-64"
                xmlns="http://www.w3.org/2000/svg">
                <line
v-for="(g, gi) in yGridLines" :key="'yg' + gi" :x1="margin.left" :y1="g.y"
                  :x2="svgWidth - margin.right" :y2="g.y" stroke="#f4f4f5" stroke-width="1" stroke-dasharray="4,4" />

                <text
v-for="(g, gi) in yGridLines" :key="'yl' + gi" :x="margin.left - 12" :y="g.y + 3"
                  text-anchor="end" class="!fill-zinc-400 !font-mono" font-size="9">
                  {{ g.label }}
                </text>

                <rect
v-if="refLow !== null && refHigh !== null" :x="margin.left" :y="scaleY(refHigh)"
                  :width="plotWidth" :height="scaleY(refLow) - scaleY(refHigh)" fill="#f0fdf4" />
                <line
v-if="refLow !== null" :x1="margin.left" :y1="scaleY(refLow)" :x2="svgWidth - margin.right"
                  :y2="scaleY(refLow)" stroke="#dcfce7" stroke-width="1" />
                <line
v-if="refHigh !== null" :x1="margin.left" :y1="scaleY(refHigh)" :x2="svgWidth - margin.right"
                  :y2="scaleY(refHigh)" stroke="#dcfce7" stroke-width="1" />

                <polyline
:points="linePoints" fill="none" stroke="#18181b" stroke-width="1.5"
                  stroke-linejoin="round" />

                <circle
v-for="(pt, pi) in trendDataSorted" :key="'pt' + pi" :cx="scaleX(pt.index)"
                  :cy="scaleY(Number(pt.value))" r="3.5" :fill="pt.isAbnormal ? '#ef4444' : '#18181b'"
                  stroke="#ffffff" stroke-width="1.5" />

                <text
v-for="(pt, pi) in trendDataSorted" :key="'xl' + pi" :x="scaleX(pt.index)"
                  :y="svgHeight - margin.bottom + 22" text-anchor="end"
                  transform="rotate(-40, ${scaleX(pt.index)}, ${svgHeight - margin.bottom + 22})"
                  class="!fill-zinc-400 !font-medium" font-size="9">
                  {{ formatShortDate(pt.performedDate) }}
                </text>
              </svg>
            </div>

            <div class="!overflow-x-auto !border !border-zinc-200/60 !rounded-xl">
              <table class="!w-full !text-right !text-xs">
                <thead>
                  <tr class="!bg-zinc-50/50 !border-b !border-zinc-200/60 !text-zinc-400">
                    <th class="!px-4 !py-3 !font-semibold">{{ t('labResults.samplingDateLabel') }}</th>
                    <th class="!px-4 !py-3 !font-semibold">{{ t('labResults.foundValue') }}</th>
                    <th class="!px-4 !py-3 !font-semibold">{{ t('labResults.kitReference') }}</th>
                  </tr>
                </thead>
                <tbody class="!divide-y !divide-zinc-100 !text-zinc-600">
                  <tr v-for="pt in trendDataSorted" :key="pt.id" class="hover:!bg-zinc-50/30">
                    <td class="!px-4 !py-3 !font-medium">{{ formatJalaliDate(pt.performedDate) }}</td>
                    <td class="!px-4 !py-3 !font-mono !font-bold">
                      <span :class="pt.isAbnormal ? '!text-red-500' : '!text-zinc-900'">{{ pt.value }}</span>
                    </td>
                    <td class="!px-4 !py-3 !font-mono !text-zinc-400">{{ formatReferenceRange(pt) }}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </template>
        </div>
      </div>
    </v-dialog>

    <!-- Delete Result Dialog -->
    <v-dialog v-model="deleteResultDialog" max-width="360" class="backdrop-blur-sm">
      <div class="!bg-white !rounded-2xl !border !border-zinc-200/80 !shadow-2xl !p-6 !text-center">
        <div
          class="!w-11 !h-11 !rounded-xl !bg-red-50 !flex !items-center !justify-center !mx-auto !mb-3.5 !border !border-red-100">
          <Trash2 class="!w-4 !h-4 !text-red-600" />
        </div>
        <h3 class="!text-xs !font-bold !text-zinc-900 !mb-1.5">{{ t('labResults.deleteLabTitle') }}</h3>
        <p class="!text-zinc-400 !text-[11px] !leading-relaxed">{{ t('labResults.deleteLabConfirm') }}</p>

        <div class="!flex !justify-center !gap-2 !mt-5">
          <button
            class="!flex-1 !px-4 !py-2 !bg-zinc-100 hover:!bg-zinc-200 !text-zinc-600 !text-xs !font-semibold !rounded-xl !transition-colors"
            @click="deleteResultDialog = false">{{ $t('common.cancel') }}</button>
          <button
            class="!flex-1 !px-4 !py-2 !bg-red-600 hover:!bg-red-700 !text-white !text-xs !font-semibold !rounded-xl !transition-colors !shadow-sm !flex !items-center !justify-center"
            :disabled="deleting" @click="deleteResult">
            <v-progress-circular v-if="deleting" indeterminate size="12" width="2" color="white" class="!mr-2" />
            <span v-else>{{ t('labResults.deletePermanently') }}</span>
          </button>
        </div>
      </div>
    </v-dialog>

    <HandwritingDialog v-model="handwritingOpen" :label="handwritingLabel" :numeric="handwritingNumeric" @insert="applyHandwriting" />
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import X from '~/components/icons/X.vue'
import Activity from '~/components/icons/Activity.vue'
import Trash2 from '~/components/icons/Trash2.vue'
import HandwritingDialog from '~/components/HandwritingDialog.vue'
import LabReviewPanel from '~/components/lab/LabReviewPanel.vue'
import LabIntelligencePanel from '~/components/lab/LabIntelligencePanel.vue'

const props = defineProps<{ patientId: string }>()

const { t } = useI18n()
const { apiFetch } = useApi()
const { $toast } = useNuxtApp()

const patientId = computed(() => props.patientId)

interface LabResult {
  id: string
  testName?: string | null
  value?: string | number | null
  unit?: string | null
  referenceRangeLow?: string | number | null
  referenceRangeHigh?: string | number | null
  reference_range_low?: string | number | null
  reference_range_high?: string | number | null
  isAbnormal?: boolean | null
  isCritical?: boolean | null
  criticalAcknowledgedAt?: string | null
  performedDate?: string | null
  notes?: string | null
  reviewStatus?: string | null
}

interface ApiResponse<T> {
  success: boolean
  data?: T
  error?: string
}

// ─────────────────────────────────────────────
// Data
// ─────────────────────────────────────────────
const results = ref<LabResult[]>([])
const resultIds = computed(() => results.value.map((result) => result.id))
const loadingResults = ref(false)
const intelligenceRef = ref<{ refresh: () => Promise<void> } | null>(null)

async function refreshIntelligence() {
  await intelligenceRef.value?.refresh()
}

const addDialog = ref(false)
const submitting = ref(false)
const manualFormRef = ref<{ validate: () => Promise<{ valid: boolean }> } | null>(null)
const formDateError = ref('')

const handwritingOpen = ref(false)
const handwritingLabel = ref('')
const handwritingNumeric = ref(false)
const handwritingCallback = ref<((text: string) => void) | null>(null)

function openHandwriting(label: string, numeric: boolean, callback: (text: string) => void) {
  handwritingLabel.value = label
  handwritingNumeric.value = numeric
  handwritingCallback.value = callback
  handwritingOpen.value = true
}

function applyHandwriting(text: string) {
  handwritingCallback.value?.(text)
}

const trendDialog = ref(false)
const trendData = ref<LabResult[]>([])
const trendLoading = ref(false)
const trendTestName = ref('')
const trendUnit = ref('')

const deleteResultDialog = ref(false)
const deleting = ref(false)
const deleteTarget = ref<LabResult | null>(null)

// ─────────────────────────────────────────────
// Labels & Options
// ─────────────────────────────────────────────
const categoryLabels = computed<Record<string, string>>(() => ({
  all: t('labResults.categories.all'),
  hormone: t('labResults.categories.hormone'),
  hematology: t('labResults.categories.hematology'),
  biochemistry: t('labResults.categories.biochemistry'),
  tumor_marker: t('labResults.categories.tumor_marker'),
  microbiology: t('labResults.categories.microbiology'),
  urinalysis: t('labResults.categories.urinalysis'),
  genetics: t('labResults.categories.genetics'),
  genetic: t('labResults.categories.genetics'),
  cytology: t('labResults.categories.cytology'),
  pathology: t('labResults.categories.pathology'),
  molecular: t('labResults.categories.molecular'),
  other: t('labResults.categories.other'),
}))

const categoryOptions = computed(() =>
  Object.entries(categoryLabels.value)
    .filter(([key]) => key !== 'all' && key !== 'genetic')
    .map(([value, label]) => ({ value, label }))
)

const commonTestNames = [
  'FSH', 'LH', 'Estradiol (E2)', 'Progesterone', 'Prolactin', 'AMH', 'TSH',
  'Testosterone', 'DHEA-S', 'SHBG', 'CA-125', 'HE4', 'ROMA', 'AFP', 'CEA',
  'CA 15-3', 'CA 19-9',
]

// ─────────────────────────────────────────────
// Forms
// ─────────────────────────────────────────────
const form = ref({
  category: 'hormone',
  test_name: '',
  value: '',
  unit: '',
  reference_range: '',
  abnormal_flag: false,
  is_critical: false,
  notes: '',
  performed_date: '',
})

// ─────────────────────────────────────────────
// Formatting Helpers
// ─────────────────────────────────────────────
function formatJalaliDate(date: string | null | undefined) {
  if (!date) return '---'
  try {
    return new Intl.DateTimeFormat('fa-IR', { year: 'numeric', month: 'short', day: 'numeric' }).format(new Date(date))
  } catch {
    return '---'
  }
}

function formatShortDate(date: string | null | undefined) {
  if (!date) return ''
  try {
    return new Intl.DateTimeFormat('fa-IR', { month: 'short', day: 'numeric' }).format(new Date(date))
  } catch {
    return ''
  }
}

function formatReferenceRange(row: LabResult): string {
  const low = row.referenceRangeLow ?? row.reference_range_low
  const high = row.referenceRangeHigh ?? row.reference_range_high
  if (low && high) return `${low} - ${high}`
  if (low) return String(low)
  if (high) return String(high)
  return '---'
}

function splitRange(range: string): { low: string | null; high: string | null } {
  const parts = String(range || '').split(/\s*[-–]\s*/)
  return { low: parts[0]?.trim() || null, high: parts[1]?.trim() || null }
}

// ─────────────────────────────────────────────
// Data Fetching
// ─────────────────────────────────────────────
async function fetchResults() {
  if (!patientId.value) return
  loadingResults.value = true
  try {
    const res = await apiFetch<ApiResponse<LabResult[]>>(`/api/lab-results/patient/${patientId.value}`)
    results.value = res.success ? (res.data || []) : []
    if (!res.success) $toast.error(t('labResults.fetchResultsError'))
  } catch {
    results.value = []
    $toast.error(t('labResults.serverError'))
  } finally {
    loadingResults.value = false
  }
}

// ─────────────────────────────────────────────
// Add Dialog
// ─────────────────────────────────────────────
async function acknowledgeResult(result: LabResult) {
  try {
    const res = await apiFetch<ApiResponse<unknown>>(`/api/lab-results/${result.id}/acknowledge`, { method: 'POST' })
    if (res.success) {
      $toast.success(t('labResults.acknowledged'))
      await fetchResults()
      await refreshIntelligence()
    } else {
      $toast.error(res.error || t('labResults.acknowledgeFailed'))
    }
  } catch {
    $toast.error(t('labResults.acknowledgeFailed'))
  }
}

async function reviewPendingResults() {
  try {
    const res = await apiFetch<ApiResponse<{ reviewed: number }>>(
      `/api/lab-results/patient/${patientId.value}/review`,
      { method: 'POST', body: {} },
    )
    if (res.success) {
      $toast.success(t('labResults.aiReviewCompleted'))
      await fetchResults()
      await refreshIntelligence()
    } else {
      $toast.error(res.error || t('labResults.aiReviewError'))
    }
  } catch {
    $toast.error(t('labResults.aiReviewError'))
  }
}

function openAddDialog() {
  resetManualForm()
  formDateError.value = ''
  addDialog.value = true
}

function resetManualForm() {
  form.value = { category: 'hormone', test_name: '', value: '', unit: '', reference_range: '', abnormal_flag: false, is_critical: false, notes: '', performed_date: '' }
}

watch(addDialog, (val) => {
  if (!val) {
    resetManualForm()
    formDateError.value = ''
  }
})

async function submitManualResult() {
  if (!form.value.performed_date) {
    formDateError.value = t('labResults.samplingDateRequired')
    return
  }
  formDateError.value = ''
  const valid = await manualFormRef.value?.validate()
  if (!valid?.valid) return

  submitting.value = true
  try {
    const { low, high } = splitRange(form.value.reference_range)
    const body = {
      patient_id: patientId.value,
      category: form.value.category,
      test_name: form.value.test_name,
      value: form.value.value,
      unit: form.value.unit || null,
      reference_range_low: low,
      reference_range_high: high,
      is_abnormal: form.value.abnormal_flag,
      is_critical: form.value.is_critical,
      notes: form.value.notes || null,
      performed_date: form.value.performed_date,
    }
    const res = await apiFetch<ApiResponse<unknown>>('/api/lab-results', { method: 'POST', body })
    if (res.success) {
      $toast.success(t('labResults.resultSaved'))
      addDialog.value = false
      await fetchResults()
      await refreshIntelligence()
    } else {
      $toast.error(res.error || t('labResults.resultSaveError'))
    }
  } catch (err: unknown) {
    const error = err as { data?: { error?: string } }
    $toast.error(error.data?.error || t('labResults.resultSaveError'))
  } finally {
    submitting.value = false
  }
}

// ─────────────────────────────────────────────
// Trend
// ─────────────────────────────────────────────
async function showTrend(result: LabResult) {
  trendTestName.value = result.testName || ''
  trendUnit.value = result.unit || ''
  trendDialog.value = true
  trendLoading.value = true
  trendData.value = []
  try {
    const res = await apiFetch<ApiResponse<LabResult[]>>(`/api/lab-results/patient/${patientId.value}/trend?testName=${encodeURIComponent(result.testName || '')}`)
    trendData.value = (res.success ? (res.data || []) : []).sort(
      (a, b) => new Date(a.performedDate || 0).getTime() - new Date(b.performedDate || 0).getTime()
    )
    if (!res.success) $toast.error(t('labResults.fetchTrendError'))
  } catch {
    trendData.value = []
    $toast.error(t('labResults.trendFetchError'))
  } finally {
    trendLoading.value = false
  }
}

const trendDataSorted = computed(() => {
  return trendData.value.map((d, i: number) => ({ ...d, index: i }))
})

const margin = { top: 30, right: 20, bottom: 60, left: 50 }
const svgWidth = 620
const svgHeight = 260
const plotWidth = svgWidth - margin.left - margin.right
const plotHeight = svgHeight - margin.top - margin.bottom

function scaleX(index: number) {
  const count = trendDataSorted.value.length
  if (count <= 1) return margin.left + plotWidth / 2
  return margin.left + (index / (count - 1)) * plotWidth
}

function scaleY(value: number) {
  const vals = trendDataSorted.value.map(d => Number(d.value))
  const min = Math.min(...vals, 0)
  const max = Math.max(...vals)
  const padding = (max - min) * 0.15 || 1
  const yMin = min - padding
  const yMax = max + padding
  return margin.top + ((yMax - value) / (yMax - yMin)) * plotHeight
}

const refLow = computed(() => {
  if (trendDataSorted.value.length === 0) return null
  const low = trendDataSorted.value[0].referenceRangeLow
  if (low !== null && low !== undefined && low !== '') return parseFloat(String(low))
  return null
})

const refHigh = computed(() => {
  if (trendDataSorted.value.length === 0) return null
  const high = trendDataSorted.value[0].referenceRangeHigh
  if (high !== null && high !== undefined && high !== '') return parseFloat(String(high))
  return null
})

const yGridLines = computed(() => {
  const vals = trendDataSorted.value.map(d => Number(d.value))
  if (vals.length === 0) return []
  const min = Math.min(...vals, 0)
  const max = Math.max(...vals)
  const padding = (max - min) * 0.15 || 1
  const yMin = min - padding
  const yMax = max + padding
  const steps = 4
  const lines = []
  for (let i = 0; i <= steps; i++) {
    const val = yMin + ((yMax - yMin) * i) / steps
    lines.push({
      y: margin.top + ((yMax - val) / (yMax - yMin)) * plotHeight,
      label: val.toFixed(1),
    })
  }
  return lines
})

const linePoints = computed(() => {
  return trendDataSorted.value
    .map(d => `${scaleX(d.index)},${scaleY(Number(d.value))}`)
    .join(' ')
})

// ─────────────────────────────────────────────
// Delete
// ─────────────────────────────────────────────
function confirmDeleteResult(result: LabResult) {
  deleteTarget.value = result
  deleteResultDialog.value = true
}

async function deleteResult() {
  if (!deleteTarget.value) return
  deleting.value = true
  try {
    const res = await apiFetch<ApiResponse<unknown>>(`/api/lab-results/${deleteTarget.value.id}`, { method: 'DELETE' })
    if (res.success) {
      $toast.success(t('labResults.resultDeleted'))
      deleteResultDialog.value = false
      deleteTarget.value = null
      await fetchResults()
      await refreshIntelligence()
    } else {
      $toast.error(res.error || t('labResults.deleteError'))
    }
  } catch (err: unknown) {
    const error = err as { data?: { error?: string } }
    $toast.error(error.data?.error || t('labResults.labDeleteError'))
  } finally {
    deleting.value = false
  }
}

// ─────────────────────────────────────────────
// Lifecycle
// ─────────────────────────────────────────────
watch(patientId, (newId, oldId) => {
  if (newId && newId !== oldId) fetchResults()
})

if (patientId.value) {
  fetchResults()
}
</script>

<style scoped>
.lab-root {
  min-width: 0;
}

:deep(.custom-picker-input) {
  width: 100% !important;
  height: 40px !important;
  border: 1px solid rgba(228, 228, 231, 0.8) !important;
  border-radius: 12px !important;
  padding: 0 16px !important;
  font-size: 12px !important;
  outline: none !important;
  transition: all 0.2s ease-in-out !important;
  color: #18181b !important;
}

:deep(.custom-picker-input::placeholder) {
  color: #a1a1aa !important;
}

:deep(.custom-picker-input:focus) {
  border-color: #18181b !important;
  box-shadow: 0 0 0 4px rgba(24, 24, 27, 0.05) !important;
}

:deep(.custom-v-input .v-field) {
  border-radius: 12px !important;
  font-size: 12px !important;
}

:deep(.scrollbar-none::-webkit-scrollbar) {
  display: none !important;
}

:deep(.scrollbar-none) {
  -ms-overflow-style: none !important;
  scrollbar-width: none !important;
}
</style>
