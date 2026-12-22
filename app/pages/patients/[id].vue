<template>
  <UiPageContainer class="relative! max-w-[1500px]! mx-auto!">
    <!-- ─── Loading ─── -->
    <div v-if="profileLoading" class="pr-skel-shell">
      <div class="asa-skel rounded-[22px]! h-[30rem]!" />
      <div class="pr-skel-main">
        <div class="asa-skel rounded-[22px]! h-24!" />
        <div class="asa-skel rounded-[22px]! h-64!" />
        <div class="asa-skel rounded-[22px]! h-48!" />
      </div>
    </div>

    <!-- ─── Error ─── -->
    <div v-else-if="loadError" class="asa-card pf-empty">
      <div class="asa-tint asa-tint--rose pf-tint-lg">
        <v-icon size="24">mdi-alert-circle-outline</v-icon>
      </div>
      <div>
        <p class="pf-empty__title">{{ t('patientRecord.errorTitle') }}</p>
        <p class="pf-empty__desc">{{ loadError }}</p>
      </div>
      <div class="pf-empty__actions">
        <button class="asa-btn asa-btn--ghost asa-btn--sm" @click="refreshProfile">
          <v-icon size="16">mdi-refresh</v-icon>
          <span>{{ t('patientRecord.retry') }}</span>
        </button>
      </div>
    </div>

    <!-- ─── Not found ─── -->
    <div v-else-if="!profile" class="asa-card pf-empty">
      <div class="asa-tint asa-tint--amber pf-tint-lg">
        <v-icon size="24">mdi-account-question-outline</v-icon>
      </div>
      <div>
        <p class="pf-empty__title">{{ t('patientRecord.notFoundTitle') }}</p>
        <p class="pf-empty__desc">{{ t('patientRecord.notFoundDesc') }}</p>
      </div>
      <div class="pf-empty__actions">
        <NuxtLink to="/patients" class="asa-btn asa-btn--ghost asa-btn--sm">
          <span>{{ t('patientRecord.backToList') }}</span>
        </NuxtLink>
      </div>
    </div>

    <div v-else class="pr-shell">
      <!-- ═══════════════════════════════════════════
           PATIENT RAIL — identity, alerts, navigation
      ═══════════════════════════════════════════ -->
      <aside class="pr-rail">
        <div class="pr-rail__inner">
          <NuxtLink to="/patients" class="pr-back">
            <AltArrowLeft class="w-3.5! h-3.5! fill-current" />
            <span>{{ t('patientRecord.backToList') }}</span>
          </NuxtLink>

          <header class="pr-ident">
            <span class="pr-ident__avatar" aria-hidden="true">{{ record.identity.initials }}</span>
            <div class="pr-ident__copy">
              <h1 class="pr-ident__name">{{ record.identity.fullName }}</h1>
              <p class="pr-ident__meta">
                <span v-if="record.identity.age !== null" class="asa-pill asa-pill--teal">
                  <HeartPulse class="w-3! h-3! fill-current" />
                  {{ toPersianNum(record.identity.age) }} {{ t('patientRecord.yearsOld') }}
                </span>
                <span v-if="record.identity.nationalId" class="pr-ident__chip" dir="ltr">
                  {{ record.identity.nationalId }}
                </span>
              </p>
              <p v-if="record.identity.phone" class="pr-ident__phone" dir="ltr">
                <v-icon size="13">mdi-phone-outline</v-icon>
                {{ record.identity.phone }}
              </p>
            </div>
          </header>

          <div v-if="railAlerts.length" class="pr-rail__alerts">
            <button
              v-for="alert in railAlerts"
              :key="alert.key"
              type="button"
              class="pr-rail__alert"
              :class="`pr-rail__alert--${alert.tone}`"
              @click="go(alert.section)"
            >
              <v-icon size="14">{{ alert.icon }}</v-icon>
              <span>{{ alert.text }}</span>
            </button>
          </div>

          <div class="pr-rail__actions">
            <a v-if="record.identity.phone" class="pr-action" :href="`tel:${record.identity.phone}`" :aria-label="t('patientRecord.call')">
              <v-icon size="17">mdi-phone-outline</v-icon>
            </a>
            <button v-if="record.identity.phone" type="button" class="pr-action" :aria-label="t('patientRecord.sms')" @click="openSmsDialog">
              <v-icon size="17">mdi-message-text-outline</v-icon>
            </button>
            <button type="button" class="pr-action" :aria-label="t('patientRecord.refresh')" :disabled="refreshing" @click="refreshAll">
              <v-icon size="17" :class="{ 'pf-spin': refreshing }">mdi-refresh</v-icon>
            </button>
            <button type="button" class="pr-action pr-action--accent" :aria-label="t('patientRecord.editRecord')" @click="openEditRecord">
              <v-icon size="17">mdi-account-edit-outline</v-icon>
            </button>
          </div>

          <nav class="pr-nav" :aria-label="t('patientRecord.navLabel')">
            <p class="pr-nav__label">{{ t('patientRecord.navLabel') }}</p>
            <ul class="pr-nav__list">
              <li v-for="section in sections" :key="section.key">
                <button
                  type="button"
                  class="pr-nav__btn"
                  :class="{ 'pr-nav__btn--on': activeSection === section.key }"
                  :aria-current="activeSection === section.key ? 'page' : undefined"
                  @click="go(section.key)"
                >
                  <v-icon size="17" class="pr-nav__ic">{{ section.icon }}</v-icon>
                  <span class="pr-nav__text">{{ section.label }}</span>
                  <span
                    v-if="section.count"
                    class="pr-nav__badge"
                    :class="{ 'pr-nav__badge--danger': section.danger }"
                  >
                    {{ toPersianNum(section.count) }}
                  </span>
                </button>
              </li>
            </ul>
          </nav>

          <button type="button" class="asa-btn asa-btn--primary pr-rail__cta" @click="addNote">
            <Pencil class="w-4! h-4! stroke-current" />
            <span>{{ t('patientRecord.addNote') }}</span>
          </button>
        </div>
      </aside>

      <!-- ═══════════════════════════════════════════
           WORKSPACE
      ═══════════════════════════════════════════ -->
      <main class="pr-main">
        <header class="pr-main__head">
          <div class="pr-main__copy">
            <p class="pr-main__eyebrow">{{ t('patientRecord.title') }}</p>
            <h2 class="pr-main__title">{{ activeMeta.label }}</h2>
            <p class="pr-main__desc">{{ activeMeta.desc }}</p>
          </div>
          <div class="pr-main__actions">
            <button
              v-if="canUseScribe"
              type="button"
              class="asa-btn asa-btn--primary asa-btn--sm"
              @click="openScribe"
            >
              <v-icon size="15">mdi-microphone-message</v-icon>
              <span>{{ t('visitScribe.launcher.open') }}</span>
            </button>
            <button
              v-if="activeSection !== 'overview'"
              type="button"
              class="asa-btn asa-btn--ghost asa-btn--sm"
              @click="go('overview')"
            >
              <v-icon size="15">mdi-view-dashboard-outline</v-icon>
              <span>{{ t('patientRecord.sections.overview') }}</span>
            </button>
            <button type="button" class="asa-btn asa-btn--ghost asa-btn--sm" @click="addNote">
              <Pencil class="w-3.5! h-3.5! stroke-current" />
              <span>{{ t('patientRecord.addNote') }}</span>
            </button>
          </div>
        </header>

        <RecordOverview
          v-if="activeSection === 'overview'"
          :record="record"
          :can-scribe="canUseScribe"
          @go="go"
          @action="onQuickAction"
        />

        <PatientCaseFeed
          v-else-if="activeSection === 'timeline'"
          ref="feedRef"
          class="pr-feed"
          :patient-id="patientId"
          :patient-name="record.identity.fullName"
        />

        <LabResultsSection v-else-if="activeSection === 'tests'" :patient-id="patientId" />

        <RecordProfile
          v-else-if="activeSection === 'profile'"
          :record="record"
          @edit="openEditRecord"
        />

        <RecordHistory
          v-else-if="activeSection === 'history'"
          :record="record"
          @edit="openEditRecord"
        />

        <RecordObstetric
          v-else-if="activeSection === 'obstetric'"
          :record="record"
          @edit="openEditRecord"
        />

        <RecordReproductive
          v-else-if="activeSection === 'reproductive'"
          :record="record"
          @edit="openEditRecord"
        />

        <RecordScreenings v-else-if="activeSection === 'screenings'" :record="record" />

        <RecordVaccinations v-else-if="activeSection === 'vaccinations'" :record="record" />

        <RecordVisits
          v-else-if="activeSection === 'visits'"
          :record="record"
          @timeline="go('timeline')"
        />

        <LabDocumentsSection
          v-else-if="activeSection === 'documents'"
          ref="docsRef"
          :patient-id="patientId"
        />

        <RecordConsents v-else-if="activeSection === 'consents'" :record="record" />
      </main>
    </div>

    <!-- ─── SMS delivery dialog ─── -->
    <UiDialog v-model="smsOpen" :title="t('patientRecord.smsTitle')" size="md">
      <div class="pr-sms">
        <div class="pr-sms__patient">
          <span class="pr-sms__avatar" aria-hidden="true">{{ record.identity.initials }}</span>
          <span class="min-w-0">
            <span class="pr-sms__name">{{ record.identity.fullName }}</span>
            <span class="pr-sms__phone" dir="ltr">{{ record.identity.phone }}</span>
          </span>
        </div>

        <p class="pr-sms__label">{{ t('patientRecord.smsChoose') }}</p>

        <div class="pr-sms__options">
          <a v-if="record.identity.phone" class="pr-sms__option" :href="`sms:${record.identity.phone}`" @click="smsOpen = false">
            <span class="pr-sms__opt-ic pr-sms__opt-ic--teal" aria-hidden="true">
              <v-icon size="20">mdi-cellphone-message</v-icon>
            </span>
            <span class="min-w-0">
              <span class="pr-sms__opt-title">{{ t('patientRecord.smsDevice') }}</span>
              <span class="pr-sms__opt-desc">{{ t('patientRecord.smsDeviceDesc') }}</span>
            </span>
            <v-icon size="16" class="pr-sms__opt-arrow">mdi-chevron-left</v-icon>
          </a>

          <button
            type="button"
            class="pr-sms__option"
            :class="{ 'pr-sms__option--on': smsMode === 'panel' }"
            :aria-pressed="smsMode === 'panel'"
            @click="smsMode = 'panel'"
          >
            <span class="pr-sms__opt-ic pr-sms__opt-ic--indigo" aria-hidden="true">
              <v-icon size="20">mdi-send-outline</v-icon>
            </span>
            <span class="min-w-0">
              <span class="pr-sms__opt-title">{{ t('patientRecord.smsPanel') }}</span>
              <span class="pr-sms__opt-desc">{{ t('patientRecord.smsPanelDesc') }}</span>
            </span>
            <v-icon size="16" class="pr-sms__opt-arrow">{{ smsMode === 'panel' ? 'mdi-check-circle' : 'mdi-chevron-left' }}</v-icon>
          </button>
        </div>

        <div v-if="smsMode === 'panel'" class="pr-sms__compose">
          <label class="pr-sms__label" for="pr-sms-message">{{ t('patientRecord.smsMessage') }}</label>
          <textarea
            id="pr-sms-message"
            v-model="smsText"
            class="pr-sms__textarea"
            rows="4"
            maxlength="1000"
            :placeholder="t('patientRecord.smsMessageHint')"
          />
          <div class="pr-sms__meta">
            <span>{{ t('patientRecord.smsChars', { n: toPersianNum(smsText.length) }) }}</span>
            <span class="pr-sms__via">
              <v-icon size="13">mdi-shield-check-outline</v-icon>
              {{ t('patientRecord.smsViaPanel') }}
            </span>
          </div>
        </div>
      </div>

      <template #footer>
        <button type="button" class="asa-btn asa-btn--ghost" @click="smsOpen = false">
          {{ t('common.cancel') }}
        </button>
        <button
          v-if="smsMode === 'panel'"
          type="button"
          class="asa-btn asa-btn--primary"
          :disabled="!smsText.trim() || smsSending"
          @click="sendSystemSms"
        >
          <v-progress-circular v-if="smsSending" indeterminate size="14" width="2" />
          <v-icon v-else size="16">mdi-send</v-icon>
          {{ t('patientRecord.smsSend') }}
        </button>
      </template>
    </UiDialog>

    <!-- AI visit scribe (patient record summary) -->
    <VisitScribeDialog
      v-model:is-open="scribeOpen"
      :visit-id="null"
      :patient-id="patientId"
      :patient-name="record.identity.fullName"
      :visits="scribeVisits"
      @approved="onScribeApproved"
      @visit-created="onScribeVisitCreated"
    />

    <!-- Edit dialog lives here so every section can open it -->
    <PatientFormDialog />
  </UiPageContainer>
</template>

<script setup lang="ts">
import { ref, computed, watch, nextTick, onMounted, onBeforeUnmount } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { usePatientProfile } from '~/composables/usePatientProfile'
import { usePatientRecord } from '~/composables/usePatientRecord'
import { usePatientFormDialog } from '~/composables/usePatientFormDialog'
import AltArrowLeft from '~/components/icons/AltArrowLeft.vue'
import HeartPulse from '~/components/icons/HeartPulse.vue'
import Pencil from '~/components/icons/Pencil.vue'
import PatientCaseFeed from '~/components/patient/PatientCaseFeed.vue'
import PatientFormDialog from '~/components/PatientFormDialog.vue'
import RecordOverview from '~/components/patient/record/RecordOverview.vue'
import RecordProfile from '~/components/patient/record/RecordProfile.vue'
import RecordHistory from '~/components/patient/record/RecordHistory.vue'
import RecordObstetric from '~/components/patient/record/RecordObstetric.vue'
import RecordReproductive from '~/components/patient/record/RecordReproductive.vue'
import RecordScreenings from '~/components/patient/record/RecordScreenings.vue'
import RecordVaccinations from '~/components/patient/record/RecordVaccinations.vue'
import RecordVisits from '~/components/patient/record/RecordVisits.vue'
import LabDocumentsSection from '~/components/lab/LabDocumentsSection.vue'
import RecordConsents from '~/components/patient/record/RecordConsents.vue'
import VisitScribeDialog from '~/components/VisitScribeDialog.vue'
import type { ScribeVisitOption } from '~/composables/useVisitScribe'

type SectionKey =
  | 'overview'
  | 'timeline'
  | 'tests'
  | 'profile'
  | 'history'
  | 'obstetric'
  | 'reproductive'
  | 'screenings'
  | 'vaccinations'
  | 'visits'
  | 'documents'
  | 'consents'

interface SectionNav {
  key: SectionKey
  icon: string
  label: string
  desc: string
  count: number
  danger: boolean
}

const route = useRoute()
const router = useRouter()
const { t } = useI18n()
const { toPersianNum } = useLang()
const { openEdit } = usePatientFormDialog()
const { on, off } = useEventBus()
const { apiFetch } = useApi()
const { $toast } = useNuxtApp()
const { can } = usePermissions()
const { user } = useAuth()

const canViewClinical = computed(() => can('patients.clinical'))
const canUseScribe = computed(
  () => Boolean(user.value && ['admin_doctor', 'doctor'].includes(user.value.role)),
)

// The full record page is clinical-only. Demographics staff are sent back to
// the patient list, where they can still open the basic profile or edit form.
watchEffect(() => {
  if (user.value && !canViewClinical.value) {
    void navigateTo('/patients')
  }
})

const patientId = computed(() => String(route.params.id || ''))

const { profile, loading: profileLoading, error: profileError, fetchProfile, refresh: refreshProfile, reset } =
  usePatientProfile({ patientId: patientId.value, autoFetch: !user.value || canViewClinical.value })

const record = usePatientRecord(profile)

watch(patientId, (newId) => {
  if (newId && canViewClinical.value) {
    reset()
    fetchProfile()
  }
})

const loadError = computed(() => profileError.value)
const refreshing = ref(false)

const docsRef = ref<{ openUpload: () => void } | null>(null)
const feedRef = ref<{ openNote: () => void; refresh: () => Promise<void> } | null>(null)

// ─── Section navigation ───
const SECTION_KEYS: SectionKey[] = [
  'overview', 'timeline', 'tests', 'profile', 'history', 'obstetric',
  'reproductive', 'screenings', 'vaccinations', 'visits', 'documents', 'consents',
]

const SECTION_ICONS: Record<SectionKey, string> = {
  overview: 'mdi-view-dashboard-outline',
  timeline: 'mdi-timeline-text-outline',
  tests: 'mdi-flask-outline',
  profile: 'mdi-account-details-outline',
  history: 'mdi-heart-pulse',
  obstetric: 'mdi-human-pregnant',
  reproductive: 'mdi-flower-outline',
  screenings: 'mdi-shield-check-outline',
  vaccinations: 'mdi-needle',
  visits: 'mdi-stethoscope',
  documents: 'mdi-folder-multiple-outline',
  consents: 'mdi-file-certificate-outline',
}

const SECTION_COUNTS: Record<SectionKey, (data: typeof record.value) => number> = {
  overview: () => 0,
  timeline: () => 0,
  tests: data => data.counts.abnormalLabs,
  profile: () => 0,
  history: data => data.counts.problems + data.counts.allergies,
  obstetric: data => data.counts.pregnancies,
  reproductive: () => 0,
  screenings: data => data.counts.screeningsDue,
  vaccinations: data => data.counts.vaccinations,
  visits: data => data.counts.visits,
  documents: data => data.counts.documents,
  consents: data => data.counts.consents,
}

const sections = computed<SectionNav[]>(() =>
  SECTION_KEYS.map(key => ({
    key,
    icon: SECTION_ICONS[key],
    label: t(`patientRecord.sections.${key}`),
    desc: t(`patientRecord.sectionsDesc.${key}`),
    count: SECTION_COUNTS[key](record.value),
    danger: key === 'screenings' && record.value.counts.screeningsDue > 0,
  })),
)

const activeSection = ref<SectionKey>('overview')

function isSectionKey(value: unknown): value is SectionKey {
  return typeof value === 'string' && (SECTION_KEYS as string[]).includes(value)
}

const activeMeta = computed<SectionNav>(() => {
  const match = sections.value.find(section => section.key === activeSection.value)
  if (match) return match
  return {
    key: 'overview',
    icon: SECTION_ICONS.overview,
    label: t('patientRecord.sections.overview'),
    desc: t('patientRecord.sectionsDesc.overview'),
    count: 0,
    danger: false,
  }
})

function go(section: string) {
  if (!isSectionKey(section)) return
  activeSection.value = section
  void router.replace({ query: { ...route.query, tab: section === 'overview' ? undefined : section } })
}

watch(
  () => route.query.tab,
  (tab) => {
    if (isSectionKey(tab)) activeSection.value = tab
    else if (!tab) activeSection.value = 'overview'
  },
  { immediate: true },
)

// ─── Rail alerts ───
const railAlerts = computed(() => {
  const list: { key: string; icon: string; text: string; tone: 'rose' | 'amber'; section: SectionKey }[] = []

  if (record.value.counts.allergies) {
    list.push({
      key: 'allergies',
      icon: 'mdi-alert-triangle-outline',
      text: t('patientRecord.overview.alertAllergies', {
        count: toPersianNum(record.value.counts.allergies),
        items: record.value.allergies.slice(0, 2).map(item => item.substance).join('، '),
      }),
      tone: 'rose',
      section: 'history',
    })
  }

  if (record.value.counts.screeningsDue) {
    list.push({
      key: 'screenings',
      icon: 'mdi-shield-alert-outline',
      text: t('patientRecord.clinical.overdueScreenings', { count: toPersianNum(record.value.counts.screeningsDue) }),
      tone: 'rose',
      section: 'screenings',
    })
  }

  if (record.value.counts.abnormalLabs) {
    list.push({
      key: 'labs',
      icon: 'mdi-flask-outline',
      text: t('patientRecord.clinical.abnormalLabs', { count: toPersianNum(record.value.counts.abnormalLabs) }),
      tone: 'amber',
      section: 'tests',
    })
  }

  return list
})

// ─── Actions ───
function onQuickAction(action: 'note' | 'document' | 'edit' | 'scribe') {
  if (action === 'note') void addNote()
  else if (action === 'document') void openLabDocuments()
  else if (action === 'scribe') openScribe()
  else openEditRecord()
}

// ─── AI visit scribe ───
const { formatJalaliDate } = useFormatting()
const scribeOpen = ref(false)
const scribeVisits = computed<ScribeVisitOption[]>(() =>
  record.value.visits.map(visit => ({
    id: visit.id,
    label: visit.date ? formatJalaliDate(visit.date) : '',
    type: visit.type || '',
  })),
)

function openScribe() {
  if (!canUseScribe.value) return
  scribeOpen.value = true
}

async function onScribeApproved() {
  await refreshAll()
}

async function onScribeVisitCreated() {
  await refreshProfile()
}

function openEditRecord() {
  if (!profile.value) return
  openEdit(patientId.value, profile.value)
}

async function addNote() {
  if (activeSection.value !== 'timeline') {
    go('timeline')
    await nextTick()
  }
  feedRef.value?.openNote()
}

async function openLabDocuments() {
  if (activeSection.value !== 'documents') {
    go('documents')
    await nextTick()
  }
  docsRef.value?.openUpload()
}

async function refreshAll() {
  refreshing.value = true
  try {
    await refreshProfile()
    await feedRef.value?.refresh?.()
  } finally {
    refreshing.value = false
  }
}

// ─── SMS delivery ───
const smsOpen = ref(false)
const smsMode = ref<'choice' | 'panel'>('choice')
const smsText = ref('')
const smsSending = ref(false)

function openSmsDialog() {
  smsMode.value = 'choice'
  smsText.value = ''
  smsOpen.value = true
}

function normalizedPhone(value: string): string | null {
  let digits = String(value || '').replace(/\D/g, '')
  if (digits.startsWith('0098')) digits = `0${digits.slice(4)}`
  else if (digits.startsWith('98') && digits.length === 12) digits = `0${digits.slice(2)}`
  else if (digits.length === 10 && digits.startsWith('9')) digits = `0${digits}`
  return /^09\d{9}$/.test(digits) ? digits : null
}

async function sendSystemSms() {
  const text = smsText.value.trim()
  if (!text || smsSending.value) return

  const target = normalizedPhone(record.value.identity.phone)
  if (!target) {
    $toast.error(t('patientRecord.smsInvalidPhone'))
    return
  }

  smsSending.value = true
  try {
    const res = await apiFetch<{ success: boolean }>('/api/patients/send-sms', {
      method: 'POST',
      body: { phone: target, text },
    })
    if (res?.success) {
      $toast.success(t('patientRecord.smsSent'))
      smsOpen.value = false
      smsText.value = ''
    } else {
      $toast.error(t('patientRecord.smsFailed'))
    }
  } catch (err: unknown) {
    const error = err as { data?: { error?: string } }
    $toast.error(error?.data?.error || t('patientRecord.smsFailed'))
  } finally {
    smsSending.value = false
  }
}

// ─── Refresh after the edit dialog saves ───
async function onPatientChanged() {
  await refreshProfile()
  await feedRef.value?.refresh?.()
}

onMounted(() => on('patient:changed', onPatientChanged))
onBeforeUnmount(() => off('patient:changed', onPatientChanged))

useSeoMeta({ title: () => `${record.value.identity.fullName} | ${t('patientRecord.title')}` })
</script>

<style scoped>
.pr-skel-shell {
  display: grid;
  grid-template-columns: 17rem minmax(0, 1fr);
  gap: 1rem;
  align-items: start;
}

.pr-skel-main {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

/* ─── Shell ─── */
.pr-shell {
  display: grid;
  grid-template-columns: 17rem minmax(0, 1fr);
  gap: 1.125rem;
  align-items: start;
}

/* ─── Rail ─── */
.pr-rail {
  position: sticky;
  top: calc(var(--crm-header-h, 0px) + 0.75rem);
  min-width: 0;
}

.pr-rail__inner {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
  padding: 0.875rem;
  border: 1px solid var(--asa-card-ring);
  border-radius: 1.25rem;
  background:
    radial-gradient(130% 140% at 100% 0%, color-mix(in srgb, var(--asa-accent) 10%, transparent), transparent 58%),
    var(--asa-bg-card);
  box-shadow: var(--asa-card-shadow);
  max-height: calc(100vh - var(--crm-header-h, 0px) - 1.5rem);
  overflow-y: auto;
  overscroll-behavior: contain;
}

.pr-back {
  display: inline-flex;
  align-items: center;
  gap: 0.3125rem;
  color: var(--asa-accent-deep);
  font-size: 0.6875rem;
  font-weight: 700;
}

.pr-back:hover {
  opacity: 0.75;
}

.pr-ident {
  display: flex;
  align-items: center;
  gap: 0.6875rem;
  min-width: 0;
}

.pr-ident__avatar {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 2.875rem;
  height: 2.875rem;
  flex-shrink: 0;
  border-radius: 1rem;
  background: linear-gradient(140deg, #0e9a92 0%, #0b7c77 100%);
  box-shadow: 0 10px 20px -12px rgba(11, 124, 119, 0.6);
  color: #fff;
  font-size: 1rem;
  font-weight: 800;
}

.pr-ident__copy {
  min-width: 0;
}

.pr-ident__name {
  font-size: 1rem;
  font-weight: 800;
  line-height: 1.25;
  letter-spacing: -0.01em;
  color: var(--asa-label);
  overflow-wrap: anywhere;
}

.pr-ident__meta {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 0.25rem;
  margin-top: 0.3125rem;
}

.pr-ident__chip {
  padding: 0.0625rem 0.375rem;
  border-radius: 0.375rem;
  background: color-mix(in srgb, var(--asa-label) 6%, transparent);
  font-family: ui-monospace, monospace;
  font-size: 0.625rem;
  font-weight: 600;
  color: var(--asa-label-2);
}

.pr-ident__phone {
  display: inline-flex;
  align-items: center;
  gap: 0.25rem;
  margin-top: 0.25rem;
  font-family: ui-monospace, monospace;
  font-size: 0.6875rem;
  color: var(--asa-label-2);
}

.pr-rail__alerts {
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
}

.pr-rail__alert {
  display: flex;
  align-items: center;
  gap: 0.375rem;
  padding: 0.375rem 0.5rem;
  border: none;
  border-radius: 0.5rem;
  font-size: 0.625rem;
  font-weight: 700;
  line-height: 1.4;
  text-align: start;
  cursor: pointer;
}

.pr-rail__alert--rose {
  background: var(--asa-rose-soft);
  color: var(--asa-rose);
}

.pr-rail__alert--amber {
  background: var(--asa-amber-soft);
  color: var(--asa-amber);
}

.pr-rail__actions {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 0.3125rem;
}

.pr-action {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 2.125rem;
  border: 1px solid var(--asa-sep);
  border-radius: 0.625rem;
  background: color-mix(in srgb, var(--asa-label) 3%, transparent);
  color: var(--asa-label-2);
  cursor: pointer;
  transition: border-color 160ms var(--ease-default), color 160ms var(--ease-default);
}

.pr-action:hover {
  border-color: color-mix(in srgb, var(--asa-accent) 45%, transparent);
  color: var(--asa-accent-deep);
}

.pr-action:disabled {
  opacity: 0.5;
  cursor: progress;
}

.pr-action--accent {
  background: var(--asa-accent-soft);
  border-color: color-mix(in srgb, var(--asa-accent) 30%, transparent);
  color: var(--asa-accent-deep);
}

/* ─── Navigation ─── */
.pr-nav {
  padding-top: 0.375rem;
  border-top: 1px solid var(--asa-sep);
}

.pr-nav__label {
  margin-bottom: 0.375rem;
  font-size: 0.5625rem;
  font-weight: 800;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--asa-label-3);
}

.pr-nav__list {
  display: flex;
  flex-direction: column;
  gap: 0.125rem;
  list-style: none;
}

.pr-nav__btn {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  width: 100%;
  padding: 0.4375rem 0.5rem;
  border: 1px solid transparent;
  border-radius: 0.625rem;
  background: transparent;
  color: var(--asa-label-2);
  font-size: 0.75rem;
  font-weight: 600;
  text-align: start;
  cursor: pointer;
  transition: background 160ms var(--ease-default), color 160ms var(--ease-default);
}

.pr-nav__btn:hover {
  background: color-mix(in srgb, var(--asa-label) 4%, transparent);
  color: var(--asa-label);
}

.pr-nav__btn--on {
  background: var(--asa-accent-soft);
  border-color: color-mix(in srgb, var(--asa-accent) 26%, transparent);
  color: var(--asa-accent-deep);
  font-weight: 800;
}

.pr-nav__ic {
  flex-shrink: 0;
  opacity: 0.85;
}

.pr-nav__text {
  flex: 1 1 auto;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.pr-nav__badge {
  padding: 0 0.3125rem;
  border-radius: 0.3125rem;
  background: color-mix(in srgb, var(--asa-label) 8%, transparent);
  font-family: ui-monospace, monospace;
  font-size: 0.5625rem;
  font-weight: 700;
  color: var(--asa-label-2);
}

.pr-nav__badge--danger {
  background: var(--asa-rose-soft);
  color: var(--asa-rose);
}

.pr-rail__cta {
  justify-content: center;
  width: 100%;
}

/* ─── Workspace ─── */
.pr-main {
  display: flex;
  flex-direction: column;
  gap: 1rem;
  min-width: 0;
}

.pr-main__head {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 0.75rem;
  flex-wrap: wrap;
  padding-bottom: 0.75rem;
  border-bottom: 1px solid var(--asa-sep);
}

.pr-main__copy {
  min-width: 0;
}

.pr-main__eyebrow {
  font-size: 0.625rem;
  font-weight: 700;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: var(--asa-label-3);
}

.pr-main__title {
  margin-top: 0.125rem;
  font-size: clamp(1.125rem, 1rem + 0.6vw, 1.5rem);
  font-weight: 800;
  letter-spacing: -0.015em;
  line-height: 1.2;
  color: var(--asa-label);
}

.pr-main__desc {
  margin-top: 0.1875rem;
  font-size: 0.75rem;
  color: var(--asa-label-2);
}

.pr-main__actions {
  display: flex;
  align-items: center;
  gap: 0.375rem;
  flex-shrink: 0;
}

/* ─── Timeline panel: bound height on wide screens ─── */
.pr-feed :deep(.pr-sec) {
  margin-top: 0;
}

@media (min-width: 1100px) {
  .pr-feed :deep(.pr-card) {
    display: flex;
    flex-direction: column;
    min-height: 0;
    max-height: calc(100vh - var(--crm-header-h, 0px) - 11rem);
  }

  .pr-feed :deep(.pr-feed) {
    flex: 1 1 auto;
    min-height: 0;
    overflow-y: auto;
    overscroll-behavior: contain;
  }
}

/* ─── SMS dialog ─── */
.pr-sms {
  display: flex;
  flex-direction: column;
  gap: 0.875rem;
}

.pr-sms__patient {
  display: flex;
  align-items: center;
  gap: 0.625rem;
  padding: 0.625rem 0.75rem;
  border-radius: 0.75rem;
  border: 1px solid var(--asa-sep);
  background: color-mix(in srgb, var(--asa-accent) 6%, transparent);
}

.pr-sms__avatar {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 2.25rem;
  height: 2.25rem;
  flex-shrink: 0;
  border-radius: 0.75rem;
  background: linear-gradient(140deg, #0e9a92 0%, #0b7c77 100%);
  color: #fff;
  font-size: 0.8125rem;
  font-weight: 800;
}

.pr-sms__name {
  display: block;
  font-size: 0.875rem;
  font-weight: 700;
  color: var(--asa-label);
}

.pr-sms__phone {
  display: block;
  margin-top: 0.0625rem;
  font-family: ui-monospace, monospace;
  font-size: 0.75rem;
  color: var(--asa-label-2);
}

.pr-sms__label {
  font-size: 0.75rem;
  font-weight: 700;
  color: var(--asa-label-2);
}

.pr-sms__options {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 0.5rem;
}

.pr-sms__option {
  display: flex;
  align-items: center;
  gap: 0.625rem;
  width: 100%;
  padding: 0.75rem;
  border: 1px solid var(--asa-sep);
  border-radius: 0.75rem;
  background: var(--asa-bg-card);
  color: inherit;
  text-decoration: none;
  text-align: start;
  cursor: pointer;
  transition: border-color 150ms var(--ease-default), background 150ms var(--ease-default);
}

.pr-sms__option:hover {
  border-color: color-mix(in srgb, var(--asa-accent) 45%, transparent);
}

.pr-sms__option--on {
  border-color: color-mix(in srgb, var(--asa-accent) 55%, transparent);
  background: var(--asa-accent-soft);
}

.pr-sms__opt-ic {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 2.25rem;
  height: 2.25rem;
  flex-shrink: 0;
  border-radius: 0.625rem;
}

.pr-sms__opt-ic--teal {
  background: var(--asa-accent-soft);
  color: var(--asa-accent-deep);
}

.pr-sms__opt-ic--indigo {
  background: var(--asa-indigo-soft);
  color: var(--asa-indigo);
}

.pr-sms__opt-title {
  display: block;
  font-size: 0.8125rem;
  font-weight: 700;
  color: var(--asa-label);
}

.pr-sms__opt-desc {
  display: block;
  margin-top: 0.125rem;
  font-size: 0.6875rem;
  line-height: 1.45;
  color: var(--asa-label-2);
}

.pr-sms__opt-arrow {
  margin-inline-start: auto;
  flex-shrink: 0;
  color: var(--asa-label-3);
}

.pr-sms__compose {
  display: flex;
  flex-direction: column;
  gap: 0.375rem;
  padding-top: 0.25rem;
}

.pr-sms__textarea {
  width: 100%;
  min-height: 6rem;
  padding: 0.625rem 0.75rem;
  border: 1px solid var(--asa-card-ring);
  border-radius: 0.75rem;
  background: color-mix(in srgb, var(--asa-label) 4%, transparent);
  color: var(--asa-label);
  font-family: inherit;
  font-size: 0.8125rem;
  line-height: 1.7;
  resize: vertical;
  outline: none;
  transition: border-color 150ms var(--ease-default), box-shadow 150ms var(--ease-default);
}

.pr-sms__textarea::placeholder {
  color: var(--asa-label-3);
}

.pr-sms__textarea:focus {
  border-color: var(--asa-accent);
  box-shadow: 0 0 0 3px var(--asa-accent-soft);
}

.pr-sms__meta {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem;
  flex-wrap: wrap;
  font-size: 0.625rem;
  color: var(--asa-label-3);
}

.pr-sms__via {
  display: inline-flex;
  align-items: center;
  gap: 0.25rem;
}

@media (min-width: 480px) {
  .pr-sms__options {
    grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  }
}

/* ─── Responsive ─── */
@media (max-width: 1080px) {
  .pr-shell,
  .pr-skel-shell {
    grid-template-columns: minmax(0, 1fr);
  }

  .pr-rail {
    position: static;
  }

  .pr-rail__inner {
    max-height: none;
    overflow: visible;
  }

  .pr-nav__list {
    flex-direction: row;
    gap: 0.25rem;
    overflow-x: auto;
    padding-bottom: 0.25rem;
    scrollbar-width: none;
  }

  .pr-nav__list::-webkit-scrollbar {
    display: none;
  }

  .pr-nav__btn {
    width: auto;
    white-space: nowrap;
    border: 1px solid var(--asa-sep);
  }

  .pr-nav__text {
    overflow: visible;
  }

  .pr-rail__actions {
    grid-template-columns: repeat(4, minmax(0, 1fr));
    max-width: 14rem;
  }
}

@media (prefers-reduced-motion: reduce) {
  .pr-action,
  .pr-nav__btn,
  .pr-sms__option,
  .pr-sms__textarea {
    transition: none;
  }
}
</style>
