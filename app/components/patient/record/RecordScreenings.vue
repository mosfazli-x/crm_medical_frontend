<template>
  <div class="rs-stack">
    <RecordPanel
      icon="mdi-shield-check-outline"
      tone="indigo"
      :title="t('patientRecord.panel.screeningSchedules')"
      :subtitle="t('patientRecord.panel.screeningSchedulesDesc')"
      :count="record.schedules.length || null"
    >
      <template v-if="record.overdueSchedules.length" #actions>
        <span class="asa-pill asa-pill--rose">
          {{ t('patientRecord.panel.overdueCount', { count: toPersianNum(record.overdueSchedules.length) }) }}
        </span>
      </template>

      <ul v-if="orderedSchedules.length" class="rs-list">
        <li
          v-for="schedule in orderedSchedules"
          :key="schedule.id"
          class="rs-row"
          :class="{ 'rs-row--overdue': schedule.overdue }"
        >
          <span class="rs-row__ic" aria-hidden="true">
            <v-icon size="15">{{ schedule.overdue ? 'mdi-clock-alert-outline' : 'mdi-calendar-check-outline' }}</v-icon>
          </span>
          <span class="rs-row__main">
            <span class="rs-row__title">{{ screeningLabel(schedule.type) }}</span>
            <span class="rs-row__meta">{{ formatJalaliDate(schedule.dueDate) }}</span>
          </span>
          <span v-if="schedule.riskLevel" class="rs-row__risk">{{ schedule.riskLevel }}</span>
          <span class="asa-pill" :class="statusTone(schedule.status, schedule.overdue)">
            {{ statusLabel(schedule.status, schedule.overdue) }}
          </span>
        </li>
      </ul>
      <RecordEmpty v-else :text="t('patientRecord.clinical.emptyScreenings')" icon="mdi-shield-check-outline" />
    </RecordPanel>

    <RecordPanel
      icon="mdi-clipboard-check-outline"
      tone="teal"
      :title="t('patientRecord.panel.screeningResults')"
      :subtitle="t('patientRecord.panel.screeningResultsDesc')"
      :count="record.screeningResults.length || null"
    >
      <div v-if="record.screeningResults.length" class="rs-tablewrap">
        <table class="rs-table">
          <thead>
            <tr>
              <th>{{ t('patientRecord.detailKeys.screeningType') }}</th>
              <th>{{ t('patientRecord.panel.performedDate') }}</th>
              <th>{{ t('patientRecord.detailKeys.result') }}</th>
              <th>{{ t('patientRecord.panel.nextDue') }}</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="result in record.screeningResults" :key="result.id">
              <td>{{ screeningLabel(result.type) }}</td>
              <td>{{ formatJalaliDate(result.performedDate) }}</td>
              <td>{{ result.result || '—' }}</td>
              <td>{{ formatJalaliDate(result.nextDueDate) }}</td>
            </tr>
          </tbody>
        </table>
      </div>
      <RecordEmpty v-else :text="t('patientRecord.panel.noScreeningResults')" icon="mdi-clipboard-text-outline" />
    </RecordPanel>
  </div>
</template>

<script setup lang="ts">
import type { PatientRecordModel } from '~/composables/usePatientRecord'
import RecordPanel from '~/components/patient/record/RecordPanel.vue'
import RecordEmpty from '~/components/patient/record/RecordEmpty.vue'

const props = defineProps<{ record: PatientRecordModel }>()

const { t } = useI18n()
const { toPersianNum } = useLang()
const { formatJalaliDate } = useFormatting()

const orderedSchedules = computed(() => [
  ...props.record.overdueSchedules,
  ...props.record.upcomingSchedules,
  ...props.record.schedules.filter(item => item.status === 'completed' || item.status === 'cancelled'),
])

function screeningLabel(type: string): string {
  if (!type) return '—'
  const key = `screening.screeningTypes.${type}`
  const label = t(key)
  return label === key ? type : label
}

function statusLabel(status: string, overdue: boolean): string {
  if (overdue) return t('patientRecord.panel.statusOverdue')
  const map: Record<string, string> = {
    pending: 'patientRecord.panel.statusPending',
    completed: 'patientRecord.panel.statusCompleted',
    cancelled: 'patientRecord.panel.statusCancelled',
  }
  const key = map[status]
  return key ? t(key) : (status || t('patientRecord.panel.statusPending'))
}

function statusTone(status: string, overdue: boolean): string {
  if (overdue) return 'asa-pill--rose'
  if (status === 'completed') return 'asa-pill--green'
  if (status === 'cancelled') return 'pf-pill--neutral'
  return 'asa-pill--amber'
}
</script>

<style scoped>
.rs-stack {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.rs-list {
  display: flex;
  flex-direction: column;
  gap: 0.4375rem;
  list-style: none;
}

.rs-row {
  display: flex;
  align-items: center;
  gap: 0.625rem;
  padding: 0.5rem 0.625rem;
  border: 1px solid var(--asa-sep);
  border-radius: 0.75rem;
  background: color-mix(in srgb, var(--asa-label) 3%, transparent);
}

.rs-row--overdue {
  border-color: color-mix(in srgb, var(--asa-rose) 30%, transparent);
  background: var(--asa-rose-soft);
}

.rs-row__ic {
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

.rs-row--overdue .rs-row__ic {
  background: color-mix(in srgb, var(--asa-rose) 16%, transparent);
  color: var(--asa-rose);
}

.rs-row__main {
  display: flex;
  flex-direction: column;
  gap: 0.0625rem;
  flex: 1 1 auto;
  min-width: 0;
}

.rs-row__title {
  font-size: 0.75rem;
  font-weight: 700;
  color: var(--asa-label);
}

.rs-row__meta {
  font-size: 0.625rem;
  color: var(--asa-label-3);
}

.rs-row__risk {
  font-size: 0.5625rem;
  font-weight: 700;
  color: var(--asa-label-3);
  text-transform: uppercase;
}

.rs-tablewrap {
  overflow-x: auto;
}

.rs-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 0.75rem;
}

.rs-table th {
  padding: 0.4375rem 0.5rem;
  border-bottom: 1px solid var(--asa-sep);
  font-size: 0.625rem;
  font-weight: 700;
  color: var(--asa-label-3);
  text-align: start;
  white-space: nowrap;
}

.rs-table td {
  padding: 0.5rem;
  border-bottom: 1px dashed color-mix(in srgb, var(--asa-sep) 70%, transparent);
  color: var(--asa-label);
  font-weight: 600;
}

.rs-table tbody tr:last-child td {
  border-bottom: none;
}
</style>
