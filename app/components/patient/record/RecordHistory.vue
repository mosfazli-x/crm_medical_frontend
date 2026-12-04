<template>
  <div class="rh">
    <RecordPanel
      icon="mdi-alert-triangle-outline"
      tone="rose"
      :title="t('patientRecord.clinical.allergies')"
      :count="record.allergies.length || null"
    >
      <template #actions>
        <button type="button" class="asa-btn asa-btn--ghost asa-btn--sm" @click="emit('edit')">
          <v-icon size="15">mdi-pencil-outline</v-icon>
          <span>{{ t('patientRecord.editRecord') }}</span>
        </button>
      </template>
      <div v-if="record.allergies.length" class="rh-tags">
        <span v-for="allergy in record.allergies" :key="allergy.id" class="asa-pill asa-pill--rose">
          {{ allergy.substance }}
          <span v-if="allergy.severity" class="rh-pill__sub">{{ allergy.severity }}</span>
        </span>
      </div>
      <RecordEmpty v-else :text="t('patientRecord.clinical.emptyAllergies')" icon="mdi-shield-check-outline" />
    </RecordPanel>

    <RecordPanel
      icon="mdi-heart-pulse"
      tone="amber"
      :title="t('patientRecord.clinical.problems')"
      :count="record.activeDiseases.length || null"
    >
      <ul v-if="record.activeDiseases.length" class="rh-list">
        <li v-for="disease in record.activeDiseases" :key="disease.id">
          <span class="rh-list__title">{{ disease.name }}</span>
          <span v-if="disease.diagnosedAt" class="rh-list__meta">{{ formatJalaliDate(disease.diagnosedAt) }}</span>
          <span v-else class="rh-list__meta">{{ t('patientRecord.panel.ongoing') }}</span>
        </li>
      </ul>
      <RecordEmpty v-else :text="t('patientRecord.clinical.emptyProblems')" icon="mdi-heart-outline" />

      <template v-if="resolvedDiseases.length">
        <p class="rh-subhead">{{ t('patientRecord.panel.resolved') }}</p>
        <ul class="rh-list rh-list--muted">
          <li v-for="disease in resolvedDiseases" :key="disease.id">
            <span class="rh-list__title">{{ disease.name }}</span>
            <span class="rh-list__meta">{{ formatJalaliDate(disease.diagnosedAt) }}</span>
          </li>
        </ul>
      </template>
    </RecordPanel>

    <RecordPanel
      icon="mdi-pill"
      tone="green"
      :title="t('patientRecord.overview.medications')"
      :count="record.currentMedications.length || null"
    >
      <ul v-if="record.currentMedications.length" class="rh-list">
        <li v-for="medication in record.currentMedications" :key="medication.id">
          <span class="rh-list__title">{{ medication.name }}</span>
          <span v-if="medication.dosage" class="rh-list__meta" dir="ltr">{{ medication.dosage }}</span>
          <span v-else class="rh-list__meta">{{ t('patientRecord.panel.current') }}</span>
        </li>
      </ul>
      <RecordEmpty v-else :text="t('patientRecord.overview.noMedications')" icon="mdi-pill-off" />

      <template v-if="pastMedications.length">
        <p class="rh-subhead">{{ t('patientRecord.panel.pastMedications') }}</p>
        <ul class="rh-list rh-list--muted">
          <li v-for="medication in pastMedications" :key="medication.id">
            <span class="rh-list__title">{{ medication.name }}</span>
            <span v-if="medication.dosage" class="rh-list__meta" dir="ltr">{{ medication.dosage }}</span>
          </li>
        </ul>
      </template>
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
const { formatJalaliDate } = useFormatting()

const resolvedDiseases = computed(() => props.record.diseases.filter(item => !item.isActive))
const pastMedications = computed(() => props.record.medications.filter(item => !item.isCurrent))
</script>

<style scoped>
.rh {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(19rem, 1fr));
  gap: 1rem;
  align-items: start;
}

.rh-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 0.375rem;
}

.rh-pill__sub {
  opacity: 0.8;
  font-size: 0.5625rem;
}

.rh-list {
  display: flex;
  flex-direction: column;
  gap: 0.4375rem;
  list-style: none;
}

.rh-list li {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 0.75rem;
  min-width: 0;
}

.rh-list__title {
  font-size: 0.75rem;
  font-weight: 700;
  color: var(--asa-label);
  overflow-wrap: anywhere;
}

.rh-list__meta {
  font-size: 0.6875rem;
  color: var(--asa-label-3);
  white-space: nowrap;
}

.rh-list--muted .rh-list__title {
  color: var(--asa-label-2);
  font-weight: 600;
}

.rh-subhead {
  margin: 0.75rem 0 0.375rem;
  padding-top: 0.5rem;
  border-top: 1px dashed var(--asa-sep);
  font-size: 0.625rem;
  font-weight: 700;
  letter-spacing: 0.02em;
  color: var(--asa-label-3);
}
</style>
