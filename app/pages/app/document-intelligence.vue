<template>
  <div class="app-rise">
    <!-- ═══════════ Patient detail ═══════════ -->
    <template v-if="detailPatient">
      <div class="di-top">
        <button type="button" class="app-iconbtn" aria-label="بازگشت" @click="closeDetail">
          <Icon name="lucide:arrow-right" size="20" />
        </button>
        <div class="di-top__title">
          <b>{{ patientName(detailPatient) }}</b>
          <span>{{ pn(docs.length) }} مدرک</span>
        </div>
        <button type="button" class="app-iconbtn" aria-label="به‌روزرسانی" :disabled="docsLoading" @click="loadDocs">
          <Icon name="lucide:refresh-cw" size="17" :class="{ 'app-spin': docsLoading }" />
        </button>
      </div>

      <!-- Actions -->
      <div class="di-actions">
        <button type="button" class="app-btn app-btn--primary" :disabled="uploading" @click="triggerScan">
          <Icon :name="uploading ? 'lucide:loader-2' : 'lucide:camera'" size="17" :class="{ 'app-spin': uploading }" />
          اسکن / بارگذاری
        </button>
        <button type="button" class="app-btn app-btn--ghost" :disabled="busy || !extractableCount" @click="queueAll">
          <Icon name="lucide:scan-line" size="16" /> پردازش
        </button>
        <button type="button" class="app-btn app-btn--ghost" :disabled="busy || !confirmableCount" @click="confirmAll">
          <Icon name="lucide:check-check" size="16" /> تایید همه
        </button>
      </div>
      <input
        ref="fileInput"
        class="di-file"
        type="file"
        accept="image/*,application/pdf"
        @change="onFileChange"
      >

      <!-- Loading -->
      <div v-if="docsLoading" class="app-list app-mt-16" aria-busy="true">
        <div v-for="i in 3" :key="i" class="app-skel" style="height: 74px;" />
      </div>

      <!-- Empty -->
      <AppEmpty v-else-if="!docs.length" icon="lucide:scan-line" text="مدرکی برای این بیمار وجود ندارد" />

      <!-- Documents -->
      <div v-else class="app-list app-mt-16">
        <button
          v-for="doc in docs"
          :key="doc.id"
          type="button"
          class="app-card app-pad di-doc"
          @click="openDoc(doc)"
        >
          <span class="di-doc__icon">
            <Icon :name="doc.mimeType?.startsWith('image/') ? 'lucide:image' : 'lucide:file-text'" size="18" />
          </span>
          <span class="app-row__body">
            <span class="app-row__title">{{ doc.fileName }}</span>
            <span class="app-row__sub">
              {{ statusLabel(doc.status) }}
              <template v-if="doc.testCount"> · {{ pn(doc.testCount) }} آزمایش</template>
            </span>
          </span>
          <span class="app-pill" :class="statusPill(doc.status)">{{ statusLabel(doc.status) }}</span>
          <Icon class="app-muted" name="lucide:chevron-left" size="17" />
        </button>
      </div>
    </template>

    <!-- ═══════════ Overview ═══════════ -->
    <template v-else>
      <section class="app-grid-2">
        <div v-for="k in kpis" :key="k.key" class="app-stat">
          <span class="app-stat__label"><Icon :name="k.icon" size="15" /> {{ k.label }}</span>
          <span class="app-stat__value" :class="k.class">{{ pn(k.value) }}</span>
        </div>
      </section>

      <div class="app-search app-mt-16">
        <Icon class="app-search__icon" name="lucide:search" size="18" />
        <input
          v-model="search"
          class="app-input"
          type="search"
          placeholder="جستجوی بیمار یا کد ملی…"
          aria-label="جستجوی بیمار"
        >
      </div>

      <!-- Loading -->
      <div v-if="loading" class="app-list app-mt-16" aria-busy="true">
        <div v-for="i in 5" :key="i" class="app-skel" style="height: 88px;" />
      </div>

      <!-- Error -->
      <div v-else-if="error" class="app-empty app-mt-16">
        <span class="app-empty__icon"><Icon name="lucide:triangle-alert" size="26" /></span>
        <p>دریافت اطلاعات ناموفق بود</p>
        <button type="button" class="app-btn app-btn--ghost" style="width: auto;" @click="loadOverview">
          <Icon name="lucide:refresh-cw" size="16" /> تلاش دوباره
        </button>
      </div>

      <!-- Empty -->
      <AppEmpty v-else-if="!filteredPatients.length" icon="lucide:scan-line" text="بیماری با مدرک قابل پردازش یافت نشد" />

      <!-- Patient list -->
      <div v-else class="app-list app-mt-16">
        <button
          v-for="row in filteredPatients"
          :key="row.patient.id"
          type="button"
          class="app-card app-pad di-patient"
          @click="openDetail(row)"
        >
          <span class="app-avatar di-patient__avatar">{{ initials(row.patient) }}</span>
          <span class="app-row__body">
            <span class="app-row__title">{{ patientName(row.patient) }}</span>
            <span class="app-row__sub">
              {{ pn(row.documentCount) }} مدرک · {{ pn(row.extractableCount) }} قابل پردازش · {{ pn(row.extractedTestCount) }} آزمایش
            </span>
          </span>
          <span v-if="row.statusCounts.pending + row.statusCounts.processing" class="app-pill app-pill--amber">
            {{ pn(row.statusCounts.pending + row.statusCounts.processing) }}
          </span>
          <Icon class="app-muted" name="lucide:chevron-left" size="17" />
        </button>
      </div>
    </template>

    <!-- Extraction review dialog (reused from the desktop workspace) -->
    <DocumentExtractionDialog
      v-model="extractionOpen"
      :patient-id="detailPatient?.id || ''"
      :attachment-id="extractionDoc?.id || null"
      :file-name="extractionDoc?.fileName || ''"
      @confirmed="onDocUpdated"
      @updated="onDocUpdated"
    />
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import DocumentExtractionDialog from '~/components/lab/DocumentExtractionDialog.vue'

definePageMeta({ layout: 'app', appTitle: 'هوش اسناد', appSubtitle: 'اسکن و استخراج اطلاعات مدارک' })

type DocStatus = 'none' | 'pending' | 'processing' | 'completed' | 'failed' | 'confirmed'

interface PatientRef {
  id: string
  firstName: string
  lastName: string
  nationalId: string | null
  phone: string | null
}
interface PatientOverview {
  patient: PatientRef
  documentCount: number
  extractableCount: number
  extractedTestCount: number
  statusCounts: Record<DocStatus, number>
}
interface OverviewStats {
  totalDocuments: number
  pending: number
  processing: number
  completed: number
  failed: number
  confirmed: number
  extractedTests: number
}
interface PatientDocument {
  id: string
  fileName: string
  mimeType: string
  status: DocStatus
  testCount: number
  extractable: boolean
  extractionId: string | null
}

const { apiFetch } = useApi()
const { $toast } = useNuxtApp()
const { pn } = useLang()

const loading = ref(true)
const error = ref(false)
const search = ref('')
const patients = ref<PatientOverview[]>([])
const stats = ref<OverviewStats>({
  totalDocuments: 0, pending: 0, processing: 0, completed: 0, failed: 0, confirmed: 0, extractedTests: 0,
})

const detailPatient = ref<PatientRef | null>(null)
const docs = ref<PatientDocument[]>([])
const docsLoading = ref(false)
const uploading = ref(false)
const busy = ref(false)

const extractionOpen = ref(false)
const extractionDoc = ref<PatientDocument | null>(null)
const fileInput = ref<HTMLInputElement | null>(null)

const kpis = computed(() => [
  { key: 'docs', icon: 'lucide:files', label: 'کل مدارک', value: stats.value.totalDocuments, class: '' },
  { key: 'queue', icon: 'lucide:clock', label: 'در صف / پردازش', value: stats.value.pending + stats.value.processing, class: '' },
  { key: 'ready', icon: 'lucide:sparkles', label: 'آماده', value: stats.value.completed, class: 'app-stat__value--income' },
  { key: 'tests', icon: 'lucide:flask-conical', label: 'آزمایش استخراج‌شده', value: stats.value.extractedTests, class: '' },
])

const filteredPatients = computed(() => {
  const q = search.value.trim().toLowerCase()
  if (!q) return patients.value
  return patients.value.filter((row) => {
    const name = `${row.patient.firstName} ${row.patient.lastName}`.toLowerCase()
    return name.includes(q) || (row.patient.nationalId || '').toLowerCase().includes(q)
  })
})

const extractableCount = computed(() => docs.value.filter((d) => d.extractable).length)
const confirmableCount = computed(() => docs.value.filter((d) => d.status === 'completed').length)

const patientName = (p: PatientRef) => `${p.firstName} ${p.lastName}`.trim() || 'بیمار'
const initials = (p: PatientRef) => {
  const i = `${p.firstName?.charAt(0) || ''}${p.lastName?.charAt(0) || ''}`.toUpperCase()
  return i || '·'
}

const STATUS: Record<DocStatus, { label: string; pill: string }> = {
  none: { label: 'بدون پردازش', pill: 'app-pill--neutral' },
  pending: { label: 'در صف', pill: 'app-pill--amber' },
  processing: { label: 'در حال پردازش', pill: 'app-pill--indigo' },
  completed: { label: 'آماده', pill: 'app-pill--teal' },
  failed: { label: 'خطا', pill: 'app-pill--rose' },
  confirmed: { label: 'ثبت‌شده', pill: 'app-pill--green' },
}
const statusLabel = (s: DocStatus) => STATUS[s]?.label || s
const statusPill = (s: DocStatus) => STATUS[s]?.pill || 'app-pill--neutral'

async function loadOverview() {
  loading.value = true
  error.value = false
  try {
    const res = await apiFetch<{ success: boolean; data: { patients: PatientOverview[]; stats: OverviewStats } }>(
      '/api/document-intelligence/overview?limit=100',
    )
    if (res?.success) {
      patients.value = res.data.patients || []
      stats.value = res.data.stats || stats.value
    }
  } catch {
    error.value = true
    $toast.error('دریافت اطلاعات هوش اسناد ناموفق بود')
  } finally {
    loading.value = false
  }
}

function openDetail(row: PatientOverview) {
  detailPatient.value = row.patient
  void loadDocs()
}

function closeDetail() {
  detailPatient.value = null
  docs.value = []
  void loadOverview()
}

async function loadDocs() {
  const pid = detailPatient.value?.id
  if (!pid) return
  docsLoading.value = true
  try {
    const res = await apiFetch<{ success: boolean; data: PatientDocument[] }>(
      `/api/document-intelligence/patients/${pid}/documents`,
    )
    docs.value = res?.success ? (res.data || []) : []
  } catch {
    docs.value = []
    $toast.error('دریافت مدارک ناموفق بود')
  } finally {
    docsLoading.value = false
  }
}

function triggerScan() {
  fileInput.value?.click()
}

async function onFileChange(e: Event) {
  const input = e.target as HTMLInputElement
  const file = input.files?.[0]
  input.value = ''
  const pid = detailPatient.value?.id
  if (!file || !pid) return

  uploading.value = true
  try {
    const fd = new FormData()
    fd.append('type', 'lab')
    fd.append('file', file)
    const res = await apiFetch<{ success: boolean }>(`/api/patients/${pid}/attachments`, {
      method: 'POST',
      body: fd,
    })
    if (!res?.success) {
      $toast.error('بارگذاری مدرک ناموفق بود')
      return
    }
    $toast.success('مدرک بارگذاری شد؛ پردازش آغاز می‌شود')
    await loadDocs()
    await queueAll()
  } catch (err) {
    const e2 = err as { data?: { error?: string } }
    $toast.error(e2.data?.error || 'بارگذاری مدرک ناموفق بود')
  } finally {
    uploading.value = false
  }
}

async function queueAll() {
  const pid = detailPatient.value?.id
  if (!pid || busy.value) return
  busy.value = true
  try {
    const res = await apiFetch<{ success: boolean; data?: { queued: number; skipped: number } }>(
      '/api/document-intelligence/queue',
      { method: 'POST', body: { patientIds: [pid] } },
    )
    if (res?.success) {
      $toast.success(`پردازش آغاز شد (${pn(res.data?.queued ?? 0)} مدرک)`)
      await loadDocs()
    }
  } catch (err) {
    const e = err as { data?: { error?: string } }
    $toast.error(e.data?.error || 'شروع پردازش ناموفق بود')
  } finally {
    busy.value = false
  }
}

async function confirmAll() {
  const pid = detailPatient.value?.id
  if (!pid || busy.value) return
  busy.value = true
  try {
    const res = await apiFetch<{ success: boolean; data?: { confirmed: number; failed: number; skipped: number } }>(
      `/api/document-intelligence/patients/${pid}/confirm`,
      { method: 'POST' },
    )
    if (res?.success) {
      $toast.success(`تایید شد (${pn(res.data?.confirmed ?? 0)} مدرک)`)
      await loadDocs()
    }
  } catch (err) {
    const e = err as { data?: { error?: string } }
    $toast.error(e.data?.error || 'تایید مدارک ناموفق بود')
  } finally {
    busy.value = false
  }
}

function openDoc(doc: PatientDocument) {
  extractionDoc.value = doc
  extractionOpen.value = true
}

async function onDocUpdated() {
  await loadDocs()
}

onMounted(() => loadOverview())
</script>

<style scoped>
.di-top {
  display: flex;
  align-items: center;
  gap: 10px;
}

.di-top__title {
  flex: 1 1 auto;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.di-top__title b {
  font-size: 15px;
  font-weight: 800;
  color: var(--app-text);
}

.di-top__title span {
  font-size: 11.5px;
  color: var(--app-muted);
}

.di-actions {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 10px;
  margin-top: 16px;
}

.di-actions .app-btn--primary {
  grid-column: 1 / -1;
}

.di-file {
  display: none;
}

.di-doc {
  display: flex;
  align-items: center;
  gap: 12px;
  width: 100%;
  text-align: start;
  cursor: pointer;
}

.di-doc__icon {
  display: flex;
  flex: 0 0 auto;
  align-items: center;
  justify-content: center;
  width: 42px;
  height: 42px;
  border-radius: 12px;
  background: var(--app-indigo-soft);
  color: var(--app-indigo);
}

.di-patient {
  display: flex;
  align-items: center;
  gap: 12px;
  width: 100%;
  text-align: start;
  cursor: pointer;
}

.di-patient__avatar {
  width: 42px;
  height: 42px;
  font-size: 13px;
}
</style>
