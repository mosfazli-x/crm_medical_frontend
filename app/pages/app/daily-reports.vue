<template>
  <div class="worksheet-page">
    <section v-if="!ready" class="app-card app-pad worksheet-loading" role="status" aria-busy="true">
      <v-progress-circular indeterminate size="24" width="2" />
      <span>{{ t('dailyReports.sheet.loadingOptions') }}</span>
    </section>
    <section v-else-if="!canView" class="app-empty" role="status">
      <span class="app-empty__icon"><Icon name="lucide:shield-off" size="26" /></span>
      <p>{{ t('cashbook.accessDenied') }}</p>
      <NuxtLink to="/app" class="app-btn app-btn--ghost">{{ t('cashbook.backToDashboard') }}</NuxtLink>
    </section>
    <template v-else>
      <div v-if="optionsLoading" class="app-card app-pad worksheet-loading" role="status" aria-busy="true">
        <v-progress-circular indeterminate size="24" width="2" />
        <span>{{ t('dailyReports.sheet.loadingOptions') }}</span>
      </div>
      <section v-else-if="optionsError" class="app-card app-pad worksheet-error" role="alert">
        <Icon name="lucide:cloud-off" size="28" />
        <p>{{ t('dailyReports.sheet.optionsError') }}</p>
        <button type="button" class="app-btn app-btn--primary" @click="loadOptions">
          <Icon name="lucide:refresh-cw" size="18" />{{ t('dailyReports.sheet.retry') }}
        </button>
      </section>
      <template v-else-if="optionsReady">
        <div v-if="optionsFromCache" class="app-offline worksheet-cache" role="status">
          <Icon name="lucide:cloud-off" size="17" />
          <span>{{ t('dailyReports.sheet.pwaOptionsCache') }}</span>
        </div>
        <AppDailyWorksheet :patients="patients" :visit-types="visitTypes" />
      </template>
    </template>
  </div>
</template>

<script setup lang="ts">
import type { PatientOption, DailyReportVisitType } from '~/types/report'
import { useClientReady } from '~/composables/useClientReady'

definePageMeta({
  layout: 'app',
  appTitleKey: 'dailyReports.sheet.title',
  appSubtitleKey: 'dailyReports.sheet.pwaSection',
  appBack: '/app/finance',
})

const OPTIONS_CACHE_PREFIX = 'hhc.worksheet.options.v1'
const OPTIONS_CACHE_TTL = 1000 * 60 * 60 * 24 * 7
/** The worksheet only needs a recent offline slice; online search covers everyone. */
const OFFLINE_PATIENT_LIMIT = 500

interface OptionsCache {
  savedAt: number
  data: {
    patients: PatientOption[]
    visitTypes: DailyReportVisitType[]
  }
}

const { t } = useI18n()
const { user } = useAuth()
const { can } = usePermissions()
const { listPatients, listVisitTypes } = useDailyReports()
const ready = useClientReady()
const canView = computed(() => ready.value && can('dailyReports.view'))
const patients = ref<PatientOption[]>([])
const visitTypes = ref<DailyReportVisitType[]>([])
const optionsLoading = ref(false)
const optionsError = ref(false)
const optionsReady = ref(false)
const optionsFromCache = ref(false)

function optionsCacheKey() {
  return `${OPTIONS_CACHE_PREFIX}.${user.value?.id || 'anon'}`
}

function readOptionsCache(): OptionsCache['data'] | null {
  if (import.meta.server) return null
  try {
    const raw = localStorage.getItem(optionsCacheKey())
    if (!raw) return null
    const parsed = JSON.parse(raw) as OptionsCache
    if (!Array.isArray(parsed?.data?.patients) || !Array.isArray(parsed?.data?.visitTypes)) return null
    if (typeof parsed.savedAt !== 'number' || Date.now() - parsed.savedAt > OPTIONS_CACHE_TTL) {
      localStorage.removeItem(optionsCacheKey())
      return null
    }
    return parsed.data
  } catch {
    return null
  }
}

function writeOptionsCache(nextPatients: PatientOption[], nextVisitTypes: DailyReportVisitType[]) {
  if (import.meta.server) return
  try {
    const payload: OptionsCache = {
      savedAt: Date.now(),
      data: {
        patients: nextPatients.slice(0, OFFLINE_PATIENT_LIMIT),
        visitTypes: nextVisitTypes,
      },
    }
    localStorage.setItem(optionsCacheKey(), JSON.stringify(payload))
  } catch {
    // Private-mode Safari and a full quota both land here; online use is unaffected.
  }
}

async function loadOptions() {
  if (!canView.value || optionsLoading.value) return
  optionsLoading.value = true
  optionsError.value = false
  try {
    const [patientResult, typeResult] = await Promise.all([listPatients(), listVisitTypes()])
    if (!Array.isArray(patientResult.data) || !Array.isArray(typeResult.data)) throw new Error('Invalid options response')
    if (!canView.value) return
    patients.value = patientResult.data
    visitTypes.value = typeResult.data
    optionsFromCache.value = false
    writeOptionsCache(patientResult.data, typeResult.data)
    optionsReady.value = true
  } catch {
    // Reopening the PWA with no connection should still open today's worksheet.
    const cached = readOptionsCache()
    if (cached) {
      patients.value = cached.patients
      visitTypes.value = cached.visitTypes
      optionsFromCache.value = true
      optionsReady.value = true
    } else {
      optionsError.value = true
    }
  } finally {
    optionsLoading.value = false
  }
}

// useAuth restores the user on mount; never fetch clinical data before role resolution.
watch(canView, (allowed) => {
  if (allowed) void loadOptions()
  else {
    patients.value = []
    visitTypes.value = []
    optionsReady.value = false
  }
}, { immediate: true })

useSeoMeta({ title: () => t('dailyReports.sheet.title') })
</script>

<style scoped>
.worksheet-page { min-width: 0; }
.worksheet-cache { margin-bottom: 12px; }
.worksheet-loading { display: flex; align-items: center; justify-content: center; gap: 1rem; min-height: 12rem; }
.worksheet-error { display: grid; justify-items: center; gap: 1rem; padding-block: 2rem; text-align: center; line-height: 1.7; }
</style>
