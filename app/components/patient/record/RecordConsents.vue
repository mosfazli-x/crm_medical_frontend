<template>
  <RecordPanel
    icon="mdi-file-certificate-outline"
    tone="teal"
    :title="t('patientRecord.panel.consents')"
    :subtitle="t('patientRecord.panel.consentsDesc')"
    :count="record.consents.length || null"
  >
    <ul v-if="record.consents.length" class="rc-list">
      <li v-for="consent in record.consents" :key="consent.id" class="rc-row">
        <span class="rc-row__ic" :class="{ 'rc-row__ic--revoked': isRevoked(consent) }" aria-hidden="true">
          <v-icon size="15">{{ isRevoked(consent) ? 'mdi-file-cancel-outline' : 'mdi-file-check-outline' }}</v-icon>
        </span>
        <span class="rc-row__main">
          <span class="rc-row__title">{{ consentLabel(consent.type) }}</span>
          <span class="rc-row__meta">
            {{ t('patientRecord.panel.grantedDate') }}: {{ formatJalaliDate(consent.grantedAt) }}
            <template v-if="consent.expiresAt">
              · {{ t('patientRecord.panel.expiresDate') }}: {{ formatJalaliDate(consent.expiresAt) }}
            </template>
          </span>
        </span>
        <span class="asa-pill" :class="isRevoked(consent) ? 'asa-pill--rose' : 'asa-pill--green'">
          {{ isRevoked(consent) ? t('patientRecord.panel.statusRevoked') : t('patientRecord.panel.statusGranted') }}
        </span>
      </li>
    </ul>
    <RecordEmpty v-else :text="t('patientRecord.panel.noConsents')" icon="mdi-file-certificate-outline" />
  </RecordPanel>
</template>

<script setup lang="ts">
import type { PatientRecordModel, RecordConsent } from '~/composables/usePatientRecord'
import RecordPanel from '~/components/patient/record/RecordPanel.vue'
import RecordEmpty from '~/components/patient/record/RecordEmpty.vue'

defineProps<{ record: PatientRecordModel }>()

const { t } = useI18n()
const { formatJalaliDate } = useFormatting()

function isRevoked(consent: RecordConsent): boolean {
  return Boolean(consent.revokedAt) || consent.isGranted === false
}

function consentLabel(type: string): string {
  if (!type) return '—'
  const key = `patientRecord.panel.consentTypes.${type}`
  const label = t(key)
  return label === key ? type : label
}
</script>

<style scoped>
.rc-list {
  display: flex;
  flex-direction: column;
  gap: 0.4375rem;
  list-style: none;
}

.rc-row {
  display: flex;
  align-items: center;
  gap: 0.625rem;
  padding: 0.5rem 0.625rem;
  border: 1px solid var(--asa-sep);
  border-radius: 0.75rem;
  background: color-mix(in srgb, var(--asa-label) 3%, transparent);
}

.rc-row__ic {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 1.75rem;
  height: 1.75rem;
  flex-shrink: 0;
  border-radius: 0.5rem;
  background: var(--asa-green-soft);
  color: var(--asa-green);
}

.rc-row__ic--revoked {
  background: var(--asa-rose-soft);
  color: var(--asa-rose);
}

.rc-row__main {
  display: flex;
  flex-direction: column;
  gap: 0.0625rem;
  flex: 1 1 auto;
  min-width: 0;
}

.rc-row__title {
  font-size: 0.75rem;
  font-weight: 700;
  color: var(--asa-label);
}

.rc-row__meta {
  font-size: 0.625rem;
  color: var(--asa-label-3);
}
</style>
