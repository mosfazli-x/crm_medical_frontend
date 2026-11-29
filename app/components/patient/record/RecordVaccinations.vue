<template>
  <div class="rv-stack">
    <RecordPanel
      v-if="record.upcomingDoses.length"
      icon="mdi-needle"
      tone="amber"
      :title="t('patientRecord.panel.upcomingDoses')"
      :subtitle="t('patientRecord.panel.upcomingDosesDesc')"
      :count="record.upcomingDoses.length"
    >
      <ul class="rv-upcoming">
        <li v-for="dose in record.upcomingDoses" :key="dose.id">
          <span class="rv-upcoming__ic" aria-hidden="true">
            <v-icon size="15">mdi-calendar-clock</v-icon>
          </span>
          <span class="rv-upcoming__main">
            <span class="rv-upcoming__title">{{ dose.name }}</span>
            <span v-if="dose.dose" class="rv-upcoming__meta">
              {{ t('patientRecord.panel.dose') }} {{ dose.dose }}
            </span>
          </span>
          <span class="rv-upcoming__date">{{ formatJalaliDate(dose.nextDose) }}</span>
        </li>
      </ul>
    </RecordPanel>

    <RecordPanel
      icon="mdi-shield-plus-outline"
      tone="green"
      :title="t('patientRecord.panel.vaccinationRecord')"
      :subtitle="t('patientRecord.panel.vaccinationRecordDesc')"
      :count="record.vaccinations.length || null"
    >
      <div v-if="record.vaccinations.length" class="rv-tablewrap">
        <table class="rv-table">
          <thead>
            <tr>
              <th>{{ t('patientRecord.detailKeys.vaccineName') }}</th>
              <th>{{ t('patientRecord.panel.dose') }}</th>
              <th>{{ t('patientRecord.panel.date') }}</th>
              <th>{{ t('patientRecord.detailKeys.nextDoseDate') }}</th>
              <th>{{ t('patientRecord.detailKeys.manufacturer') }}</th>
              <th>{{ t('patientRecord.panel.status') }}</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="vaccination in record.vaccinations" :key="vaccination.id">
              <td>{{ vaccination.name || '—' }}</td>
              <td>{{ vaccination.dose || '—' }}</td>
              <td>{{ formatJalaliDate(vaccination.date) }}</td>
              <td>{{ formatJalaliDate(vaccination.nextDose) }}</td>
              <td>{{ vaccination.manufacturer || '—' }}</td>
              <td>
                <span class="asa-pill" :class="statusTone(vaccination.status)">
                  {{ statusLabel(vaccination.status) }}
                </span>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <RecordEmpty v-else :text="t('patientRecord.panel.noVaccinations')" icon="mdi-shield-plus-outline" />
    </RecordPanel>
  </div>
</template>

<script setup lang="ts">
import type { PatientRecordModel } from '~/composables/usePatientRecord'
import RecordPanel from '~/components/patient/record/RecordPanel.vue'
import RecordEmpty from '~/components/patient/record/RecordEmpty.vue'

defineProps<{ record: PatientRecordModel }>()

const { t } = useI18n()
const { formatJalaliDate } = useFormatting()

function statusLabel(status: string): string {
  const map: Record<string, string> = {
    completed: 'patientRecord.panel.statusCompleted',
    scheduled: 'patientRecord.panel.statusScheduled',
    missed: 'patientRecord.panel.statusMissed',
  }
  const key = map[status]
  return key ? t(key) : (status || '—')
}

function statusTone(status: string): string {
  if (status === 'completed') return 'asa-pill--green'
  if (status === 'missed') return 'asa-pill--rose'
  return 'asa-pill--amber'
}
</script>

<style scoped>
.rv-stack {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.rv-upcoming {
  display: flex;
  flex-direction: column;
  gap: 0.4375rem;
  list-style: none;
}

.rv-upcoming li {
  display: flex;
  align-items: center;
  gap: 0.625rem;
  padding: 0.5rem 0.625rem;
  border: 1px solid color-mix(in srgb, var(--asa-amber) 26%, transparent);
  border-radius: 0.75rem;
  background: var(--asa-amber-soft);
}

.rv-upcoming__ic {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 1.75rem;
  height: 1.75rem;
  flex-shrink: 0;
  border-radius: 0.5rem;
  background: color-mix(in srgb, var(--asa-amber) 16%, transparent);
  color: var(--asa-amber);
}

.rv-upcoming__main {
  display: flex;
  flex-direction: column;
  gap: 0.0625rem;
  flex: 1 1 auto;
  min-width: 0;
}

.rv-upcoming__title {
  font-size: 0.75rem;
  font-weight: 700;
  color: var(--asa-label);
}

.rv-upcoming__meta {
  font-size: 0.625rem;
  color: var(--asa-label-2);
}

.rv-upcoming__date {
  font-size: 0.6875rem;
  font-weight: 700;
  color: var(--asa-amber);
  white-space: nowrap;
}

.rv-tablewrap {
  overflow-x: auto;
}

.rv-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 0.75rem;
}

.rv-table th {
  padding: 0.4375rem 0.5rem;
  border-bottom: 1px solid var(--asa-sep);
  font-size: 0.625rem;
  font-weight: 700;
  color: var(--asa-label-3);
  text-align: start;
  white-space: nowrap;
}

.rv-table td {
  padding: 0.5rem;
  border-bottom: 1px dashed color-mix(in srgb, var(--asa-sep) 70%, transparent);
  color: var(--asa-label);
  font-weight: 600;
  white-space: nowrap;
}

.rv-table tbody tr:last-child td {
  border-bottom: none;
}
</style>
