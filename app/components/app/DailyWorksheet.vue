<template>
  <section class="dw" :aria-busy="loading || flushing">
    <!-- ── Day picker ─────────────────────────────────────────── -->
    <section class="app-card dw-toolbar" :aria-label="t('dailyReports.sheet.date')">
      <div class="dw-date">
        <button
          type="button"
          class="app-iconbtn"
          :aria-label="t('dailyReports.sheet.previousDay')"
          :disabled="loading"
          @click="moveDate(-1)"
        >
          <Icon name="lucide:chevron-right" size="18" />
        </button>

        <div class="dw-date__body">
          <span>{{ t('dailyReports.sheet.date') }}</span>
          <strong>{{ headingDate }}</strong>
        </div>

        <button
          type="button"
          class="app-iconbtn"
          :aria-label="t('dailyReports.sheet.nextDay')"
          :disabled="loading"
          @click="moveDate(1)"
        >
          <Icon name="lucide:chevron-left" size="18" />
        </button>
      </div>

      <div class="dw-date__actions">
        <label class="dw-picker">
          <Icon name="lucide:calendar-days" size="16" />
          <input
            type="date"
            :value="selectedDate"
            min="0001-01-01"
            max="9999-12-31"
            :aria-label="t('dailyReports.sheet.date')"
            :disabled="loading"
            @change="pickDate"
          >
        </label>
        <button
          type="button"
          class="app-chip"
          :disabled="selectedDate === todayStr"
          @click="goToday"
        >
          {{ t('dailyReports.sheet.today') }}
        </button>
      </div>
    </section>

    <!-- ── Connection / sync state ────────────────────────────── -->
    <div v-if="!isOnline" class="dw-banner dw-banner--amber" role="status">
      <Icon name="lucide:wifi-off" size="18" />
      <span class="dw-banner__body">
        <b>{{ t('dailyReports.sheet.pwaOfflineTitle') }}</b>
        <span class="dw-banner__hint">{{ t('dailyReports.sheet.pwaOfflineHint') }}</span>
      </span>
    </div>

    <div v-if="pendingCount" class="dw-banner dw-banner--indigo" role="status">
      <Icon name="lucide:cloud-upload" size="18" />
      <span class="dw-banner__body">
        <b>{{ t('dailyReports.sheet.pwaPending', { count: pn(pendingCount) }) }}</b>
        <span class="dw-banner__hint">{{ t('dailyReports.sheet.pwaPendingHint') }}</span>
      </span>
      <button
        type="button"
        class="app-btn dw-banner__btn"
        :disabled="flushing || !isOnline"
        @click="syncNow"
      >
        <Icon name="lucide:refresh-cw" size="14" :class="{ 'dw-spin': flushing }" />
        {{ t(flushing ? 'dailyReports.sheet.pwaSyncing' : 'dailyReports.sheet.pwaSyncNow') }}
      </button>
    </div>

    <div v-if="usingCache && isOnline" class="dw-banner dw-banner--neutral" role="status">
      <Icon name="lucide:cloud-off" size="17" />
      <span class="dw-banner__body">{{ t('dailyReports.sheet.pwaUsingCache') }}</span>
    </div>

    <!-- ── Day totals ─────────────────────────────────────────── -->
    <section class="dw-summary" aria-live="polite">
      <article class="app-card dw-stat dw-stat--total">
        <span>{{ t('dailyReports.sheet.total') }}</span>
        <strong dir="auto">{{ moneyFromCents(totals.total, true) }}</strong>
      </article>

      <article v-for="field in amountFields" :key="field" class="app-card dw-stat">
        <span>{{ amountLabel(field) }}</span>
        <strong>{{ moneyFromCents(totals[field]) }}</strong>
      </article>

      <article class="app-card dw-stat dw-stat--count">
        <span>{{ t('dailyReports.sheet.rows') }}</span>
        <strong>{{ pn(rows.length) }}</strong>
      </article>
    </section>

    <!-- ── States ─────────────────────────────────────────────── -->
    <div v-if="loading" class="dw-skel" role="status" aria-live="polite">
      <div v-for="n in 3" :key="n" class="app-skel dw-skel__row" />
    </div>

    <section v-else-if="loadError" class="app-card dw-state" role="alert">
      <span class="app-empty__icon"><Icon name="lucide:cloud-off" size="24" /></span>
      <h2>{{ t('dailyReports.sheet.loadError') }}</h2>
      <button type="button" class="app-btn app-btn--ghost" @click="load">
        <Icon name="lucide:rotate-cw" size="16" />
        {{ t('dailyReports.sheet.retry') }}
      </button>
    </section>

    <section v-else-if="!rows.length" class="app-card dw-state">
      <span class="app-empty__icon"><Icon name="lucide:clipboard-list" size="24" /></span>
      <h2>{{ t('dailyReports.sheet.pwaEmptyTitle') }}</h2>
      <p>{{ t('dailyReports.sheet.pwaEmptyBody') }}</p>
      <button type="button" class="app-btn app-btn--primary" @click="openEditor()">
        <Icon name="lucide:plus" size="17" />
        {{ t('dailyReports.sheet.pwaEmptyAction') }}
      </button>
    </section>

    <!-- ── Patient rows ───────────────────────────────────────── -->
    <ul v-else class="dw-list">
      <li v-for="row in rows" :key="row.id" class="app-card dw-row">
        <div class="dw-row__head">
          <span class="app-avatar dw-avatar">{{ patientInitials(rowIdentity(row)) }}</span>

          <div class="dw-row__body">
            <p class="dw-row__title">{{ patientName(row) }}</p>
            <div class="dw-row__meta">
              <span class="app-pill app-pill--teal">{{ row.visitType }}</span>
              <span class="app-pill app-pill--neutral">{{ categoryLabel(row.category) }}</span>
              <span v-if="row.pending" class="app-pill app-pill--amber">
                <Icon name="lucide:cloud-upload" size="11" />
                {{ t('dailyReports.sheet.pwaPendingBadge') }}
              </span>
            </div>
            <p v-if="patientMeta(row)" class="dw-row__patient">{{ patientMeta(row) }}</p>
          </div>

          <button
            type="button"
            class="app-iconbtn dw-delete"
            :aria-label="`${t('dailyReports.sheet.remove')} ${patientName(row)}`"
            @click="askDelete(row)"
          >
            <Icon name="lucide:trash-2" size="17" />
          </button>
        </div>

        <div class="dw-row__amounts">
          <div v-for="field in amountFields" :key="field" class="dw-amount">
            <span>{{ amountLabel(field) }}</span>
            <b>{{ moneyFromCents(cents(row[field])) }}</b>
          </div>
        </div>

        <div class="dw-row__foot">
          <div class="dw-row__total">
            <span>{{ t('dailyReports.sheet.total') }}</span>
            <strong>{{ moneyFromCents(rowTotal(row), true) }}</strong>
          </div>
          <button type="button" class="app-btn app-btn--ghost dw-edit" @click="openEditor(row)">
            <Icon name="lucide:pencil" size="15" />
            {{ t('dailyReports.sheet.pwaEdit') }}
          </button>
        </div>
      </li>
    </ul>

    <!-- ── Sticky add button ──────────────────────────────────── -->
    <div v-if="rows.length && !loading && !loadError" class="dw-fab">
      <button type="button" class="app-btn app-btn--primary" @click="openEditor()">
        <Icon name="lucide:plus" size="18" />
        {{ t('dailyReports.sheet.pwaAddPatient') }}
      </button>
    </div>

    <!-- ── Entry editor ───────────────────────────────────────── -->
    <UiDialog
      v-model="editorModel"
      :title="editingRow ? t('dailyReports.sheet.pwaEditEntry') : t('dailyReports.sheet.pwaNewEntry')"
      size="md"
    >
      <div class="dw-editor">
        <p class="dw-editor__sub">{{ t('dailyReports.sheet.pwaEntrySub') }}</p>

        <div v-if="draftPatient" class="dw-selected">
          <span class="app-avatar dw-avatar">{{ patientInitials(draftPatient) }}</span>
          <span class="dw-selected__body">
            <strong>{{ patientLabel(draftPatient) }}</strong>
            <small>{{ patientMetaFromOption(draftPatient) || t('dailyReports.sheet.patient') }}</small>
          </span>
          <button type="button" class="app-chip" @click="clearPatient">
            {{ t('dailyReports.sheet.pwaChangePatient') }}
          </button>
        </div>

        <template v-else>
          <AppField :label="t('dailyReports.sheet.patient')" required>
            <div class="app-search">
              <Icon class="app-search__icon" name="lucide:search" size="17" />
              <input
                ref="searchInput"
                v-model="patientQuery"
                class="app-input"
                type="search"
                inputmode="search"
                autocomplete="off"
                :placeholder="t('dailyReports.sheet.pwaSearchPatient')"
                :aria-label="t('dailyReports.sheet.pwaSearchPatient')"
              >
            </div>
          </AppField>

          <div class="dw-results" role="listbox" :aria-label="t('dailyReports.sheet.patient')">
            <button
              v-for="patient in filteredPatients"
              :key="patient.id"
              type="button"
              role="option"
              class="dw-patient"
              @click="selectPatient(patient)"
            >
              <span class="app-avatar dw-avatar">{{ patientInitials(patient) }}</span>
              <span class="dw-patient__body">
                <strong>{{ patientLabel(patient) }}</strong>
                <small>{{ patientMetaFromOption(patient) || t('dailyReports.sheet.patient') }}</small>
              </span>
              <Icon name="lucide:plus" size="16" class="app-muted" />
            </button>

            <p v-if="searching" class="dw-hint" role="status">{{ t('dailyReports.sheet.pwaSearching') }}</p>
            <p v-else-if="!filteredPatients.length" class="dw-hint">{{ t('dailyReports.sheet.pwaNoPatient') }}</p>
          </div>

          <button
            type="button"
            class="app-btn app-btn--ghost"
            :disabled="!isOnline"
            @click="openQuickPatient"
          >
            <Icon name="lucide:user-plus" size="16" />
            {{ t('dailyReports.sheet.pwaNewPatient') }}
          </button>
          <p v-if="!isOnline" class="dw-hint dw-hint--warn">{{ t('dailyReports.sheet.pwaNewPatientOffline') }}</p>

          <div v-if="showQuickPatient" class="dw-quick">
            <div class="dw-quick__grid">
              <AppField :label="t('dailyReports.sheet.pwaFirstName')" required>
                <input
                  v-model="quickForm.firstName"
                  class="app-input"
                  type="text"
                  autocomplete="off"
                  :aria-label="t('dailyReports.sheet.pwaFirstName')"
                >
              </AppField>
              <AppField :label="t('dailyReports.sheet.pwaLastName')" required>
                <input
                  v-model="quickForm.lastName"
                  class="app-input"
                  type="text"
                  autocomplete="off"
                  :aria-label="t('dailyReports.sheet.pwaLastName')"
                >
              </AppField>
              <AppField :label="t('dailyReports.sheet.pwaPhone')">
                <input
                  v-model="quickForm.phone"
                  class="app-input"
                  type="tel"
                  inputmode="tel"
                  dir="ltr"
                  placeholder="09XXXXXXXXX"
                  :aria-label="t('dailyReports.sheet.pwaPhone')"
                >
              </AppField>
              <AppField :label="t('dailyReports.sheet.pwaNationalId')">
                <input
                  v-model="quickForm.nationalId"
                  class="app-input"
                  type="text"
                  inputmode="numeric"
                  dir="ltr"
                  :aria-label="t('dailyReports.sheet.pwaNationalId')"
                >
              </AppField>
            </div>

            <p v-if="quickError" class="dw-error" role="alert">{{ quickError }}</p>
            <p v-else-if="quickHint" class="dw-hint dw-hint--warn">{{ quickHint }}</p>

            <div class="dw-quick__actions">
              <button type="button" class="app-btn app-btn--ghost" :disabled="quickSaving" @click="showQuickPatient = false">
                {{ t('dailyReports.sheet.pwaCancel') }}
              </button>
              <button
                type="button"
                class="app-btn app-btn--primary"
                :disabled="!quickValid || quickSaving"
                @click="submitQuickPatient"
              >
                <Icon
                  :name="quickSaving ? 'lucide:loader-2' : 'lucide:user-plus'"
                  size="16"
                  :class="{ 'dw-spin': quickSaving }"
                />
                {{ t(quickSaving ? 'dailyReports.sheet.pwaCreatingPatient' : 'dailyReports.sheet.pwaCreatePatient') }}
              </button>
            </div>
          </div>
        </template>

        <div class="dw-fields">
          <AppField :label="t('dailyReports.sheet.visitType')" required>
            <select v-model="draft.visitType" class="app-input">
              <option value="" disabled>{{ t('dailyReports.sheet.pwaSelectVisitType') }}</option>
              <option v-if="draft.visitType && !visitNames.includes(draft.visitType)" :value="draft.visitType">
                {{ draft.visitType }}
              </option>
              <option v-for="name in visitNames" :key="name" :value="name">{{ name }}</option>
            </select>
          </AppField>

          <AppField :label="t('dailyReports.sheet.category')">
            <select v-model="draft.category" class="app-input">
              <option v-for="category in categories" :key="category" :value="category">
                {{ categoryLabel(category) }}
              </option>
            </select>
          </AppField>
        </div>

        <div class="dw-amount-grid">
          <AppField
            v-for="field in amountFields"
            :key="field"
            :label="`${amountLabel(field)} (${t('dailyReports.sheet.currency')})`"
          >
            <input
              v-model="draft[field]"
              class="app-input dw-amount-input"
              type="text"
              inputmode="decimal"
              dir="ltr"
              autocomplete="off"
              placeholder="0.00"
              :aria-label="amountLabel(field)"
              :aria-invalid="cents(draft[field]) === null"
            >
          </AppField>
        </div>

        <p v-if="!draftAmountsValid" class="dw-hint dw-hint--warn">{{ t('dailyReports.sheet.pwaAmountInvalid') }}</p>

        <div class="dw-editor-total">
          <span>{{ t('dailyReports.sheet.pwaRowTotal') }}</span>
          <strong>{{ moneyFromCents(draftTotal, true) }}</strong>
        </div>

        <p v-if="formError" class="dw-error" role="alert">{{ formError }}</p>
      </div>

      <template #footer>
        <button type="button" class="app-btn app-btn--ghost" :disabled="saving" @click="closeEditor">
          {{ t('dailyReports.sheet.pwaCancel') }}
        </button>
        <button type="button" class="app-btn app-btn--primary" :disabled="!canSaveEntry" @click="submitEntry">
          <Icon
            :name="saving ? 'lucide:loader-2' : 'lucide:check'"
            size="16"
            :class="{ 'dw-spin': saving }"
          />
          {{ t('dailyReports.sheet.saveRow') }}
        </button>
      </template>
    </UiDialog>

    <!-- ── Delete confirmation ────────────────────────────────── -->
    <UiDialog v-model="deleteOpen" :title="t('dailyReports.sheet.pwaDeleteTitle')" size="sm">
      <p class="dw-confirm">
        {{ t('dailyReports.sheet.pwaDeleteBody', { name: deleteTarget ? patientName(deleteTarget) : '' }) }}
      </p>
      <template #footer>
        <button type="button" class="app-btn app-btn--ghost" :disabled="deleting" @click="deleteOpen = false">
          {{ t('dailyReports.sheet.pwaCancel') }}
        </button>
        <button type="button" class="app-btn app-btn--danger" :disabled="deleting" @click="confirmDelete">
          <Icon
            :name="deleting ? 'lucide:loader-2' : 'lucide:trash-2'"
            size="16"
            :class="{ 'dw-spin': deleting }"
          />
          {{ t('dailyReports.sheet.pwaDelete') }}
        </button>
      </template>
    </UiDialog>
  </section>
</template>

<script setup lang="ts">
import {
  DAILY_REPORT_SHEET_CATEGORIES,
  type DailyReportSheetCategory,
  type DailyReportSheetRow,
  type DailyReportSheetRowPayload,
  type DailyReportVisitType,
  type PatientOption,
} from '~/types/report'

type WorksheetRow = DailyReportSheetRow & { pending?: boolean }
type AmountField = 'bankAmount' | 'posAmount' | 'cashAmount'

const props = defineProps<{
  patients: PatientOption[]
  visitTypes: DailyReportVisitType[]
}>()

const { t } = useI18n()
const { pn } = useLang()
const { formatPrice, formatPriceDetail, formatJalaliLong, toDateStr } = useFormatting()
const { $toast } = useNuxtApp()
const { emit } = useEventBus()
const {
  isOnline,
  pendingCount,
  flushing,
  loadDay,
  saveRow,
  deleteRow,
  flush,
  buzz,
  normalizeDigits,
  searchPatients,
  registerPatient,
} = useDailyWorksheetPwa()

const amountFields: AmountField[] = ['bankAmount', 'posAmount', 'cashAmount']
const categories = DAILY_REPORT_SHEET_CATEGORIES

const selectedDate = ref(toDateStr(new Date()))
const rows = ref<WorksheetRow[]>([])
const loading = ref(true)
const loadError = ref(false)
const usingCache = ref(false)

const editorOpen = ref(false)
const editingRow = ref<WorksheetRow | null>(null)
const saving = ref(false)
const formError = ref('')

const draft = reactive({
  patientId: '',
  visitType: '',
  category: 'visit' as DailyReportSheetCategory,
  bankAmount: '',
  posAmount: '',
  cashAmount: '',
})
const draftPatient = ref<PatientOption | null>(null)

const patientQuery = ref('')
const searchResults = ref<PatientOption[]>([])
const searching = ref(false)
const searchInput = ref<HTMLInputElement | null>(null)

const showQuickPatient = ref(false)
const quickSaving = ref(false)
const quickError = ref('')
const quickForm = reactive({
  firstName: '',
  lastName: '',
  phone: '',
  nationalId: '',
})

const deleteOpen = ref(false)
const deleteTarget = ref<WorksheetRow | null>(null)
const deleting = ref(false)

const todayStr = toDateStr(new Date())
const headingDate = computed(() => formatJalaliLong(new Date(`${selectedDate.value}T12:00:00`)))

const visitNames = computed(() =>
  [...new Set(
    props.visitTypes
      .filter((type) => type.isActive && !type.isDeleted)
      .map((type) => type.name),
  )],
)

const patientIndex = computed(() => {
  const map = new Map<string, PatientOption>()
  for (const patient of props.patients) map.set(patient.id, patient)
  for (const patient of searchResults.value) map.set(patient.id, patient)
  if (draftPatient.value) map.set(draftPatient.value.id, draftPatient.value)
  return map
})

const filteredPatients = computed(() => {
  const query = normalizeDigits(patientQuery.value).trim().toLowerCase()
  const all = [...patientIndex.value.values()]
  if (!query) return all.slice(0, 12)

  return all
    .filter((patient) => {
      const haystack = normalizeDigits([
        patient.firstName,
        patient.lastName,
        patient.nationalId,
        patient.phone ?? '',
      ].join(' ')).toLowerCase()
      return haystack.includes(query)
    })
    .slice(0, 20)
})

const totals = computed(() => {
  const sums = { bankAmount: 0, posAmount: 0, cashAmount: 0, total: 0 }
  for (const row of rows.value) {
    for (const field of amountFields) {
      const value = cents(row[field])
      if (value !== null) sums[field] += value
    }
  }
  sums.total = sums.bankAmount + sums.posAmount + sums.cashAmount
  return sums
})

const draftAmounts = computed(() => amountFields.map((field) => cents(draft[field])))
const draftAmountsValid = computed(() => draftAmounts.value.every((value) => value !== null))
const draftTotal = computed(() => {
  if (!draftAmountsValid.value) return null
  return draftAmounts.value.reduce<number>((sum, value) => sum + (value ?? 0), 0)
})
const canSaveEntry = computed(() =>
  !saving.value
  && !!draft.patientId
  && !!draftPatient.value
  && !!draft.visitType.trim()
  && draft.visitType.trim().length <= 100
  && categories.includes(draft.category)
  && draftAmountsValid.value,
)

const draftDirty = computed(() => {
  const row = editingRow.value
  if (!row) {
    return !!draft.patientId
      || !!draft.visitType.trim()
      || amountFields.some((field) => !!draft[field].trim())
  }
  return draft.patientId !== row.patientId
    || draft.visitType !== row.visitType
    || draft.category !== row.category
    || draft.bankAmount !== row.bankAmount
    || draft.posAmount !== row.posAmount
    || draft.cashAmount !== row.cashAmount
})

const quickValid = computed(() => {
  const firstName = quickForm.firstName.trim()
  const lastName = quickForm.lastName.trim()
  const phone = digitsOnly(quickForm.phone)
  return firstName.length >= 2
    && lastName.length >= 2
    && (!phone || /^09\d{9}$/.test(phone))
})

const quickHint = computed(() => {
  const firstName = quickForm.firstName.trim()
  const lastName = quickForm.lastName.trim()
  const phone = digitsOnly(quickForm.phone)
  if ((firstName && firstName.length < 2) || (lastName && lastName.length < 2)) {
    return t('dailyReports.sheet.pwaRequired')
  }
  if (phone && !/^09\d{9}$/.test(phone)) return t('dailyReports.sheet.pwaInvalidPhone')
  return ''
})

/** Routes dialog closes through the discard confirmation instead of the raw v-model. */
const editorModel = computed({
  get: () => editorOpen.value,
  set: (value: boolean) => {
    if (value) editorOpen.value = true
    else closeEditor()
  },
})

// ── Amount helpers ─────────────────────────────────────────────

/** Persian/Arabic digits are normalized first, then non-digits are dropped. */
function digitsOnly(value: string): string {
  return normalizeDigits(value).replace(/\D/g, '')
}

/** Never sum floating-point currency. An empty payment cell explicitly means zero. */
function cents(value: string): number | null {
  const normalized = normalizeDigits(value).trim()
  if (!normalized) return 0
  if (!/^\d{1,10}(\.\d{1,2})?$/.test(normalized)) return null
  const [whole = '0', fraction = ''] = normalized.split('.')
  const result = Number(whole) * 100 + Number(fraction.padEnd(2, '0'))
  return result <= 999999999999 ? result : null
}

function moneyFromCents(value: number | null, withUnit = false): string {
  if (value === null) return '—'
  const amount = value / 100
  return withUnit ? formatPrice(amount) : formatPriceDetail(amount).digits
}

function rowTotal(row: WorksheetRow): number | null {
  const values = amountFields.map((field) => cents(row[field]))
  return values.some((value) => value === null)
    ? null
    : values.reduce<number>((sum, value) => sum + (value ?? 0), 0)
}

function amountLabel(field: AmountField): string {
  return t(`dailyReports.sheet.${field === 'bankAmount' ? 'bank' : field === 'posAmount' ? 'pos' : 'cash'}`)
}

function categoryLabel(category: DailyReportSheetCategory): string {
  return t(`dailyReports.sheet.categories.${category}`)
}

// ── Identity helpers ───────────────────────────────────────────

function patientLabel(patient: { firstName?: string | null; lastName?: string | null }): string {
  return [patient.firstName, patient.lastName].filter(Boolean).join(' ') || t('dailyReports.sheet.patient')
}

function patientInitials(patient: { firstName?: string | null; lastName?: string | null }): string {
  return `${patient.firstName?.[0] || ''}${patient.lastName?.[0] || ''}` || '؟'
}

function patientMetaFromOption(patient: PatientOption): string {
  return [patient.phone, patient.nationalId].filter(Boolean).join(' · ')
}

function rowIdentity(row: WorksheetRow): { firstName?: string | null; lastName?: string | null } {
  return patientIndex.value.get(row.patientId) ?? row.patient ?? {}
}

function patientName(row: WorksheetRow): string {
  const patient = patientIndex.value.get(row.patientId)
  if (patient) return patientLabel(patient)
  if (row.patient) return patientLabel(row.patient)
  return t('dailyReports.sheet.patient')
}

function patientMeta(row: WorksheetRow): string {
  const patient = patientIndex.value.get(row.patientId)
  if (!patient) return row.patient?.nationalId ?? ''
  return patientMetaFromOption(patient)
}

function patientFromRow(row: WorksheetRow): PatientOption | null {
  if (!row.patient) return null
  return {
    id: row.patientId,
    firstName: row.patient.firstName ?? '',
    lastName: row.patient.lastName ?? '',
    nationalId: row.patient.nationalId ?? '',
    phone: null,
    birthDate: null,
    insuranceCode: null,
    insuranceType: null,
    maritalStatus: null,
    createdAt: '',
  }
}

// ── Loading ────────────────────────────────────────────────────

async function load() {
  loading.value = true
  loadError.value = false
  usingCache.value = false
  try {
    const day = await loadDay(selectedDate.value)
    rows.value = day.rows
    usingCache.value = day.fromCache
  } catch {
    loadError.value = true
    rows.value = []
    usingCache.value = false
  } finally {
    loading.value = false
  }
}

async function changeDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || value.startsWith('0000-')) return
  const parsed = new Date(`${value}T12:00:00`)
  if (Number.isNaN(parsed.getTime()) || toDateStr(parsed) !== value) return
  if (value === selectedDate.value) return

  selectedDate.value = value
  rows.value = []
  await load()
}

function pickDate(event: Event) {
  const input = event.target as HTMLInputElement
  const value = input.value
  // Restore immediately: a cancelled confirmation must also restore the native picker.
  input.value = selectedDate.value
  void changeDate(value)
}

function moveDate(offset: number) {
  const date = new Date(`${selectedDate.value}T12:00:00`)
  date.setDate(date.getDate() + offset)
  void changeDate(toDateStr(date))
}

function goToday() {
  void changeDate(todayStr)
}

// ── Patient picking ────────────────────────────────────────────

let searchTimer: ReturnType<typeof setTimeout> | undefined

watch(patientQuery, (value) => {
  clearTimeout(searchTimer)
  const query = value.trim()
  if (query.length < 2) {
    searchResults.value = []
    searching.value = false
    return
  }

  searchTimer = setTimeout(async () => {
    if (!isOnline.value) return
    searching.value = true
    try {
      searchResults.value = await searchPatients(query)
    } catch {
      searchResults.value = []
    } finally {
      searching.value = false
    }
  }, 320)
})

onBeforeUnmount(() => clearTimeout(searchTimer))

function selectPatient(patient: PatientOption) {
  draftPatient.value = patient
  draft.patientId = patient.id
  patientQuery.value = ''
  searchResults.value = []
  showQuickPatient.value = false
  quickError.value = ''
  formError.value = ''
}

function clearPatient() {
  draftPatient.value = null
  draft.patientId = ''
  nextTick(() => searchInput.value?.focus())
}

// ── Editor ─────────────────────────────────────────────────────

function resetDraft() {
  draft.patientId = ''
  draft.visitType = ''
  draft.category = 'visit'
  draft.bankAmount = ''
  draft.posAmount = ''
  draft.cashAmount = ''
  draftPatient.value = null
  patientQuery.value = ''
  searchResults.value = []
  showQuickPatient.value = false
  quickError.value = ''
  quickForm.firstName = ''
  quickForm.lastName = ''
  quickForm.phone = ''
  quickForm.nationalId = ''
}

function openEditor(row?: WorksheetRow) {
  editingRow.value = row ?? null
  formError.value = ''

  if (row) {
    draft.patientId = row.patientId
    draft.visitType = row.visitType
    draft.category = row.category
    draft.bankAmount = row.bankAmount
    draft.posAmount = row.posAmount
    draft.cashAmount = row.cashAmount
    draftPatient.value = patientIndex.value.get(row.patientId) ?? patientFromRow(row)
    patientQuery.value = ''
    searchResults.value = []
    showQuickPatient.value = false
  } else {
    resetDraft()
  }

  editorOpen.value = true
  nextTick(() => {
    if (!draftPatient.value) searchInput.value?.focus()
  })
}

function closeEditor() {
  if (saving.value) return
  if (draftDirty.value && !window.confirm(t('dailyReports.sheet.pwaUnsavedEditor'))) return
  editorOpen.value = false
}

async function submitEntry() {
  if (!canSaveEntry.value || !draftPatient.value) return

  const amounts = draftAmounts.value
  if (amounts.some((value) => value === null)) return

  const id = editingRow.value?.id ?? crypto.randomUUID()
  const payload: DailyReportSheetRowPayload = {
    reportDate: selectedDate.value,
    patientId: draft.patientId,
    visitType: draft.visitType.trim(),
    category: draft.category,
    bankAmount: (amounts[0] ?? 0) / 100,
    posAmount: (amounts[1] ?? 0) / 100,
    cashAmount: (amounts[2] ?? 0) / 100,
  }

  saving.value = true
  formError.value = ''
  try {
    const result = await saveRow(id, payload, draftPatient.value)
    editorOpen.value = false
    buzz()
    $toast.success(t(result.queued
      ? 'dailyReports.sheet.pwaEntryQueued'
      : 'dailyReports.sheet.pwaEntrySaved'))
    await load()
  } catch {
    formError.value = t('dailyReports.sheet.pwaEntrySaveError')
  } finally {
    saving.value = false
  }
}

// ── Quick patient registration ─────────────────────────────────

function openQuickPatient() {
  if (!isOnline.value) {
    $toast.error(t('dailyReports.sheet.pwaNewPatientOffline'))
    return
  }

  const query = patientQuery.value.trim()
  const parts = query.split(/\s+/).filter(Boolean)
  const looksLikeName = (value: string) => !!value && !/\d/.test(value)

  quickForm.firstName = looksLikeName(parts[0] ?? '') ? parts[0]! : ''
  const rest = parts.slice(1).join(' ')
  quickForm.lastName = looksLikeName(rest) ? rest : ''
  quickForm.phone = ''
  quickForm.nationalId = ''
  quickError.value = ''
  showQuickPatient.value = true
}

async function submitQuickPatient() {
  if (!quickValid.value || quickSaving.value) return

  quickSaving.value = true
  quickError.value = ''
  try {
    const phone = digitsOnly(quickForm.phone)
    const nationalId = digitsOnly(quickForm.nationalId)
    const patient = await registerPatient({
      firstName: quickForm.firstName.trim(),
      lastName: quickForm.lastName.trim(),
      phone: phone || undefined,
      nationalId: nationalId || undefined,
    })

    emit('patient:changed')
    selectPatient(patient)
    $toast.success(t('dailyReports.sheet.pwaPatientCreated'))
  } catch {
    quickError.value = t('dailyReports.sheet.pwaPatientCreateError')
  } finally {
    quickSaving.value = false
  }
}

// ── Delete ─────────────────────────────────────────────────────

function askDelete(row: WorksheetRow) {
  deleteTarget.value = row
  deleteOpen.value = true
}

async function confirmDelete() {
  if (!deleteTarget.value || deleting.value) return

  const row = deleteTarget.value
  deleting.value = true
  try {
    const result = await deleteRow(selectedDate.value, row)
    deleteOpen.value = false
    $toast.success(t(result.queued
      ? 'dailyReports.sheet.pwaDeleteQueued'
      : 'dailyReports.sheet.pwaDeleteDone'))
    await load()
  } catch {
    $toast.error(t('dailyReports.sheet.pwaDeleteError'))
  } finally {
    deleting.value = false
    deleteTarget.value = null
  }
}

// ── Sync ───────────────────────────────────────────────────────

async function syncNow() {
  if (!isOnline.value || flushing.value) return
  await flush()
  await load()
}

// ── Lifecycle ──────────────────────────────────────────────────

onMounted(() => {
  void load()
})

// Reconnect: show the cached day immediately, then refresh once the queue drains.
watch(isOnline, (online) => {
  if (online) void load()
})
watch(flushing, (value, previous) => {
  if (previous && !value) void load()
})
</script>

<style scoped>
.dw {
  display: flex;
  flex-direction: column;
  gap: 14px;
  min-width: 0;
}

/* ── Toolbar ───────────────────────────────────── */

.dw-toolbar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px;
  padding: 12px 14px;
}

.dw-date {
  display: flex;
  flex: 1 1 auto;
  align-items: center;
  gap: 8px;
  min-width: 0;
}

.dw-date__body {
  flex: 1 1 auto;
  min-width: 0;
  text-align: center;
}

.dw-date__body span {
  display: block;
  font-size: 11px;
  color: var(--app-muted);
}

.dw-date__body strong {
  display: block;
  font-size: 14px;
  font-weight: 700;
  color: var(--app-text);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.dw-date__actions {
  display: flex;
  flex: 0 0 auto;
  align-items: center;
  gap: 8px;
}

.dw-picker {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 8px 10px;
  border-radius: 12px;
  border: 1px solid var(--app-border);
  background: var(--app-surface);
  color: var(--app-text-2);
  cursor: pointer;
}

.dw-picker input {
  width: 8.6rem;
  min-width: 0;
  padding: 0;
  border: none;
  outline: none;
  background: transparent;
  color: var(--app-text);
  font: inherit;
  font-size: 12px;
  direction: ltr;
  color-scheme: light dark;
}

.dw-picker input::-webkit-calendar-picker-indicator {
  opacity: 0.65;
  cursor: pointer;
}

/* ── Banners ───────────────────────────────────── */

.dw-banner {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 11px 13px;
  border-radius: 14px;
  font-size: 12.5px;
  font-weight: 700;
}

.dw-banner--amber { background: var(--app-amber-soft); color: var(--app-amber); }
.dw-banner--indigo { background: var(--app-indigo-soft); color: var(--app-indigo); }
.dw-banner--neutral { background: var(--app-surface-2); color: var(--app-text-2); font-weight: 600; }

.dw-banner__body {
  flex: 1 1 auto;
  min-width: 0;
}

.dw-banner__hint {
  display: block;
  margin-top: 2px;
  font-size: 11.5px;
  font-weight: 500;
  opacity: 0.9;
}

.dw-banner__btn {
  flex: 0 0 auto;
  width: auto;
  padding: 7px 10px;
  border: none;
  background: rgba(255, 255, 255, 0.55);
  color: inherit;
  font-size: 12px;
}

.dark .dw-banner__btn {
  background: rgba(0, 0, 0, 0.22);
}

/* ── Summary ───────────────────────────────────── */

.dw-summary {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
}

.dw-stat {
  display: flex;
  flex-direction: column;
  gap: 3px;
  padding: 12px 14px;
  min-width: 0;
}

.dw-stat > span {
  font-size: 11.5px;
  font-weight: 600;
  color: var(--app-muted);
}

.dw-stat strong {
  font-size: 15px;
  font-weight: 800;
  color: var(--app-text);
  font-variant-numeric: tabular-nums;
  overflow-wrap: anywhere;
}

.dw-stat small {
  font-size: 11.5px;
  color: var(--app-muted);
}

.dw-stat--total {
  grid-column: 1 / -1;
  background: linear-gradient(135deg, var(--app-brand-deep), var(--app-brand));
  border-color: transparent;
}

.dw-stat--total > span,
.dw-stat--total small {
  color: rgba(255, 255, 255, 0.82);
}

.dw-stat--total strong {
  color: #fff;
  font-size: 22px;
  letter-spacing: -0.02em;
}

.dw-stat--count strong {
  font-size: 18px;
}

@media (min-width: 640px) {
  .dw-summary {
    grid-template-columns: 1.5fr repeat(4, minmax(0, 1fr));
  }

  .dw-stat--total {
    grid-column: auto;
  }
}

/* ── Loading / states ──────────────────────────── */

.dw-skel {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.dw-skel__row {
  height: 126px;
}

.dw-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;
  padding: 38px 20px;
  text-align: center;
}

.dw-state h2 {
  font-size: 15px;
  font-weight: 700;
  color: var(--app-text);
}

.dw-state p {
  max-width: 30rem;
  font-size: 12.5px;
  line-height: 1.75;
  color: var(--app-muted);
}

.dw-state .app-btn {
  width: auto;
  margin-top: 4px;
}

/* ── Rows ──────────────────────────────────────── */

.dw-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.dw-row {
  display: flex;
  flex-direction: column;
  gap: 11px;
  padding: 13px 14px;
}

.dw-row__head {
  display: flex;
  align-items: flex-start;
  gap: 10px;
}

.dw-avatar {
  width: 40px;
  height: 40px;
  font-size: 14px;
}

.dw-row__body {
  flex: 1 1 auto;
  min-width: 0;
}

.dw-row__title {
  font-size: 14.5px;
  font-weight: 700;
  color: var(--app-text);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.dw-row__meta {
  display: flex;
  flex-wrap: wrap;
  gap: 5px;
  margin-top: 5px;
}

.dw-row__patient {
  margin-top: 4px;
  font-size: 11.5px;
  color: var(--app-muted);
}

.dw-delete {
  flex: 0 0 auto;
  color: var(--app-expense);
  border-color: transparent;
  background: var(--app-rose-soft);
}

.dw-row__amounts {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 7px;
}

.dw-amount {
  min-width: 0;
  padding: 7px 9px;
  border-radius: 10px;
  background: var(--app-surface-2);
}

.dw-amount span {
  display: block;
  font-size: 10.5px;
  color: var(--app-muted);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.dw-amount b {
  display: block;
  margin-top: 2px;
  font-size: 12.5px;
  font-weight: 700;
  color: var(--app-text);
  font-variant-numeric: tabular-nums;
  overflow: hidden;
  text-overflow: ellipsis;
}

.dw-row__foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}

.dw-row__total {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}

.dw-row__total span {
  font-size: 11px;
  color: var(--app-muted);
}

.dw-row__total strong {
  font-size: 16px;
  font-weight: 800;
  color: var(--app-text);
  font-variant-numeric: tabular-nums;
}

.dw-edit {
  flex: 0 0 auto;
  width: auto;
  padding: 8px 12px;
  border-radius: 12px;
  font-size: 12.5px;
}

.dw-fab {
  position: sticky;
  bottom: calc(var(--app-nav-h) + env(safe-area-inset-bottom, 0px) + 8px);
  z-index: 5;
  padding: 8px 0 4px;
  background: linear-gradient(to top, var(--app-bg) 62%, transparent);
}

.dw-fab .app-btn {
  box-shadow: 0 12px 26px -12px var(--app-brand-deep);
}

@media (min-width: 1024px) {
  .dw-fab {
    bottom: 16px;
  }
}

/* ── Editor ────────────────────────────────────── */

.dw-editor {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.dw-editor__sub {
  font-size: 12.5px;
  line-height: 1.75;
  color: var(--app-muted);
}

.dw-selected {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 12px;
  border-radius: 14px;
  background: var(--app-brand-soft);
}

.dw-selected__body {
  flex: 1 1 auto;
  min-width: 0;
}

.dw-selected__body strong {
  display: block;
  font-size: 14px;
  color: var(--app-text);
}

.dw-selected__body small {
  display: block;
  margin-top: 2px;
  font-size: 11.5px;
  color: var(--app-muted);
}

.dw-selected .app-chip {
  flex: 0 0 auto;
}

.dw-results {
  display: flex;
  flex-direction: column;
  gap: 6px;
  max-height: 230px;
  overflow-y: auto;
  overscroll-behavior-y: contain;
}

.dw-patient {
  display: flex;
  align-items: center;
  gap: 10px;
  width: 100%;
  padding: 9px 10px;
  border-radius: 12px;
  border: 1px solid var(--app-border);
  background: var(--app-surface);
  text-align: start;
  font: inherit;
  cursor: pointer;
  transition: border-color 0.14s ease, background 0.14s ease;
}

.dw-patient:active {
  transform: scale(0.99);
}

@media (hover: hover) {
  .dw-patient:hover {
    border-color: var(--app-border-strong);
    background: var(--app-surface-2);
  }
}

.dw-patient__body {
  flex: 1 1 auto;
  min-width: 0;
}

.dw-patient__body strong {
  display: block;
  font-size: 13.5px;
  color: var(--app-text);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.dw-patient__body small {
  display: block;
  margin-top: 1px;
  font-size: 11.5px;
  color: var(--app-muted);
}

.dw-hint {
  padding: 4px 2px;
  font-size: 11.5px;
  color: var(--app-muted);
}

.dw-hint--warn {
  color: var(--app-amber);
  font-weight: 600;
}

.dw-quick {
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 12px;
  border: 1px dashed var(--app-border-strong);
  border-radius: 14px;
  background: var(--app-surface-2);
}

.dw-quick__grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
}

.dw-quick__actions {
  display: flex;
  gap: 8px;
}

.dw-quick__actions .app-btn {
  flex: 1 1 auto;
}

.dw-fields {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
}

.dw-fields .app-input,
.dw-quick .app-input {
  padding: 13px 12px;
}

.dw-amount-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 8px;
}

.dw-amount-input {
  padding: 13px 12px;
  text-align: end;
  font-variant-numeric: tabular-nums;
}

.dw-editor-total {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 12px 14px;
  border-radius: 14px;
  background: var(--app-brand-soft);
}

.dw-editor-total span {
  font-size: 12.5px;
  font-weight: 600;
  color: var(--app-text-2);
}

.dw-editor-total strong {
  font-size: 18px;
  font-weight: 800;
  color: var(--app-text);
  font-variant-numeric: tabular-nums;
}

.dw-error {
  padding: 9px 11px;
  border-radius: 10px;
  background: var(--app-rose-soft);
  color: var(--app-expense);
  font-size: 12px;
  font-weight: 600;
  line-height: 1.7;
}

.dw-confirm {
  font-size: 13px;
  line-height: 1.85;
  color: var(--app-text-2);
}

.dw-spin {
  animation: dw-spin 1s linear infinite;
}

@keyframes dw-spin {
  to { transform: rotate(360deg); }
}

@media (max-width: 420px) {
  .dw-amount-grid,
  .dw-fields,
  .dw-quick__grid {
    grid-template-columns: 1fr;
  }

  .dw-picker input {
    width: 7.4rem;
  }
}

@media (prefers-reduced-motion: reduce) {
  .dw-spin {
    animation: none;
  }

  .dw-patient {
    transition: none;
  }
}
</style>
