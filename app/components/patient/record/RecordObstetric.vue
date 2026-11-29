<template>
  <div class="ro-stack">
    <RecordPanel
      icon="mdi-human-pregnant"
      tone="rose"
      :title="t('patientRecord.panel.obstetricSummary')"
      :subtitle="t('patientRecord.panel.obstetricSummaryDesc')"
    >
      <template #actions>
        <button type="button" class="asa-btn asa-btn--ghost asa-btn--sm" @click="emit('edit')">
          <v-icon size="15">mdi-pencil-outline</v-icon>
          <span>{{ t('patientRecord.editRecord') }}</span>
        </button>
      </template>

      <div class="ro-tiles">
        <div v-for="tile in summaryTiles" :key="tile.label" class="ro-tile">
          <span class="ro-tile__value">{{ tile.value === null ? '—' : toPersianNum(tile.value) }}</span>
          <span class="ro-tile__label">{{ tile.label }}</span>
        </div>
      </div>
    </RecordPanel>

    <RecordPanel
      icon="mdi-baby-face-outline"
      tone="indigo"
      :title="t('patientRecord.panel.pregnancies')"
      :count="record.pregnancies.length || null"
    >
      <div v-if="record.pregnancies.length" class="ro-pregs">
        <article v-for="pregnancy in record.pregnancies" :key="pregnancy.id" class="ro-preg">
          <header class="ro-preg__head">
            <span class="ro-preg__title">
              {{ t('patientRecord.panel.gravidaN', { n: toPersianNum(pregnancy.gravida ?? '—') }) }}
            </span>
            <span class="asa-pill" :class="statusTone(pregnancy.status)">{{ statusLabel(pregnancy.status) }}</span>
          </header>

          <dl class="ro-preg__grid">
            <div>
              <dt>{{ t('patientRecord.detailKeys.lmp') }}</dt>
              <dd>{{ formatJalaliDate(pregnancy.lmp) }}</dd>
            </div>
            <div>
              <dt>{{ t('patientRecord.detailKeys.edd') }}</dt>
              <dd>{{ formatJalaliDate(pregnancy.edd) }}</dd>
            </div>
            <div>
              <dt>{{ t('patientRecord.panel.gestationalAge') }}</dt>
              <dd>{{ gestationalAge(pregnancy) }}</dd>
            </div>
            <div>
              <dt>{{ t('patientRecord.panel.outcome') }}</dt>
              <dd>{{ pregnancy.outcome || '—' }}</dd>
            </div>
            <div>
              <dt>{{ t('patientRecord.panel.deliveryMethod') }}</dt>
              <dd>{{ pregnancy.deliveryMethod || '—' }}</dd>
            </div>
            <div>
              <dt>{{ t('patientRecord.panel.endDate') }}</dt>
              <dd>{{ formatJalaliDate(pregnancy.endDate) }}</dd>
            </div>
          </dl>

          <p v-if="pregnancy.complications || pregnancy.newborns" class="ro-preg__meta">
            <span v-if="pregnancy.complications">
              {{ t('patientRecord.panel.complications') }}: {{ toPersianNum(pregnancy.complications) }}
            </span>
            <span v-if="pregnancy.newborns">
              {{ t('patientRecord.panel.newborns') }}: {{ toPersianNum(pregnancy.newborns) }}
            </span>
          </p>

          <p v-if="pregnancy.notes" class="ro-preg__notes">{{ pregnancy.notes }}</p>
        </article>
      </div>
      <RecordEmpty v-else :text="t('patientRecord.panel.noPregnancies')" icon="mdi-baby-face-outline" />
    </RecordPanel>

    <RecordPanel
      v-if="record.prenatalVisits.length"
      icon="mdi-calendar-heart"
      tone="teal"
      :title="t('patientRecord.panel.prenatalVisits')"
      :count="record.prenatalVisits.length"
    >
      <div class="ro-tablewrap">
        <table class="ro-table">
          <thead>
            <tr>
              <th>{{ t('patientRecord.panel.visitDate') }}</th>
              <th>{{ t('patientRecord.panel.gestationalAge') }}</th>
              <th>{{ t('patientRecord.panel.weight') }}</th>
              <th>{{ t('patientRecord.panel.bloodPressure') }}</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="visit in record.prenatalVisits" :key="visit.id">
              <td>{{ formatJalaliDate(visit.date) }}</td>
              <td>{{ visit.gestationalAge || '—' }}</td>
              <td>{{ visit.weight || '—' }}</td>
              <td dir="ltr">{{ visit.bloodPressure || '—' }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </RecordPanel>

    <RecordPanel
      v-if="record.postpartum"
      icon="mdi-mother-heart"
      tone="amber"
      :title="t('patientRecord.panel.postpartum')"
    >
      <dl class="pf-info-grid">
        <div class="pf-info-cell">
          <dt class="pf-info-label">{{ t('patientRecord.panel.deliveryDate') }}</dt>
          <dd class="pf-info-value">{{ formatJalaliDate(record.postpartum.deliveryDate) }}</dd>
        </div>
        <div class="pf-info-cell">
          <dt class="pf-info-label">{{ t('patientRecord.panel.feedingMethod') }}</dt>
          <dd class="pf-info-value">{{ record.postpartum.feedingMethod || '—' }}</dd>
        </div>
        <div class="pf-info-cell pf-info-cell--full">
          <dt class="pf-info-label">{{ t('patientRecord.panel.complicationsLabel') }}</dt>
          <dd class="pf-info-value">{{ record.postpartum.complications || '—' }}</dd>
        </div>
        <div v-if="record.postpartum.notes" class="pf-info-cell pf-info-cell--full">
          <dt class="pf-info-label">{{ t('patientRecord.detailKeys.notes') }}</dt>
          <dd class="pf-info-value">{{ record.postpartum.notes }}</dd>
        </div>
      </dl>
    </RecordPanel>
  </div>
</template>

<script setup lang="ts">
import type { PatientRecordModel, RecordPregnancy } from '~/composables/usePatientRecord'
import RecordPanel from '~/components/patient/record/RecordPanel.vue'
import RecordEmpty from '~/components/patient/record/RecordEmpty.vue'

const props = defineProps<{ record: PatientRecordModel }>()
const emit = defineEmits<{ (e: 'edit'): void }>()

const { t } = useI18n()
const { toPersianNum } = useLang()
const { formatJalaliDate } = useFormatting()

const summaryTiles = computed(() => {
  const summary = props.record.reproductiveSummary
  return [
    { label: t('patientRecord.clinical.gravida'), value: summary.gravida },
    { label: t('patientRecord.clinical.para'), value: summary.para },
    { label: t('patientRecord.clinical.abortus'), value: summary.abortus },
    { label: t('patientRecord.clinical.ectopic'), value: summary.ectopics },
    { label: t('patientRecord.clinical.liveBirths'), value: summary.liveBirths },
    { label: t('patientRecord.panel.preterm'), value: summary.pretermBirths },
    { label: t('patientRecord.panel.stillbirths'), value: summary.stillbirths },
    { label: t('patientRecord.clinical.cesarean'), value: summary.cSections },
    { label: t('patientRecord.clinical.vaginal'), value: summary.vaginalDeliveries },
  ]
})

function gestationalAge(pregnancy: RecordPregnancy): string {
  if (pregnancy.weeks === null) return '—'
  const days = pregnancy.days ?? 0
  return days > 0
    ? `${toPersianNum(pregnancy.weeks)} + ${toPersianNum(days)} ${t('patientRecord.panel.week')}`
    : `${toPersianNum(pregnancy.weeks)} ${t('patientRecord.panel.week')}`
}

function statusLabel(status: string): string {
  if (!status) return '—'
  const key = `patientRecord.panel.pregnancyStatus.${status}`
  const label = t(key)
  return label === key ? status : label
}

function statusTone(status: string): string {
  if (['active', 'ongoing', 'pregnant', 'current'].includes(status)) return 'asa-pill--teal'
  if (['completed', 'delivered', 'live_birth'].includes(status)) return 'asa-pill--green'
  if (['abortion', 'miscarriage', 'ectopic', 'stillbirth'].includes(status)) return 'asa-pill--rose'
  return 'pf-pill--neutral'
}
</script>

<style scoped>
.ro-stack {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.ro-tiles {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(4.5rem, 1fr));
  gap: 0.5rem;
}

.ro-tile {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.0625rem;
  padding: 0.5rem 0.25rem;
  border-radius: 0.75rem;
  background: color-mix(in srgb, var(--asa-accent) 8%, transparent);
}

.ro-tile__value {
  font-size: 1rem;
  font-weight: 800;
  line-height: 1.1;
  color: var(--asa-accent-deep);
  font-variant-numeric: tabular-nums;
}

.ro-tile__label {
  font-size: 0.5625rem;
  font-weight: 600;
  color: var(--asa-label-2);
  text-align: center;
}

.ro-pregs {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(17rem, 1fr));
  gap: 0.75rem;
}

.ro-preg {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  padding: 0.75rem 0.8125rem;
  border: 1px solid var(--asa-sep);
  border-radius: 0.875rem;
  background: color-mix(in srgb, var(--asa-label) 3%, transparent);
}

.ro-preg__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem;
}

.ro-preg__title {
  font-size: 0.8125rem;
  font-weight: 800;
  color: var(--asa-label);
}

.ro-preg__grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 0.4375rem 0.75rem;
}

.ro-preg__grid dt {
  font-size: 0.5625rem;
  font-weight: 600;
  color: var(--asa-label-3);
}

.ro-preg__grid dd {
  font-size: 0.75rem;
  font-weight: 700;
  color: var(--asa-label);
}

.ro-preg__meta {
  display: flex;
  flex-wrap: wrap;
  gap: 0.625rem;
  font-size: 0.625rem;
  color: var(--asa-label-2);
}

.ro-preg__notes {
  font-size: 0.6875rem;
  line-height: 1.65;
  color: var(--asa-label-2);
  white-space: pre-wrap;
}

.ro-tablewrap {
  overflow-x: auto;
}

.ro-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 0.75rem;
}

.ro-table th {
  padding: 0.4375rem 0.5rem;
  border-bottom: 1px solid var(--asa-sep);
  font-size: 0.625rem;
  font-weight: 700;
  color: var(--asa-label-3);
  text-align: start;
  white-space: nowrap;
}

.ro-table td {
  padding: 0.5rem;
  border-bottom: 1px dashed color-mix(in srgb, var(--asa-sep) 70%, transparent);
  color: var(--asa-label);
  font-weight: 600;
  white-space: nowrap;
}

.ro-table tbody tr:last-child td {
  border-bottom: none;
}
</style>
