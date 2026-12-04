<template>
  <div class="lab-docs-root">
    <LabReviewPanel
      mode="documents"
      :documents="documents"
      :patient-id="patientId"
      :loading-docs="loadingDocs"
      @add-document="openUpload"
      @view="viewFile"
      @download="downloadFile"
      @remove-document="confirmDeleteDocument"
      @extract="openExtraction"
    />

    <!-- Upload Document Dialog -->
    <v-dialog v-model="uploadDialog" max-width="580" persistent class="backdrop-blur-sm">
      <div class="!bg-white !rounded-2xl !border !border-zinc-200/80 !shadow-2xl !overflow-hidden">
        <div class="!flex !items-center justify-between !px-6 !py-4 !border-b !border-zinc-100">
          <h3 class="!text-xs !font-bold !text-zinc-900">{{ t('labResults.uploadNewDocument') }}</h3>
          <button class="!text-zinc-400 hover:!text-zinc-900 !transition-colors" @click="uploadDialog = false">
            <X class="!w-4 !h-4" />
          </button>
        </div>

        <div class="!p-6 !bg-zinc-50/20">
          <div class="!grid !grid-cols-1 !gap-4">
            <div>
              <label class="!text-[10px] !font-bold !text-zinc-500 !mb-1.5 !block !uppercase !tracking-wider">{{
                t('labResults.docType') }}</label>
              <v-select
v-model="docForm.type" :items="documentTypeOptions" item-title="label" item-value="value"
                variant="outlined" density="compact" hide-details="auto" class="custom-v-input" color="#18181b"
                base-color="#e4e4e7" />
              <p v-if="docTypeError" class="!text-red-500 !text-[10px] !font-semibold !mt-1">{{ docTypeError }}</p>
            </div>

            <div>
              <label class="!text-[10px] !font-bold !text-zinc-500 !mb-1.5 !block !uppercase !tracking-wider">{{
                t('labResults.docFiles') }}</label>
              <label
                class="!cursor-pointer !flex !flex-col !items-center !justify-center !gap-1.5 !py-7 !bg-white !border-2 !border-dashed !border-zinc-300 hover:!border-zinc-900/40 !rounded-xl !transition-all">
                <UploadCloud class="!w-5 !h-5 !text-zinc-400" />
                <span class="!text-xs !font-semibold !text-zinc-600">{{ t('labResults.chooseFile') }}</span>
                <span class="!text-[10px] !text-zinc-400">{{ t('labResults.chooseFileDesc') }}</span>
                <input
type="file" class="!hidden" accept=".pdf,.jpg,.jpeg,.png,.webp" multiple
                  @change="onFileChange" >
              </label>
              <p v-if="docFilesError" class="!text-red-500 !text-[10px] !font-semibold !mt-1">{{ docFilesError }}</p>
            </div>

            <div v-if="docForm.files.length" class="!space-y-1.5">
              <div
v-for="(file, idx) in docForm.files" :key="idx"
                class="!flex !items-center !justify-between !gap-2 !px-3 !py-2 !bg-white !border !border-zinc-200 !rounded-lg">
                <div class="!flex !items-center !gap-2 !min-w-0">
                  <File class="!w-3.5 !h-3.5 !text-zinc-400 !shrink-0" />
                  <span class="!text-[11px] !text-zinc-700 !font-medium !truncate">{{ file.name }}</span>
                  <span class="!text-[10px] !text-zinc-400 !font-mono !shrink-0">{{ formatSize(file.size) }}</span>
                </div>
                <button
class="!text-zinc-400 hover:!text-red-600 !transition-colors !shrink-0"
                  @click="docForm.files.splice(idx, 1)">
                  <X class="!w-3.5 !h-3.5" />
                </button>
              </div>
            </div>
          </div>
        </div>

        <div class="!px-6 !py-4 !bg-white !border-t !border-zinc-100 !flex !justify-end !gap-2.5">
          <button
            class="!px-4 !py-2 !text-xs !font-semibold !text-zinc-500 hover:!bg-zinc-100 !rounded-xl !transition-colors"
            @click="uploadDialog = false">{{ $t('common.cancel') }}</button>
          <button
            class="!px-5 !py-2 !text-xs !font-semibold !text-white !bg-zinc-900 hover:!bg-zinc-800 !rounded-xl !transition-colors !shadow-sm !flex !items-center !justify-center !min-w-[110px]"
            :disabled="submitting" @click="submitDocument()">
            <v-progress-circular v-if="submitting" indeterminate size="12" width="2" color="white" class="!ml-2" />
            {{ t('labResults.uploadDocButton') }}
          </button>
        </div>
      </div>
    </v-dialog>

    <!-- Delete Document Dialog -->
    <v-dialog v-model="deleteDocumentDialog" max-width="360" class="backdrop-blur-sm">
      <div class="!bg-white !rounded-2xl !border !border-zinc-200/80 !shadow-2xl !p-6 !text-center">
        <div
          class="!w-11 !h-11 !rounded-xl !bg-red-50 !flex !items-center !justify-center !mx-auto !mb-3.5 !border !border-red-100">
          <Trash2 class="!w-4 !h-4 !text-red-600" />
        </div>
        <h3 class="!text-xs !font-bold !text-zinc-900 !mb-1.5">{{ t('labResults.documentDeleteTitle') }}</h3>
        <p class="!text-zinc-400 !text-[11px] !leading-relaxed">{{ t('labResults.documentDeleteConfirm') }}</p>

        <div class="!flex !justify-center !gap-2 !mt-5">
          <button
            class="!flex-1 !px-4 !py-2 !bg-zinc-100 hover:!bg-zinc-200 !text-zinc-600 !text-xs !font-semibold !rounded-xl !transition-colors"
            @click="deleteDocumentDialog = false">{{ $t('common.cancel') }}</button>
          <button
            class="!flex-1 !px-4 !py-2 !bg-red-600 hover:!bg-red-700 !text-white !text-xs !font-semibold !rounded-xl !transition-colors !shadow-sm !flex !items-center !justify-center"
            :disabled="deleting" @click="deleteDocument">
            <v-progress-circular v-if="deleting" indeterminate size="12" width="2" color="white" class="!mr-2" />
            <span v-else>{{ t('labResults.deletePermanently') }}</span>
          </button>
        </div>
      </div>
    </v-dialog>

    <DocumentExtractionDialog
      v-model="extractionDialog"
      :patient-id="patientId"
      :attachment-id="extractionDoc?.id || null"
      :file-name="extractionDoc?.fileName || ''"
      @confirmed="onExtractionConfirmed"
      @updated="fetchDocuments"
    />
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch, reactive, onBeforeUnmount } from 'vue'
import X from '~/components/icons/X.vue'
import Trash2 from '~/components/icons/Trash2.vue'
import UploadCloud from '~/components/icons/UploadCloud.vue'
import File from '~/components/icons/File.vue'
import DocumentExtractionDialog from '~/components/lab/DocumentExtractionDialog.vue'
import LabReviewPanel from '~/components/lab/LabReviewPanel.vue'

const props = defineProps<{ patientId: string }>()

interface AttachmentDoc {
  id: string
  fileName: string
  fileType: string
  fileSize?: number | null
  mimeType?: string | null
  createdAt?: string | null
  extractionStatus?: string | null
}

interface ApiResponse<T> {
  success: boolean
  data?: T
  error?: string
}

const { t } = useI18n()
const { apiFetch } = useApi()
const { $toast } = useNuxtApp()
const { emit: emitEvent } = useEventBus()

const patientId = computed(() => props.patientId)

const documents = ref<AttachmentDoc[]>([])
const loadingDocs = ref(false)
let documentPollTimer: ReturnType<typeof setTimeout> | null = null

const uploadDialog = ref(false)
const submitting = ref(false)
const docForm = ref<{ type: string; files: File[] }>({ type: 'lab', files: [] })
const docTypeError = ref('')
const docFilesError = ref('')

const extractionDialog = ref(false)
const extractionDoc = ref<AttachmentDoc | null>(null)

const deleteDocumentDialog = ref(false)
const deleting = ref(false)
const deleteTarget = ref<AttachmentDoc | null>(null)

const loadingView = reactive(new Set<string>())
const loadingDownload = reactive(new Set<string>())

const documentTypeOptions = computed(() => [
  { value: 'lab', label: t('labResults.docTypes.lab') },
  { value: 'hormone', label: t('labResults.docTypes.hormone') },
  { value: 'tumor_marker', label: t('labResults.docTypes.tumor_marker') },
  { value: 'cytology', label: t('labResults.docTypes.cytology') },
  { value: 'pathology', label: t('labResults.docTypes.pathology') },
  { value: 'microbiology', label: t('labResults.docTypes.microbiology') },
  { value: 'genetics', label: t('labResults.docTypes.genetics') },
  { value: 'ultrasound', label: t('labResults.docTypes.ultrasound') },
  { value: 'prescription', label: t('labResults.docTypes.prescription') },
  { value: 'other', label: t('labResults.docTypes.other') },
])

function formatSize(bytes?: number | null): string {
  if (!bytes) return ''
  const sizes = ['B', 'KB', 'MB', 'GB']
  const i = Math.floor(Math.log(bytes) / Math.log(1024))
  return (bytes / Math.pow(1024, i)).toFixed(i > 0 ? 1 : 0) + ' ' + sizes[i]
}

function scheduleDocumentPoll() {
  if (documentPollTimer) {
    clearTimeout(documentPollTimer)
    documentPollTimer = null
  }
  const hasActiveExtraction = documents.value.some(
    doc => doc.extractionStatus === 'pending' || doc.extractionStatus === 'processing',
  )
  if (hasActiveExtraction) {
    documentPollTimer = setTimeout(() => fetchDocuments(), 4000)
  }
}

async function fetchDocuments() {
  if (!patientId.value) return
  loadingDocs.value = true
  try {
    const res = await apiFetch<ApiResponse<AttachmentDoc[]>>(`/api/patients/${patientId.value}/attachments`)
    documents.value = res.success ? (res.data || []) : []
    if (!res.success) $toast.error(t('labResults.fetchDocsError'))
    scheduleDocumentPoll()
  } catch {
    documents.value = []
    scheduleDocumentPoll()
    $toast.error(t('labResults.serverError'))
  } finally {
    loadingDocs.value = false
  }
}

function openUpload() {
  docForm.value = { type: 'lab', files: [] }
  docTypeError.value = ''
  docFilesError.value = ''
  uploadDialog.value = true
}

function onFileChange(e: Event) {
  const input = e.target as HTMLInputElement
  if (input.files?.length) {
    docForm.value.files = [...docForm.value.files, ...Array.from(input.files)]
  }
  input.value = ''
}

async function submitDocument() {
  docTypeError.value = docForm.value.type ? '' : t('labResults.docTypeRequired')
  docFilesError.value = docForm.value.files.length ? '' : t('labResults.docFilesRequired')
  if (docTypeError.value || docFilesError.value) return

  submitting.value = true
  try {
    const fd = new FormData()
    fd.append('type', docForm.value.type)
    for (const file of docForm.value.files) {
      fd.append('file', file)
    }
    const res = await apiFetch<ApiResponse<unknown>>(`/api/patients/${patientId.value}/attachments`, { method: 'POST', body: fd })
    if (res.success) {
      $toast.success(t('labResults.documentUploaded'))
      uploadDialog.value = false
      docForm.value = { type: 'lab', files: [] }
      await fetchDocuments()
      emitEvent('patient:changed')
    } else {
      $toast.error(res.error || t('labResults.documentUploadError'))
    }
  } catch (err: unknown) {
    const error = err as { data?: { error?: string } }
    $toast.error(error.data?.error || t('labResults.documentUploadError'))
  } finally {
    submitting.value = false
  }
}

async function getDownloadUrl(doc: AttachmentDoc, forceDownload = false, loadingSet: Set<string>): Promise<string | null> {
  if (!doc.id || !patientId.value) return null
  loadingSet.add(doc.id)
  try {
    const query = forceDownload ? '?download=true' : ''
    const res = await apiFetch<ApiResponse<{ downloadUrl?: string }>>(
      `/api/patients/${patientId.value}/attachments/${doc.id}/download${query}`
    )
    return res.data?.downloadUrl || null
  } catch {
    $toast.error(t('labResults.downloadLinkError'))
    return null
  } finally {
    loadingSet.delete(doc.id)
  }
}

async function viewFile(doc: AttachmentDoc) {
  const url = await getDownloadUrl(doc, false, loadingView)
  if (url) window.open(url, '_blank')
}

async function downloadFile(doc: AttachmentDoc) {
  const url = await getDownloadUrl(doc, true, loadingDownload)
  if (url) {
    const a = document.createElement('a')
    a.href = url
    a.download = doc.fileName || 'download'
    a.style.display = 'none'
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
  }
}

function openExtraction(doc: AttachmentDoc) {
  extractionDoc.value = doc
  extractionDialog.value = true
}

async function onExtractionConfirmed() {
  await fetchDocuments()
  emitEvent('patient:changed')
}

function confirmDeleteDocument(doc: AttachmentDoc) {
  deleteTarget.value = doc
  deleteDocumentDialog.value = true
}

async function deleteDocument() {
  if (!deleteTarget.value || !patientId.value) return
  deleting.value = true
  try {
    const res = await apiFetch<ApiResponse<unknown>>(`/api/patients/${patientId.value}/attachments/${deleteTarget.value.id}`, { method: 'DELETE' })
    if (res.success) {
      $toast.success(t('labResults.documentDeleted'))
      deleteDocumentDialog.value = false
      deleteTarget.value = null
      await fetchDocuments()
      emitEvent('patient:changed')
    } else {
      $toast.error(res.error || t('labResults.documentDeleteError'))
    }
  } catch (err: unknown) {
    const error = err as { data?: { error?: string } }
    $toast.error(error.data?.error || t('labResults.documentDeleteError'))
  } finally {
    deleting.value = false
  }
}

watch(patientId, (newId, oldId) => {
  if (newId && newId !== oldId) fetchDocuments()
})

if (patientId.value) {
  fetchDocuments()
}

onBeforeUnmount(() => {
  if (documentPollTimer) {
    clearTimeout(documentPollTimer)
    documentPollTimer = null
  }
})

defineExpose({ openUpload })
</script>

<style scoped>
.lab-docs-root {
  min-width: 0;
}

:deep(.custom-v-input .v-field) {
  border-radius: 12px !important;
  font-size: 12px !important;
}
</style>
