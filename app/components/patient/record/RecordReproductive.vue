<template>
  <div class="rr-stack">
    <div class="rr-split">
      <RecordPanel
        icon="mdi-calendar-heart"
        tone="rose"
        :title="t('patientRecord.panel.menstrual')"
        :subtitle="t('patientRecord.panel.menstrualDesc')"
      >
        <template #actions>
          <button type="button" class="asa-btn asa-btn--ghost asa-btn--sm" @click="emit('edit')">
            <v-icon size="15">mdi-pencil-outline</v-icon>
            <span>{{ t('patientRecord.editRecord') }}</span>
          </button>
        </template>
        <dl v-if="record.menstrual" class="pf-info-grid">
          <div class="pf-info-cell">
            <dt class="pf-info-label">{{ t('patientRecord.panel.menarche') }}</dt>
            <dd class="pf-info-value">{{ value(record.menstrual.menarcheAge) }}</dd>
          </div>
          <div class="pf-info-cell">
            <dt class="pf-info-label">{{ t('patientRecord.panel.cycleLength') }}</dt>
            <dd class="pf-info-value">{{ cycleLength }}</dd>
          </div>
          <div class="pf-info-cell">
            <dt class="pf-info-label">{{ t('patientRecord.panel.flowDuration') }}</dt>
            <dd class="pf-info-value">{{ value(record.menstrual.flowDuration) }}</dd>
          </div>
          <div class="pf-info-cell">
            <dt class="pf-info-label">{{ t('patientRecord.detailKeys.lmp') }}</dt>
            <dd class="pf-info-value">{{ formatJalaliDate(record.menstrual.lmpDate) }}</dd>
          </div>
          <div class="pf-info-cell">
            <dt class="pf-info-label">{{ t('patientRecord.panel.flowSeverity') }}</dt>
            <dd class="pf-info-value">{{ record.menstrual.flowSeverity || '—' }}</dd>
          </div>
          <div class="pf-info-cell">
            <dt class="pf-info-label">{{ t('patientRecord.panel.dysmenorrhea') }}</dt>
            <dd class="pf-info-value">
              {{ record.menstrual.dysmenorrheaSeverity || '—' }}
              <span v-if="record.menstrual.dysmenorrheaVas !== null" class="rr-muted">
                (VAS {{ toPersianNum(record.menstrual.dysmenorrheaVas) }})
              </span>
            </dd>
          </div>
          <div class="pf-info-cell">
            <dt class="pf-info-label">{{ t('patientRecord.panel.pmsPmdd') }}</dt>
            <dd class="pf-info-value">{{ record.menstrual.pmsPmdd || '—' }}</dd>
          </div>
          <div class="pf-info-cell">
            <dt class="pf-info-label">{{ t('patientRecord.panel.intermenstrualBleeding') }}</dt>
            <dd class="pf-info-value">{{ record.menstrual.intermenstrualBleeding || '—' }}</dd>
          </div>
          <div v-if="record.menstrual.notes" class="pf-info-cell pf-info-cell--full">
            <dt class="pf-info-label">{{ t('patientRecord.detailKeys.notes') }}</dt>
            <dd class="pf-info-value">{{ record.menstrual.notes }}</dd>
          </div>
        </dl>
        <RecordEmpty v-else :text="t('patientRecord.panel.noMenstrual')" icon="mdi-calendar-heart" />
      </RecordPanel>

      <RecordPanel
        icon="mdi-account-heart-outline"
        tone="indigo"
        :title="t('patientRecord.panel.sexual')"
        :subtitle="t('patientRecord.panel.sexualDesc')"
      >
        <dl v-if="record.sexual" class="pf-info-grid">
          <div class="pf-info-cell">
            <dt class="pf-info-label">{{ t('patientRecord.panel.sexuallyActive') }}</dt>
            <dd class="pf-info-value">{{ yesNo(record.sexual.isActive) }}</dd>
          </div>
          <div class="pf-info-cell">
            <dt class="pf-info-label">{{ t('patientRecord.panel.partnersCount') }}</dt>
            <dd class="pf-info-value">{{ value(record.sexual.partnersCount) }}</dd>
          </div>
          <div class="pf-info-cell">
            <dt class="pf-info-label">{{ t('patientRecord.panel.dyspareunia') }}</dt>
            <dd class="pf-info-value">{{ record.sexual.dyspareunia || '—' }}</dd>
          </div>
          <div v-if="record.sexual.notes" class="pf-info-cell pf-info-cell--full">
            <dt class="pf-info-label">{{ t('patientRecord.detailKeys.notes') }}</dt>
            <dd class="pf-info-value">{{ record.sexual.notes }}</dd>
          </div>
        </dl>
        <RecordEmpty v-else :text="t('patientRecord.panel.noSexual')" icon="mdi-account-heart-outline" />
      </RecordPanel>
    </div>

    <div class="rr-split">
      <RecordPanel
        icon="mdi-medical-bag"
        tone="amber"
        :title="t('patientRecord.panel.surgeries')"
        :count="record.surgeries.length || null"
      >
        <div v-if="record.surgeries.length" class="rr-tablewrap">
          <table class="rr-table">
            <thead>
              <tr>
                <th>{{ t('patientRecord.panel.surgeryType') }}</th>
                <th>{{ t('patientRecord.panel.date') }}</th>
                <th>{{ t('patientRecord.panel.hospital') }}</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="surgery in record.surgeries" :key="surgery.id">
                <td>{{ surgery.type || '—' }}</td>
                <td>{{ formatJalaliDate(surgery.date) }}</td>
                <td>{{ surgery.hospital || '—' }}</td>
              </tr>
            </tbody>
          </table>
        </div>
        <RecordEmpty v-else :text="t('patientRecord.panel.noSurgeries')" icon="mdi-medical-bag" />
      </RecordPanel>

      <RecordPanel
        icon="mdi-shield-half-full"
        tone="teal"
        :title="t('patientRecord.panel.contraceptives')"
        :count="record.contraceptives.length || null"
      >
        <ul v-if="record.contraceptives.length" class="rr-list">
          <li v-for="method in record.contraceptives" :key="method.id">
            <span class="rr-list__main">
              <span class="rr-list__title">{{ method.method || '—' }}</span>
              <span class="rr-list__meta">
                {{ formatJalaliDate(method.startDate) }}
                <template v-if="method.endDate"> — {{ formatJalaliDate(method.endDate) }}</template>
              </span>
            </span>
            <span v-if="method.isCurrent" class="asa-pill asa-pill--green">{{ t('patientRecord.panel.current') }}</span>
          </li>
        </ul>
        <RecordEmpty v-else :text="t('patientRecord.panel.noContraceptives')" icon="mdi-shield-off-outline" />
      </RecordPanel>
    </div>

    <RecordPanel
      icon="mdi-family-tree"
      tone="green"
      :title="t('patientRecord.panel.familyHistory')"
      :count="record.familyHistory.length || null"
    >
      <div v-if="record.familyHistory.length" class="rr-tablewrap">
        <table class="rr-table">
          <thead>
            <tr>
              <th>{{ t('patientRecord.panel.relationship') }}</th>
              <th>{{ t('patientRecord.panel.condition') }}</th>
              <th>{{ t('patientRecord.panel.ageAtDiagnosis') }}</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="item in record.familyHistory" :key="item.id">
              <td>{{ item.relationship || '—' }}</td>
              <td>{{ item.condition || '—' }}</td>
              <td>{{ value(item.ageAtDiagnosis) }}</td>
            </tr>
          </tbody>
        </table>
      </div>
      <RecordEmpty v-else :text="t('patientRecord.panel.noFamilyHistory')" icon="mdi-family-tree" />
    </RecordPanel>
  </div>
</template>

<script setup lang="ts">
import type { PatientRecordModel } from '~/composables/usePatientRecord'
import RecordPanel from '~/components/patient/record/RecordPanel.vue'
import RecordEmpty from '~/components/patient/record/RecordEmpty.vue'

const props = defineProps<{ record: PatientRecordModel }>()
const emit = defineEmits<{ (e: 'edit'): void }>()

const { t } = useI18n()
const { toPersianNum } = useLang()
const { formatJalaliDate } = useFormatting()

function value(input: number | null): string {
  return input === null ? '—' : toPersianNum(input)
}

function yesNo(input: boolean | null): string {
  if (input === null) return '—'
  return input ? t('patientRecord.yes') : t('patientRecord.no')
}

const cycleLength = computed(() => {
  const menstrual = props.record.menstrual
  if (!menstrual) return '—'
  if (menstrual.cycleLength === null) return '—'
  if (menstrual.cycleLengthMax !== null && menstrual.cycleLengthMax !== menstrual.cycleLength) {
    return `${toPersianNum(menstrual.cycleLength)}–${toPersianNum(menstrual.cycleLengthMax)}`
  }
  return toPersianNum(menstrual.cycleLength)
})
</script>

<style scoped>
.rr-stack {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.rr-split {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(19rem, 1fr));
  gap: 1rem;
  align-items: start;
}

.rr-muted {
  color: var(--asa-label-3);
  font-weight: 500;
}

.rr-tablewrap {
  overflow-x: auto;
}

.rr-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 0.75rem;
}

.rr-table th {
  padding: 0.4375rem 0.5rem;
  border-bottom: 1px solid var(--asa-sep);
  font-size: 0.625rem;
  font-weight: 700;
  color: var(--asa-label-3);
  text-align: start;
  white-space: nowrap;
}

.rr-table td {
  padding: 0.5rem;
  border-bottom: 1px dashed color-mix(in srgb, var(--asa-sep) 70%, transparent);
  color: var(--asa-label);
  font-weight: 600;
}

.rr-table tbody tr:last-child td {
  border-bottom: none;
}

.rr-list {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  list-style: none;
}

.rr-list li {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
  padding-bottom: 0.4375rem;
  border-bottom: 1px dashed color-mix(in srgb, var(--asa-sep) 70%, transparent);
}

.rr-list li:last-child {
  border-bottom: none;
  padding-bottom: 0;
}

.rr-list__main {
  display: flex;
  flex-direction: column;
  gap: 0.0625rem;
  min-width: 0;
}

.rr-list__title {
  font-size: 0.75rem;
  font-weight: 700;
  color: var(--asa-label);
}

.rr-list__meta {
  font-size: 0.625rem;
  color: var(--asa-label-3);
}
</style>
