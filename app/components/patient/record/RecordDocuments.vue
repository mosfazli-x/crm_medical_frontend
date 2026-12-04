<template>
  <RecordPanel
    icon="mdi-folder-multiple-outline"
    tone="indigo"
    :title="t('patientRecord.panel.documents')"
    :subtitle="t('patientRecord.panel.documentsDesc')"
    :count="record.attachments.length || null"
  >
    <template #actions>
      <button type="button" class="asa-btn asa-btn--ghost asa-btn--sm" @click="emit('upload')">
        <v-icon size="15">mdi-cloud-upload-outline</v-icon>
        <span>{{ t('patientRecord.overview.uploadDocument') }}</span>
      </button>
    </template>

    <div v-if="record.attachments.length" class="rd-groups">
      <section v-for="group in groups" :key="group.key" class="rd-group">
        <header class="rd-group__head">
          <span class="rd-group__ic" :style="{ color: group.color, background: group.soft }" aria-hidden="true">
            <v-icon size="15">{{ group.icon }}</v-icon>
          </span>
          <span class="rd-group__title">{{ group.label }}</span>
          <span class="rd-group__count">{{ toPersianNum(group.files.length) }}</span>
        </header>

        <ul class="rd-files">
          <li v-for="file in group.files" :key="file.id" class="rd-file">
            <span class="rd-file__main">
              <span class="rd-file__name">{{ file.fileName }}</span>
              <span class="rd-file__meta">
                {{ formatFileSize(file.fileSize) }} · {{ formatJalaliDate(file.createdAt) }}
                <template v-if="file.extractionStatus">
                  · {{ file.extractionStatus }}
                </template>
              </span>
            </span>

            <span class="rd-file__actions">
              <button
                type="button"
                class="pf-icon-btn"
                :aria-label="t('patientRecord.panel.openDocument')"
                :disabled="busy.has(file.id)"
                @click="openFile(file)"
              >
                <v-progress-circular v-if="busy.has(file.id)" indeterminate size="13" width="2" />
                <v-icon v-else size="16">mdi-eye-outline</v-icon>
              </button>
              <button
                type="button"
                class="pf-icon-btn"
                :aria-label="t('patientRecord.panel.downloadDocument')"
                :disabled="busy.has(file.id)"
                @click="downloadFile(file)"
              >
                <v-icon size="16">mdi-download-outline</v-icon>
              </button>
            </span>
          </li>
        </ul>
      </section>
    </div>

    <RecordEmpty v-else :text="t('patientRecord.overview.noDocuments')" icon="mdi-folder-open-outline" />
  </RecordPanel>
</template>

<script setup lang="ts">
import { reactive } from 'vue'
import type { PatientRecordModel, RecordAttachment } from '~/composables/usePatientRecord'
import { formatFileSize } from '~/composables/usePatientRecord'
import RecordPanel from '~/components/patient/record/RecordPanel.vue'
import RecordEmpty from '~/components/patient/record/RecordEmpty.vue'

const props = defineProps<{
  record: PatientRecordModel
  patientId: string
}>()

const emit = defineEmits<{ (e: 'upload'): void }>()

const { t } = useI18n()
const { toPersianNum } = useLang()
const { apiFetch } = useApi()
const { $toast } = useNuxtApp()
const { formatJalaliDate } = useFormatting()

const busy = reactive(new Set<string>())

interface GroupMeta {
  icon: string
  color: string
  soft: string
}

const FALLBACK_META: GroupMeta = {
  icon: 'mdi-file-outline',
  color: 'var(--asa-label-2)',
  soft: 'color-mix(in srgb, var(--asa-label) 6%, transparent)',
}

const GROUP_META: Record<string, GroupMeta> = {
  ultrasound: { icon: 'mdi-baby-face-outline', color: 'var(--asa-indigo)', soft: 'var(--asa-indigo-soft)' },
  lab: { icon: 'mdi-flask-outline', color: 'var(--asa-amber)', soft: 'var(--asa-amber-soft)' },
  prescription: { icon: 'mdi-file-document-outline', color: 'var(--asa-green)', soft: 'var(--asa-green-soft)' },
  patient_files: { icon: 'mdi-folder-account-outline', color: 'var(--asa-accent-deep)', soft: 'var(--asa-accent-soft)' },
}

const groups = computed(() =>
  Object.entries(props.record.attachmentsByType).map(([key, files]) => {
    const meta = GROUP_META[key] ?? FALLBACK_META
    const labelKey = `labResults.docTypes.${key}`
    const label = t(labelKey)
    return {
      key,
      files,
      icon: meta.icon,
      color: meta.color,
      soft: meta.soft,
      label: label === labelKey ? key : label,
    }
  }),
)

async function resolveUrl(file: RecordAttachment, forceDownload: boolean): Promise<string | null> {
  if (!props.patientId || !file.id) return null
  busy.add(file.id)
  try {
    const res = await apiFetch<{ success: boolean; data?: { downloadUrl?: string | null } }>(
      `/api/patients/${props.patientId}/attachments/${file.id}/download${forceDownload ? '?download=true' : ''}`,
    )
    const url = res?.data?.downloadUrl
    if (!url) {
      $toast.error(t('patientRecord.panel.documentUnavailable'))
      return null
    }
    return url
  } catch {
    $toast.error(t('patientRecord.panel.documentUnavailable'))
    return null
  } finally {
    busy.delete(file.id)
  }
}

async function openFile(file: RecordAttachment) {
  const url = await resolveUrl(file, false)
  if (url) window.open(url, '_blank', 'noopener')
}

async function downloadFile(file: RecordAttachment) {
  const url = await resolveUrl(file, true)
  if (!url) return
  const link = document.createElement('a')
  link.href = url
  link.download = file.fileName || 'download'
  document.body.appendChild(link)
  link.click()
  link.remove()
}
</script>

<style scoped>
.rd-groups {
  display: flex;
  flex-direction: column;
  gap: 0.875rem;
}

.rd-group + .rd-group {
  padding-top: 0.75rem;
  border-top: 1px dashed var(--asa-sep);
}

.rd-group__head {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  margin-bottom: 0.5rem;
}

.rd-group__ic {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 1.625rem;
  height: 1.625rem;
  border-radius: 0.5rem;
}

.rd-group__title {
  font-size: 0.6875rem;
  font-weight: 800;
  color: var(--asa-label);
}

.rd-group__count {
  margin-inline-start: auto;
  font-family: ui-monospace, monospace;
  font-size: 0.625rem;
  font-weight: 700;
  color: var(--asa-label-3);
}

.rd-files {
  display: flex;
  flex-direction: column;
  gap: 0.375rem;
  list-style: none;
}

.rd-file {
  display: flex;
  align-items: center;
  gap: 0.625rem;
  padding: 0.4375rem 0.5rem;
  border: 1px solid var(--asa-sep);
  border-radius: 0.625rem;
  background: color-mix(in srgb, var(--asa-label) 2.5%, transparent);
}

.rd-file__main {
  display: flex;
  flex-direction: column;
  gap: 0.0625rem;
  flex: 1 1 auto;
  min-width: 0;
}

.rd-file__name {
  font-size: 0.75rem;
  font-weight: 700;
  color: var(--asa-label);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.rd-file__meta {
  font-size: 0.625rem;
  color: var(--asa-label-3);
}

.rd-file__actions {
  display: flex;
  align-items: center;
  gap: 0.1875rem;
  flex-shrink: 0;
}
</style>
