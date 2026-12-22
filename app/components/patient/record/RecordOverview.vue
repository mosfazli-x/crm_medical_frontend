<template>
  <div class="ro">
    <!-- ─── Attention strip ─── -->
    <section v-if="alerts.length" class="ro-attn">
      <div class="ro-attn__head">
        <span class="asa-tint asa-tint--sm asa-tint--rose" aria-hidden="true">
          <v-icon size="16">mdi-alert-decagram-outline</v-icon>
        </span>
        <div class="min-w-0!">
          <p class="ro-attn__title">{{ t('patientRecord.overview.attention') }}</p>
          <p class="ro-attn__sub">{{ t('patientRecord.overview.attentionDesc') }}</p>
        </div>
      </div>
      <div class="ro-attn__list">
        <button
          v-for="alert in alerts"
          :key="alert.key"
          type="button"
          class="ro-alert"
          :class="`ro-alert--${alert.tone}`"
          @click="emit('go', alert.section)"
        >
          <v-icon size="15">{{ alert.icon }}</v-icon>
          <span class="ro-alert__text">{{ alert.text }}</span>
          <v-icon size="14" class="ro-alert__arrow">mdi-chevron-left</v-icon>
        </button>
      </div>
    </section>

    <!-- ─── Status tiles ─── -->
    <div class="ro-kpis">
      <button
        v-for="tile in tiles"
        :key="tile.section"
        type="button"
        class="ro-kpi"
        :class="`ro-kpi--${tile.tone}`"
        @click="emit('go', tile.section)"
      >
        <span class="ro-kpi__ic" aria-hidden="true">
          <v-icon size="15">{{ tile.icon }}</v-icon>
        </span>
        <span class="ro-kpi__value">{{ toPersianNum(tile.value) }}</span>
        <span class="ro-kpi__label">{{ tile.label }}</span>
      </button>
    </div>

    <!-- ─── "Right now" strip ─── -->
    <div class="ro-now">
      <article class="ro-card">
        <p class="ro-card__label">
          <v-icon size="14">mdi-stethoscope</v-icon>
          {{ t('patientRecord.clinical.lastVisit') }}
        </p>
        <template v-if="record.lastVisit">
          <p class="ro-card__primary">{{ formatJalaliDate(record.lastVisit.date) }}</p>
          <p v-if="record.lastVisit.reason" class="ro-card__text">{{ record.lastVisit.reason }}</p>
          <span v-if="record.lastVisit.type" class="asa-pill asa-pill--teal">{{ record.lastVisit.type }}</span>
        </template>
        <p v-else class="ro-card__empty">{{ t('patientRecord.clinical.noVisit') }}</p>
      </article>

      <article class="ro-card">
        <p class="ro-card__label">
          <v-icon size="14">mdi-calendar-clock</v-icon>
          {{ t('patientRecord.overview.nextAppointment') }}
        </p>
        <template v-if="record.nextVisitDate">
          <p class="ro-card__primary">{{ formatJalaliDate(record.nextVisitDate) }}</p>
          <p class="ro-card__text">{{ relativeDays(record.nextVisitDate) }}</p>
        </template>
        <p v-else class="ro-card__empty">{{ t('patientRecord.overview.noNextAppointment') }}</p>
      </article>

      <article v-if="record.currentPregnancy" class="ro-card ro-card--accent">
        <p class="ro-card__label">
          <v-icon size="14">mdi-human-pregnant</v-icon>
          {{ t('patientRecord.overview.currentPregnancy') }}
        </p>
        <p class="ro-card__primary">
          {{ t('patientRecord.panel.week') }}
          {{ toPersianNum(pregnancyWeek(record.currentPregnancy)) }}
        </p>
        <p class="ro-card__text">
          {{ t('patientRecord.detailKeys.edd') }}: {{ formatJalaliDate(record.currentPregnancy.edd) }}
        </p>
      </article>

      <article v-else class="ro-card">
        <p class="ro-card__label">
          <v-icon size="14">mdi-shield-check-outline</v-icon>
          {{ t('patientRecord.overview.upcomingScreening') }}
        </p>
        <template v-if="nextScreening">
          <p class="ro-card__primary">{{ screeningLabel(nextScreening.type) }}</p>
          <p class="ro-card__text" :class="{ 'ro-card__text--danger': nextScreening.overdue }">
            {{ formatJalaliDate(nextScreening.dueDate) }}
          </p>
        </template>
        <p v-else class="ro-card__empty">{{ t('patientRecord.overview.noUpcomingScreening') }}</p>
      </article>
    </div>

    <!-- ─── Clinical columns ─── -->
    <div class="ro-split">
      <RecordPanel
        icon="mdi-flask-outline"
        tone="amber"
        :title="t('patientRecord.overview.recentLabs')"
        :subtitle="t('patientRecord.overview.recentLabsDesc')"
        :count="record.counts.abnormalLabs || null"
      >
        <template #actions>
          <button type="button" class="ro-link" @click="emit('go', 'tests')">
            {{ t('patientRecord.overview.viewAll') }}
            <v-icon size="14">mdi-chevron-left</v-icon>
          </button>
        </template>
        <ul v-if="recentLabs.length" class="ro-list">
          <li v-for="lab in recentLabs" :key="lab.id" class="ro-list__row">
            <span class="ro-list__main">
              <span class="ro-list__title">{{ lab.testName }}</span>
              <span class="ro-list__meta">{{ formatJalaliDate(lab.performedDate) }}</span>
            </span>
            <span class="ro-list__value" :class="{ 'ro-list__value--danger': lab.isAbnormal }">
              {{ lab.value || '—' }}
              <span v-if="lab.unit" class="ro-list__unit">{{ lab.unit }}</span>
            </span>
          </li>
        </ul>
        <RecordEmpty v-else :text="t('patientRecord.overview.noLabs')" icon="mdi-flask-empty-outline" />
      </RecordPanel>

      <RecordPanel
        icon="mdi-heart-pulse"
        tone="rose"
        :title="t('patientRecord.overview.problems')"
        :subtitle="t('patientRecord.overview.problemsDesc')"
        :count="record.counts.problems || null"
      >
        <template #actions>
          <button type="button" class="ro-link" @click="emit('go', 'history')">
            {{ t('patientRecord.overview.viewAll') }}
            <v-icon size="14">mdi-chevron-left</v-icon>
          </button>
        </template>
        <div v-if="record.allergies.length" class="ro-tags">
          <span v-for="allergy in record.allergies.slice(0, 4)" :key="allergy.id" class="asa-pill asa-pill--rose">
            {{ allergy.substance }}
          </span>
          <span v-if="record.allergies.length > 4" class="ro-tags__more">
            +{{ toPersianNum(record.allergies.length - 4) }}
          </span>
        </div>
        <ul v-if="record.activeDiseases.length" class="ro-list">
          <li v-for="disease in record.activeDiseases.slice(0, 4)" :key="disease.id" class="ro-list__row">
            <span class="ro-list__main">
              <span class="ro-list__title">{{ disease.name }}</span>
              <span v-if="disease.diagnosedAt" class="ro-list__meta">{{ formatJalaliDate(disease.diagnosedAt) }}</span>
            </span>
          </li>
        </ul>
        <RecordEmpty v-else :text="t('patientRecord.overview.noProblems')" icon="mdi-heart-outline" />
      </RecordPanel>
    </div>

    <div class="ro-split">
      <RecordPanel
        icon="mdi-pill"
        tone="green"
        :title="t('patientRecord.overview.medications')"
        :subtitle="t('patientRecord.overview.medicationsDesc')"
        :count="record.counts.medications || null"
      >
        <template #actions>
          <button type="button" class="ro-link" @click="emit('go', 'history')">
            {{ t('patientRecord.overview.viewAll') }}
            <v-icon size="14">mdi-chevron-left</v-icon>
          </button>
        </template>
        <ul v-if="record.currentMedications.length" class="ro-list">
          <li v-for="medication in record.currentMedications.slice(0, 4)" :key="medication.id" class="ro-list__row">
            <span class="ro-list__main">
              <span class="ro-list__title">{{ medication.name }}</span>
            </span>
            <span v-if="medication.dosage" class="ro-list__meta" dir="ltr">{{ medication.dosage }}</span>
          </li>
        </ul>
        <RecordEmpty v-else :text="t('patientRecord.overview.noMedications')" icon="mdi-pill-off" />
      </RecordPanel>

      <RecordPanel
        icon="mdi-folder-multiple-outline"
        tone="indigo"
        :title="t('patientRecord.overview.recentDocuments')"
        :subtitle="t('patientRecord.overview.recentDocumentsDesc')"
        :count="record.counts.documents || null"
      >
        <template #actions>
          <button type="button" class="ro-link" @click="emit('go', 'documents')">
            {{ t('patientRecord.overview.viewAll') }}
            <v-icon size="14">mdi-chevron-left</v-icon>
          </button>
        </template>
        <ul v-if="recentDocuments.length" class="ro-list">
          <li v-for="file in recentDocuments" :key="file.id" class="ro-list__row">
            <span class="ro-list__ic" aria-hidden="true">
              <v-icon size="15">{{ documentIcon(file.mimeType) }}</v-icon>
            </span>
            <span class="ro-list__main">
              <span class="ro-list__title">{{ file.fileName }}</span>
              <span class="ro-list__meta">
                {{ formatFileSize(file.fileSize) }} · {{ formatJalaliDate(file.createdAt) }}
              </span>
            </span>
          </li>
        </ul>
        <RecordEmpty v-else :text="t('patientRecord.overview.noDocuments')" icon="mdi-folder-open-outline" />
      </RecordPanel>
    </div>

    <!-- ─── Quick actions ─── -->
    <section class="ro-quick">
      <p class="ro-quick__title">{{ t('patientRecord.overview.quickActions') }}</p>
      <div class="ro-quick__grid">
        <button v-if="canScribe" type="button" class="ro-quick__btn ro-quick__btn--scribe" @click="emit('action', 'scribe')">
          <span class="ro-quick__ic ro-quick__ic--accent" aria-hidden="true">
            <v-icon size="17">mdi-microphone-message</v-icon>
          </span>
          <span>{{ t('visitScribe.launcher.open') }}</span>
        </button>
        <button type="button" class="ro-quick__btn" @click="emit('action', 'note')">
          <span class="ro-quick__ic ro-quick__ic--orange" aria-hidden="true">
            <v-icon size="17">mdi-note-plus-outline</v-icon>
          </span>
          <span>{{ t('patientRecord.addNote') }}</span>
        </button>
        <button type="button" class="ro-quick__btn" @click="emit('action', 'document')">
          <span class="ro-quick__ic ro-quick__ic--indigo" aria-hidden="true">
            <v-icon size="17">mdi-cloud-upload-outline</v-icon>
          </span>
          <span>{{ t('patientRecord.overview.uploadDocument') }}</span>
        </button>
        <button type="button" class="ro-quick__btn" @click="emit('go', 'timeline')">
          <span class="ro-quick__ic ro-quick__ic--teal" aria-hidden="true">
            <v-icon size="17">mdi-timeline-text-outline</v-icon>
          </span>
          <span>{{ t('patientRecord.sections.timeline') }}</span>
        </button>
        <button type="button" class="ro-quick__btn" @click="emit('action', 'edit')">
          <span class="ro-quick__ic ro-quick__ic--green" aria-hidden="true">
            <v-icon size="17">mdi-account-edit-outline</v-icon>
          </span>
          <span>{{ t('patientRecord.editRecord') }}</span>
        </button>
      </div>
    </section>
  </div>
</template>

<script setup lang="ts">
import type { PatientRecordModel, RecordSchedule } from '~/composables/usePatientRecord'
import { formatFileSize } from '~/composables/usePatientRecord'
import RecordPanel from '~/components/patient/record/RecordPanel.vue'
import RecordEmpty from '~/components/patient/record/RecordEmpty.vue'

const props = defineProps<{ record: PatientRecordModel; canScribe?: boolean }>()

const emit = defineEmits<{
  (e: 'go', section: string): void
  (e: 'action', action: 'note' | 'document' | 'edit' | 'scribe'): void
}>()

const { t } = useI18n()
const { toPersianNum } = useLang()
const { formatJalaliDate } = useFormatting()

interface AlertRow {
  key: string
  icon: string
  text: string
  tone: 'rose' | 'amber'
  section: string
}

const alerts = computed<AlertRow[]>(() => {
  const list: AlertRow[] = []

  if (props.record.allergies.length) {
    const names = props.record.allergies.slice(0, 3).map(item => item.substance).join('، ')
    list.push({
      key: 'allergies',
      icon: 'mdi-alert-triangle-outline',
      text: t('patientRecord.overview.alertAllergies', {
        count: toPersianNum(props.record.allergies.length),
        items: names,
      }),
      tone: 'rose',
      section: 'history',
    })
  }

  if (props.record.counts.abnormalLabs) {
    list.push({
      key: 'labs',
      icon: 'mdi-flask-outline',
      text: t('patientRecord.clinical.abnormalLabs', { count: toPersianNum(props.record.counts.abnormalLabs) }),
      tone: 'amber',
      section: 'tests',
    })
  }

  if (props.record.overdueSchedules.length) {
    list.push({
      key: 'screenings',
      icon: 'mdi-shield-alert-outline',
      text: t('patientRecord.clinical.overdueScreenings', { count: toPersianNum(props.record.overdueSchedules.length) }),
      tone: 'rose',
      section: 'screenings',
    })
  }

  if (props.record.upcomingDoses.length) {
    list.push({
      key: 'vaccines',
      icon: 'mdi-needle',
      text: t('patientRecord.overview.alertDoses', { count: toPersianNum(props.record.upcomingDoses.length) }),
      tone: 'amber',
      section: 'vaccinations',
    })
  }

  return list
})

const tiles = computed(() => [
  { section: 'visits', icon: 'mdi-stethoscope', value: props.record.counts.visits, label: t('patientRecord.sections.visits'), tone: 'teal' },
  { section: 'history', icon: 'mdi-heart-pulse', value: props.record.counts.problems, label: t('patientRecord.overview.problems'), tone: 'rose' },
  { section: 'history', icon: 'mdi-alert-triangle-outline', value: props.record.counts.allergies, label: t('patientRecord.clinical.allergies'), tone: 'amber' },
  { section: 'history', icon: 'mdi-pill', value: props.record.counts.medications, label: t('patientRecord.overview.medications'), tone: 'green' },
  { section: 'screenings', icon: 'mdi-shield-check-outline', value: props.record.counts.screeningsDue, label: t('patientRecord.overview.dueScreenings'), tone: 'indigo' },
  { section: 'documents', icon: 'mdi-folder-open-outline', value: props.record.counts.documents, label: t('patientRecord.clinical.documents'), tone: 'orange' },
])

const recentLabs = computed(() => props.record.labs.slice(0, 5))
const recentDocuments = computed(() => props.record.attachments.slice(0, 4))

const nextScreening = computed<RecordSchedule | null>(() => {
  const pool = props.record.overdueSchedules.length ? props.record.overdueSchedules : props.record.upcomingSchedules
  return pool[0] ?? null
})

function pregnancyWeek(pregnancy: PatientRecordModel['pregnancies'][number]): string {
  if (pregnancy.weeks === null) return '—'
  const days = pregnancy.days ?? 0
  return days > 0 ? `${pregnancy.weeks} + ${days}` : String(pregnancy.weeks)
}

function screeningLabel(type: string): string {
  if (!type) return '—'
  const key = `screening.screeningTypes.${type}`
  const label = t(key)
  return label === key ? type : label
}

function relativeDays(value: string): string {
  const target = new Date(value)
  if (Number.isNaN(target.getTime())) return ''
  const diff = Math.round((target.getTime() - Date.now()) / 86_400_000)
  if (diff === 0) return t('patientRecord.overview.today')
  if (diff === 1) return t('patientRecord.overview.tomorrow')
  if (diff > 1) return t('patientRecord.overview.inDays', { count: toPersianNum(diff) })
  return t('patientRecord.overview.daysAgo', { count: toPersianNum(Math.abs(diff)) })
}

function documentIcon(mime: string): string {
  if (mime.startsWith('image/')) return 'mdi-file-image-outline'
  if (mime === 'application/pdf') return 'mdi-file-pdf-box'
  return 'mdi-file-outline'
}
</script>

<style scoped>
.ro {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

/* ─── Attention ─── */
.ro-attn {
  display: flex;
  flex-direction: column;
  gap: 0.625rem;
  padding: 0.875rem 1rem;
  border: 1px solid color-mix(in srgb, var(--asa-rose) 22%, transparent);
  border-radius: 1.125rem;
  background:
    radial-gradient(140% 160% at 100% 0%, color-mix(in srgb, var(--asa-rose) 10%, transparent), transparent 62%),
    var(--asa-bg-card);
}

.ro-attn__head {
  display: flex;
  align-items: center;
  gap: 0.625rem;
}

.ro-attn__title {
  font-size: 0.8125rem;
  font-weight: 800;
  color: var(--asa-label);
}

.ro-attn__sub {
  font-size: 0.6875rem;
  color: var(--asa-label-2);
}

.ro-attn__list {
  display: flex;
  flex-wrap: wrap;
  gap: 0.375rem;
}

.ro-alert {
  display: inline-flex;
  align-items: center;
  gap: 0.375rem;
  padding: 0.375rem 0.5rem;
  border: 1px solid transparent;
  border-radius: 0.625rem;
  font-size: 0.6875rem;
  font-weight: 600;
  line-height: 1.4;
  cursor: pointer;
  transition: filter 160ms var(--ease-default);
}

.ro-alert:hover {
  filter: brightness(0.97);
}

.ro-alert--rose {
  background: var(--asa-rose-soft);
  color: var(--asa-rose);
}

.ro-alert--amber {
  background: var(--asa-amber-soft);
  color: var(--asa-amber);
}

.ro-alert__arrow {
  opacity: 0.6;
}

/* ─── KPI tiles ─── */
.ro-kpis {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(8.25rem, 1fr));
  gap: 0.625rem;
}

.ro-kpi {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 0.125rem;
  padding: 0.75rem 0.875rem;
  border: 1px solid var(--asa-card-ring);
  border-radius: 1rem;
  background: var(--asa-bg-card);
  color: var(--asa-label);
  text-align: start;
  cursor: pointer;
  transition: transform 180ms var(--ease-premium), border-color 180ms var(--ease-default);
}

.ro-kpi:hover {
  transform: translateY(-1px);
  border-color: color-mix(in srgb, var(--asa-accent) 38%, transparent);
}

.ro-kpi__ic {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 1.625rem;
  height: 1.625rem;
  border-radius: 0.5rem;
  margin-bottom: 0.125rem;
}

.ro-kpi--teal .ro-kpi__ic {
  background: var(--asa-accent-soft);
  color: var(--asa-accent-deep);
}

.ro-kpi--rose .ro-kpi__ic {
  background: var(--asa-rose-soft);
  color: var(--asa-rose);
}

.ro-kpi--amber .ro-kpi__ic {
  background: var(--asa-amber-soft);
  color: var(--asa-amber);
}

.ro-kpi--green .ro-kpi__ic {
  background: var(--asa-green-soft);
  color: var(--asa-green);
}

.ro-kpi--indigo .ro-kpi__ic {
  background: var(--asa-indigo-soft);
  color: var(--asa-indigo);
}

.ro-kpi--orange .ro-kpi__ic {
  background: var(--asa-amber-soft);
  color: var(--asa-amber);
}

.ro-kpi__value {
  font-size: 1.5rem;
  font-weight: 800;
  line-height: 1.1;
  letter-spacing: -0.02em;
  font-variant-numeric: tabular-nums;
}

.ro-kpi__label {
  font-size: 0.6875rem;
  font-weight: 600;
  color: var(--asa-label-2);
}

/* ─── Now strip ─── */
.ro-now {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(13rem, 1fr));
  gap: 0.625rem;
}

.ro-card {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 0.3125rem;
  padding: 0.8125rem 0.9375rem;
  border: 1px solid var(--asa-card-ring);
  border-radius: 1rem;
  background: var(--asa-bg-card);
}

.ro-card--accent {
  background: color-mix(in srgb, var(--asa-accent) 7%, var(--asa-bg-card));
  border-color: color-mix(in srgb, var(--asa-accent) 26%, transparent);
}

.ro-card__label {
  display: inline-flex;
  align-items: center;
  gap: 0.3125rem;
  font-size: 0.6875rem;
  font-weight: 700;
  color: var(--asa-label-2);
}

.ro-card__primary {
  font-size: 0.875rem;
  font-weight: 800;
  color: var(--asa-label);
}

.ro-card__text {
  font-size: 0.6875rem;
  color: var(--asa-label-2);
  line-height: 1.5;
}

.ro-card__text--danger {
  color: var(--asa-rose);
  font-weight: 700;
}

.ro-card__empty {
  font-size: 0.6875rem;
  color: var(--asa-label-3);
}

/* ─── Split panels ─── */
.ro-split {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(20rem, 1fr));
  gap: 1rem;
  align-items: start;
}

/* ─── Lists ─── */
.ro-list {
  display: flex;
  flex-direction: column;
  gap: 0.125rem;
  list-style: none;
}

.ro-list__row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
  padding: 0.4375rem 0;
  border-bottom: 1px dashed color-mix(in srgb, var(--asa-sep) 70%, transparent);
}

.ro-list__row:last-child {
  border-bottom: none;
}

.ro-list__main {
  display: flex;
  flex-direction: column;
  gap: 0.0625rem;
  min-width: 0;
}

.ro-list__ic {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 1.75rem;
  height: 1.75rem;
  flex-shrink: 0;
  border-radius: 0.5rem;
  background: var(--asa-indigo-soft);
  color: var(--asa-indigo);
}

.ro-list__title {
  font-size: 0.75rem;
  font-weight: 700;
  color: var(--asa-label);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.ro-list__meta {
  font-size: 0.625rem;
  color: var(--asa-label-3);
}

.ro-list__value {
  font-size: 0.8125rem;
  font-weight: 800;
  color: var(--asa-label);
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}

.ro-list__value--danger {
  color: var(--asa-rose);
}

.ro-list__unit {
  font-size: 0.5625rem;
  font-weight: 600;
  color: var(--asa-label-3);
}

.ro-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 0.3125rem;
  margin-bottom: 0.5rem;
}

.ro-tags__more {
  font-size: 0.625rem;
  font-weight: 700;
  color: var(--asa-label-3);
}

.ro-link {
  display: inline-flex;
  align-items: center;
  gap: 0.1875rem;
  font-size: 0.6875rem;
  font-weight: 700;
  color: var(--asa-accent-deep);
  cursor: pointer;
}

.ro-link:hover {
  opacity: 0.75;
}

/* ─── Quick actions ─── */
.ro-quick {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  padding: 0.875rem 1rem;
  border: 1px solid var(--asa-card-ring);
  border-radius: 1.125rem;
  background: var(--asa-bg-card);
}

.ro-quick__title {
  font-size: 0.6875rem;
  font-weight: 700;
  color: var(--asa-label-2);
}

.ro-quick__grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(9rem, 1fr));
  gap: 0.5rem;
}

.ro-quick__btn {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.5rem 0.625rem;
  border: 1px solid var(--asa-sep);
  border-radius: 0.75rem;
  background: color-mix(in srgb, var(--asa-label) 3%, transparent);
  color: var(--asa-label);
  font-size: 0.75rem;
  font-weight: 600;
  text-align: start;
  cursor: pointer;
  transition: border-color 160ms var(--ease-default), background 160ms var(--ease-default);
}

.ro-quick__btn:hover {
  border-color: color-mix(in srgb, var(--asa-accent) 40%, transparent);
  background: var(--asa-accent-soft);
}

.ro-quick__ic {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 1.75rem;
  height: 1.75rem;
  flex-shrink: 0;
  border-radius: 0.5rem;
}

.ro-quick__ic--orange {
  background: var(--asa-amber-soft);
  color: var(--asa-amber);
}

.ro-quick__ic--indigo {
  background: var(--asa-indigo-soft);
  color: var(--asa-indigo);
}

.ro-quick__ic--teal {
  background: var(--asa-accent-soft);
  color: var(--asa-accent-deep);
}

.ro-quick__ic--green {
  background: var(--asa-green-soft);
  color: var(--asa-green);
}

.ro-quick__ic--accent {
  background: var(--asa-accent-soft);
  color: var(--asa-accent-deep);
}

.ro-quick__btn--scribe {
  border-color: color-mix(in srgb, var(--asa-accent) 34%, transparent);
  background: color-mix(in srgb, var(--asa-accent) 6%, transparent);
  font-weight: 700;
}

@media (prefers-reduced-motion: reduce) {
  .ro-kpi,
  .ro-alert,
  .ro-quick__btn {
    transition: none;
  }
}
</style>
