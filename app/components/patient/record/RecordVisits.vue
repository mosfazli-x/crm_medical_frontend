<template>
  <RecordPanel
    icon="mdi-stethoscope"
    tone="teal"
    :title="t('patientRecord.panel.visits')"
    :subtitle="t('patientRecord.panel.visitsDesc')"
    :count="record.visits.length || null"
  >
    <template #actions>
      <button type="button" class="asa-btn asa-btn--ghost asa-btn--sm" @click="emit('timeline')">
        <v-icon size="15">mdi-timeline-text-outline</v-icon>
        <span>{{ t('patientRecord.sections.timeline') }}</span>
      </button>
    </template>

    <div v-if="record.visits.length" class="rvw-tablewrap">
      <table class="rvw-table">
        <thead>
          <tr>
            <th>{{ t('patientRecord.panel.date') }}</th>
            <th>{{ t('patientRecord.detailKeys.visitType') }}</th>
            <th>{{ t('patientRecord.panel.reason') }}</th>
            <th>{{ t('patientRecord.panel.status') }}</th>
            <th>{{ t('patientRecord.detailKeys.duration') }}</th>
            <th>{{ t('patientRecord.detailKeys.nextVisit') }}</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="visit in record.visits" :key="visit.id">
            <td>{{ formatJalaliDate(visit.date) }}</td>
            <td>{{ visit.type || '—' }}</td>
            <td class="rvw-table__reason">
              {{ visit.reason || '—' }}
              <span v-if="visit.notes" class="rvw-table__notes">{{ visit.notes }}</span>
            </td>
            <td>
              <span v-if="visit.status" class="asa-pill" :class="statusTone(visit.status)">
                {{ statusLabel(visit.status) }}
              </span>
              <span v-else>—</span>
            </td>
            <td>
              {{ visit.duration === null ? '—' : `${toPersianNum(visit.duration)} ${t('patientRecord.panel.minutes')}` }}
            </td>
            <td>{{ formatJalaliDate(visit.nextVisit) }}</td>
          </tr>
        </tbody>
      </table>
    </div>
    <RecordEmpty v-else :text="t('patientRecord.panel.noVisits')" icon="mdi-calendar-blank-outline" />
  </RecordPanel>
</template>

<script setup lang="ts">
import type { PatientRecordModel } from '~/composables/usePatientRecord'
import RecordPanel from '~/components/patient/record/RecordPanel.vue'
import RecordEmpty from '~/components/patient/record/RecordEmpty.vue'

defineProps<{ record: PatientRecordModel }>()
const emit = defineEmits<{ (e: 'timeline'): void }>()

const { t } = useI18n()
const { toPersianNum } = useLang()
const { formatJalaliDate } = useFormatting()

function statusLabel(status: string): string {
  const map: Record<string, string> = {
    scheduled: 'patientRecord.panel.statusScheduled',
    completed: 'patientRecord.panel.statusCompleted',
    cancelled: 'patientRecord.panel.statusCancelled',
    no_show: 'patientRecord.panel.statusNoShow',
  }
  const key = map[status]
  return key ? t(key) : status
}

function statusTone(status: string): string {
  if (status === 'completed') return 'asa-pill--green'
  if (status === 'cancelled' || status === 'no_show') return 'asa-pill--rose'
  return 'asa-pill--amber'
}
</script>

<style scoped>
.rvw-tablewrap {
  overflow-x: auto;
}

.rvw-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 0.75rem;
}

.rvw-table th {
  padding: 0.4375rem 0.5rem;
  border-bottom: 1px solid var(--asa-sep);
  font-size: 0.625rem;
  font-weight: 700;
  color: var(--asa-label-3);
  text-align: start;
  white-space: nowrap;
}

.rvw-table td {
  padding: 0.5625rem 0.5rem;
  border-bottom: 1px dashed color-mix(in srgb, var(--asa-sep) 70%, transparent);
  color: var(--asa-label);
  font-weight: 600;
  vertical-align: top;
  white-space: nowrap;
}

.rvw-table tbody tr:last-child td {
  border-bottom: none;
}

.rvw-table__reason {
  max-width: 20rem;
  white-space: normal;
}

.rvw-table__notes {
  margin-top: 0.1875rem;
  font-size: 0.625rem;
  font-weight: 500;
  color: var(--asa-label-3);
  line-height: 1.6;
  overflow: hidden;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
}
</style>
