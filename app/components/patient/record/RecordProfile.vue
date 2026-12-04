<template>
  <div class="rp-stack">
    <RecordPanel
      icon="mdi-account-details-outline"
      :title="t('patientRecord.panel.personalInfo')"
      :subtitle="t('patientRecord.panel.personalInfoDesc')"
    >
      <template #actions>
        <button type="button" class="asa-btn asa-btn--ghost asa-btn--sm" @click="emit('edit')">
          <v-icon size="15">mdi-pencil-outline</v-icon>
          <span>{{ t('patientRecord.editRecord') }}</span>
        </button>
      </template>

      <dl class="pf-info-grid">
        <div class="pf-info-cell">
          <dt class="pf-info-label">{{ t('patientRecord.firstName') }}</dt>
          <dd class="pf-info-value">{{ record.identity.firstName || '—' }}</dd>
        </div>
        <div class="pf-info-cell">
          <dt class="pf-info-label">{{ t('patientRecord.lastName') }}</dt>
          <dd class="pf-info-value">{{ record.identity.lastName || '—' }}</dd>
        </div>
        <div class="pf-info-cell">
          <dt class="pf-info-label">{{ t('patientRecord.nationalId') }}</dt>
          <dd class="pf-info-value" dir="ltr">{{ record.identity.nationalId || '—' }}</dd>
        </div>
        <div class="pf-info-cell">
          <dt class="pf-info-label">{{ t('patientRecord.phone') }}</dt>
          <dd class="pf-info-value">
            <a v-if="record.identity.phone" class="rp-link" :href="`tel:${record.identity.phone}`" dir="ltr">
              {{ record.identity.phone }}
            </a>
            <span v-else>—</span>
          </dd>
        </div>
        <div class="pf-info-cell">
          <dt class="pf-info-label">{{ t('patientRecord.birthDate') }}</dt>
          <dd class="pf-info-value">
            {{ formatJalaliDate(record.identity.birthDate) }}
            <span v-if="record.identity.age !== null" class="rp-muted">
              ({{ toPersianNum(record.identity.age) }} {{ t('patientRecord.yearsOld') }})
            </span>
            <span v-if="record.identity.birthDateExact === false" class="rp-muted">
              · {{ t('patients.approxDob') }}
            </span>
          </dd>
        </div>
        <div class="pf-info-cell">
          <dt class="pf-info-label">{{ t('patientRecord.maritalStatus') }}</dt>
          <dd class="pf-info-value">{{ maritalLabel || '—' }}</dd>
        </div>
        <div class="pf-info-cell">
          <dt class="pf-info-label">{{ t('patientRecord.insuranceType') }}</dt>
          <dd class="pf-info-value">{{ record.identity.insuranceLabel || '—' }}</dd>
        </div>
        <div class="pf-info-cell">
          <dt class="pf-info-label">{{ t('patientRecord.insuranceCode') }}</dt>
          <dd class="pf-info-value" dir="ltr">{{ record.identity.insuranceCode || '—' }}</dd>
        </div>
        <div class="pf-info-cell pf-info-cell--full">
          <dt class="pf-info-label">{{ t('basicInfo.address') }}</dt>
          <dd class="pf-info-value">{{ record.identity.address || '—' }}</dd>
        </div>
        <div class="pf-info-cell">
          <dt class="pf-info-label">{{ t('patientRecord.registeredAt') }}</dt>
          <dd class="pf-info-value">{{ formatJalaliDate(record.identity.createdAt) }}</dd>
        </div>
        <div class="pf-info-cell">
          <dt class="pf-info-label">{{ t('patientRecord.panel.lastUpdated') }}</dt>
          <dd class="pf-info-value">{{ formatJalaliDate(record.identity.updatedAt) }}</dd>
        </div>
      </dl>
    </RecordPanel>

    <RecordPanel
      icon="mdi-run"
      tone="green"
      :title="t('patientRecord.panel.lifestyle')"
      :subtitle="t('patientRecord.panel.lifestyleDesc')"
    >
      <dl class="pf-info-grid">
        <div class="pf-info-cell">
          <dt class="pf-info-label">{{ t('patientRecord.panel.smoking') }}</dt>
          <dd class="pf-info-value">{{ record.lifestyle.smoking || '—' }}</dd>
        </div>
        <div class="pf-info-cell">
          <dt class="pf-info-label">{{ t('patientRecord.detailKeys.bmi') }}</dt>
          <dd class="pf-info-value">{{ record.lifestyle.bmi || '—' }}</dd>
        </div>
        <div class="pf-info-cell">
          <dt class="pf-info-label">{{ t('patientRecord.panel.exercise') }}</dt>
          <dd class="pf-info-value">{{ record.lifestyle.exercise || '—' }}</dd>
        </div>
        <div class="pf-info-cell">
          <dt class="pf-info-label">{{ t('patientRecord.panel.alcohol') }}</dt>
          <dd class="pf-info-value">{{ record.lifestyle.alcohol || '—' }}</dd>
        </div>
      </dl>

      <div v-if="record.identity.confidentialNotes" class="rp-note">
        <p class="rp-note__label">
          <v-icon size="14">mdi-lock-outline</v-icon>
          {{ t('patientRecord.panel.confidentialNotes') }}
        </p>
        <p class="rp-note__text">{{ record.identity.confidentialNotes }}</p>
      </div>
    </RecordPanel>
  </div>
</template>

<script setup lang="ts">
import type { PatientRecordModel } from '~/composables/usePatientRecord'
import RecordPanel from '~/components/patient/record/RecordPanel.vue'

const props = defineProps<{ record: PatientRecordModel }>()
const emit = defineEmits<{ (e: 'edit'): void }>()

const { t } = useI18n()
const { toPersianNum } = useLang()
const { formatJalaliDate } = useFormatting()

const maritalLabel = computed(() => {
  const value = props.record.identity.maritalStatus
  if (!value) return ''
  const key = `basicInfo.maritalStatusValues.${value}`
  const label = t(key)
  return label === key ? value : label
})
</script>

<style scoped>
.rp-stack {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.rp-link {
  color: var(--asa-accent-deep);
  font-weight: 700;
}

.rp-link:hover {
  text-decoration: underline;
}

.rp-muted {
  color: var(--asa-label-3);
  font-weight: 500;
}

.rp-note {
  margin-top: 0.875rem;
  padding: 0.6875rem 0.75rem;
  border: 1px dashed color-mix(in srgb, var(--asa-amber) 35%, transparent);
  border-radius: 0.75rem;
  background: var(--asa-amber-soft);
}

.rp-note__label {
  display: inline-flex;
  align-items: center;
  gap: 0.3125rem;
  font-size: 0.6875rem;
  font-weight: 700;
  color: var(--asa-amber);
}

.rp-note__text {
  margin-top: 0.25rem;
  font-size: 0.75rem;
  line-height: 1.7;
  color: var(--asa-label);
  white-space: pre-wrap;
}
</style>
