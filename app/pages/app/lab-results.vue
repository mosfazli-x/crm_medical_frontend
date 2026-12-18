<template>
  <div class="app-rise">
    <!-- Patient picker -->
    <template v-if="!selectedPatient">
      <div class="app-empty" style="min-height: 55vh;">
        <span class="app-empty__icon"><Icon name="lucide:test-tube" size="28" /></span>
        <p>برای مشاهدهٔ نتایج آزمایش، ابتدا یک بیمار را انتخاب کنید.</p>
        <button type="button" class="app-btn app-btn--primary" style="width: auto;" @click="patientSearchOpen = true">
          <Icon name="lucide:search" size="16" />
          انتخاب بیمار
        </button>
      </div>
    </template>

    <template v-else>
      <!-- Patient header -->
      <div class="app-card app-pad lr-patient">
        <span class="app-avatar lr-patient__avatar">{{ initials(selectedPatient) }}</span>
        <span class="app-row__body">
          <span class="app-row__title">{{ fullName(selectedPatient) }}</span>
          <span class="app-row__sub" dir="ltr">{{ selectedPatient.nationalId || selectedPatient.phone || '—' }}</span>
        </span>
        <button type="button" class="app-iconbtn" aria-label="تغییر بیمار" @click="patientSearchOpen = true">
          <Icon name="lucide:repeat" size="17" />
        </button>
      </div>

      <!-- Metrics -->
      <section class="app-grid-2 app-mt-16">
        <div v-for="m in metrics" :key="m.key" class="app-stat">
          <span class="app-stat__label"><Icon :name="m.icon" size="15" /> {{ m.label }}</span>
          <span class="app-stat__value" :class="m.class">{{ pn(m.value) }}</span>
        </div>
      </section>

      <!-- Category chips -->
      <div v-if="categoryChips.length > 1" class="app-seg lr-cats app-mt-16">
        <button
          v-for="chip in categoryChips"
          :key="chip.key"
          type="button"
          class="app-seg__btn"
          :class="{ active: activeCategory === chip.key }"
          @click="activeCategory = chip.key"
        >
          {{ chip.label }}
          <span class="lr-count">{{ pn(chip.count) }}</span>
        </button>
      </div>

      <!-- Search -->
      <div class="app-search app-mt-16">
        <Icon class="app-search__icon" name="lucide:search" size="18" />
        <input
          v-model="searchQuery"
          class="app-input"
          type="search"
          placeholder="جستجوی نام آزمایش…"
          aria-label="جستجوی آزمایش"
        >
      </div>

      <!-- Loading -->
      <div v-if="loading" class="app-list app-mt-16" aria-busy="true">
        <div v-for="i in 4" :key="i" class="app-skel" style="height: 72px;" />
      </div>

      <!-- Empty -->
      <AppEmpty
        v-else-if="!filteredResults.length"
        icon="lucide:flask-conical"
        text="نتیجه‌ای برای نمایش وجود ندارد"
      />

      <!-- Results -->
      <div v-else class="app-list app-mt-16">
        <article v-for="r in filteredResults" :key="r.id" class="app-card app-pad lr">
          <div class="lr__head">
            <h3 class="lr__test">{{ r.testName }}</h3>
            <div class="lr__head-actions">
              <span class="app-pill app-pill--indigo">{{ categoryLabel(r.category) }}</span>
              <button
                type="button"
                class="app-iconbtn lr__delete"
                aria-label="حذف نتیجه"
                title="حذف نتیجه"
                @click="askDelete(r)"
              >
                <Icon name="lucide:trash-2" size="15" />
              </button>
            </div>
          </div>
          <div class="lr__value-row">
            <span class="lr__value" :class="r.isAbnormal ? 'lr__value--abnormal' : ''">
              {{ r.value ?? '—' }}
              <span v-if="r.unit" class="lr__unit">{{ r.unit }}</span>
            </span>
            <span v-if="r.isAbnormal" class="app-pill app-pill--rose">
              <Icon name="lucide:alert-triangle" size="11" />
              غیرطبیعی
            </span>
            <span v-if="r.reviewStatus === 'ai_pending'" class="app-pill app-pill--amber">
              <Icon name="lucide:bot" size="11" />
              نیازمند بازبینی
            </span>
          </div>
          <div class="lr__foot">
            <span v-if="reference(r)" class="lr__ref">محدودهٔ مرجع: {{ reference(r) }}</span>
            <span v-if="r.performedDate" class="lr__date">{{ formatJalaliDateShort(r.performedDate) }}</span>
          </div>
        </article>
      </div>

      <!-- Documents -->
      <template v-if="documents.length">
        <div class="app-section app-mt-16">
          <h2>مدارک و فایل‌ها</h2>
        </div>
        <div class="app-list app-mt-8">
          <div v-for="doc in documents" :key="doc.id" class="app-row">
            <span class="app-avatar lr-doc__icon" style="width: 38px; height: 38px;">
              <Icon name="lucide:file-text" size="17" />
            </span>
            <span class="app-row__body">
              <span class="app-row__title">{{ doc.fileName }}</span>
              <span class="app-row__sub">{{ doc.fileType }}</span>
            </span>
            <div class="lr-doc__actions">
              <button type="button" class="app-iconbtn" aria-label="مشاهده" :disabled="busyDocs.has(doc.id)" @click="viewDoc(doc)">
                <Icon name="lucide:eye" size="16" />
              </button>
              <button type="button" class="app-iconbtn" aria-label="دانلود" :disabled="busyDocs.has(doc.id)" @click="downloadDoc(doc)">
                <Icon name="lucide:download" size="16" />
              </button>
            </div>
          </div>
        </div>
      </template>
    </template>

    <PatientSearchDialog v-model="patientSearchOpen" @select="onPatientSelected" />

    <UiConfirmDialog
      v-model="deleteOpen"
      title="حذف نتیجهٔ آزمایش"
      :message="deleteTarget ? `آیا از حذف «${deleteTarget.testName}» اطمینان دارید؟ این عمل قابل بازگشت نیست.` : ''"
      confirm-label="حذف"
      cancel-label="انصراف"
      variant="danger"
      :loading="deleting"
      @confirm="doDelete"
    />
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch } from 'vue'

definePageMeta({ layout: 'app', appTitle: 'نتایج آزمایش', appSubtitle: 'نتایج و مدارک آزمایش بیماران' })

interface PatientOption {
  id: string
  firstName?: string | null
  lastName?: string | null
  nationalId?: string | null
  phone?: string | null
}

interface LabResultItem {
  id: string
  category: string
  testName: string
  value?: string | number | null
  unit?: string | null
  referenceRangeLow?: string | null
  referenceRangeHigh?: string | null
  isAbnormal?: boolean | null
  performedDate: string | null
  reviewStatus?: string | null
}

interface AttachmentDoc {
  id: string
  fileName: string
  fileType: string
}

const { apiFetch } = useApi()
const { $toast } = useNuxtApp()
const { pn } = useLang()
const { formatJalaliDateShort } = useFormatting()

const patientSearchOpen = ref(false)
const selectedPatient = ref<PatientOption | null>(null)

const results = ref<LabResultItem[]>([])
const documents = ref<AttachmentDoc[]>([])
const loading = ref(false)
const busyDocs = ref(new Set<string>())
const deleteOpen = ref(false)
const deleteTarget = ref<LabResultItem | null>(null)
const deleting = ref(false)

const activeCategory = ref('all')
const searchQuery = ref('')

const CATEGORY_LABELS: Record<string, string> = {
  hormone: 'هورمونی',
  hematology: 'خون‌شناسی',
  biochemistry: 'بیوشیمی',
  tumor_marker: 'تومور مارکر',
  microbiology: 'میکروب‌شناسی',
  urinalysis: 'ادرار',
  genetics: 'ژنتیک',
  cytology: 'سلول‌شناسی',
  pathology: 'پاتولوژی',
  molecular: 'مولکولی',
  other: 'سایر',
}

const categoryLabel = (key: string) => CATEGORY_LABELS[key] || key

const fullName = (p: PatientOption) =>
  [p.firstName, p.lastName].filter(Boolean).join(' ').trim() || 'بیمار'
const initials = (p: PatientOption) => {
  const i = `${p.firstName?.charAt(0) || ''}${p.lastName?.charAt(0) || ''}`.toUpperCase()
  return i || '·'
}

const metrics = computed(() => [
  { key: 'total', icon: 'lucide:test-tube', label: 'کل نتایج', value: results.value.length, class: '' },
  { key: 'abnormal', icon: 'lucide:alert-triangle', label: 'غیرطبیعی', value: results.value.filter((r) => r.isAbnormal).length, class: 'app-stat__value--expense' },
  { key: 'cats', icon: 'lucide:grid-2x2', label: 'دسته‌بندی', value: new Set(results.value.map((r) => r.category)).size, class: '' },
  { key: 'docs', icon: 'lucide:folder-open', label: 'مدارک', value: documents.value.length, class: '' },
])

const categoryChips = computed(() => {
  const counts: Record<string, number> = {}
  for (const r of results.value) counts[r.category] = (counts[r.category] || 0) + 1
  const chips = [{ key: 'all', label: 'همه', count: results.value.length }]
  for (const [key, count] of Object.entries(counts)) {
    chips.push({ key, label: categoryLabel(key), count })
  }
  return chips
})

const filteredResults = computed(() => {
  const q = searchQuery.value.trim().toLowerCase()
  return results.value.filter((r) => {
    if (activeCategory.value !== 'all' && r.category !== activeCategory.value) return false
    if (q && !r.testName.toLowerCase().includes(q)) return false
    return true
  })
})

function reference(r: LabResultItem): string {
  const low = r.referenceRangeLow
  const high = r.referenceRangeHigh
  if (low && high) return `${low} – ${high}`
  return low || high || ''
}

function onPatientSelected(p: PatientOption) {
  selectedPatient.value = p
}

function askDelete(result: LabResultItem) {
  deleteTarget.value = result
  deleteOpen.value = true
}

async function doDelete() {
  if (!deleteTarget.value) return
  deleting.value = true
  try {
    const res = await apiFetch<{ success: boolean }>(`/api/lab-results/${deleteTarget.value.id}`, {
      method: 'DELETE',
    })
    if (res?.success) {
      $toast.success('نتیجهٔ آزمایش حذف شد')
      deleteOpen.value = false
      deleteTarget.value = null
      await fetchAll()
    } else {
      $toast.error('حذف نتیجه انجام نشد')
    }
  } catch {
    $toast.error('حذف نتیجه انجام نشد')
  } finally {
    deleting.value = false
  }
}

watch(selectedPatient, (p) => {
  activeCategory.value = 'all'
  searchQuery.value = ''
  results.value = []
  documents.value = []
  if (p) void fetchAll()
})

async function fetchAll() {
  const pid = selectedPatient.value?.id
  if (!pid) return
  loading.value = true
  try {
    const res = await apiFetch<{ success: boolean; data: LabResultItem[] }>(`/api/lab-results/patient/${pid}`)
    results.value = res?.success ? (res.data || []) : []
  } catch {
    results.value = []
    $toast.error('دریافت نتایج آزمایش ناموفق بود')
  } finally {
    loading.value = false
  }
  void fetchDocuments()
}

async function fetchDocuments() {
  const pid = selectedPatient.value?.id
  if (!pid) return
  try {
    const res = await apiFetch<{ success: boolean; data: AttachmentDoc[] }>(`/api/patients/${pid}/attachments`)
    documents.value = res?.success ? (res.data || []) : []
  } catch {
    documents.value = []
  }
}

function markBusy(id: string, busy: boolean) {
  const next = new Set(busyDocs.value)
  if (busy) next.add(id)
  else next.delete(id)
  busyDocs.value = next
}

async function signedUrl(doc: AttachmentDoc, download: boolean): Promise<string | null> {
  const pid = selectedPatient.value?.id
  if (!pid) return null
  markBusy(doc.id, true)
  try {
    const q = download ? '?download=true' : ''
    const res = await apiFetch<{ success: boolean; data?: { downloadUrl: string } }>(
      `/api/patients/${pid}/attachments/${doc.id}/download${q}`,
    )
    return res?.data?.downloadUrl || null
  } catch {
    $toast.error('دریافت لینک مدرک ناموفق بود')
    return null
  } finally {
    markBusy(doc.id, false)
  }
}

async function viewDoc(doc: AttachmentDoc) {
  const url = await signedUrl(doc, false)
  if (url) window.open(url, '_blank')
}

async function downloadDoc(doc: AttachmentDoc) {
  const url = await signedUrl(doc, true)
  if (!url) return
  const a = document.createElement('a')
  a.href = url
  a.download = doc.fileName || 'download'
  a.style.display = 'none'
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
}
</script>

<style scoped>
.lr-patient {
  display: flex;
  align-items: center;
  gap: 12px;
}

.lr-patient__avatar {
  width: 44px;
  height: 44px;
}

.lr-cats {
  display: flex;
  width: 100%;
}

.lr-cats .app-seg__btn {
  flex: 0 0 auto;
  display: inline-flex;
  align-items: center;
  gap: 5px;
}

.lr-count {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 16px;
  height: 16px;
  padding: 0 4px;
  border-radius: 999px;
  background: var(--app-surface-2);
  color: var(--app-muted);
  font-size: 10px;
  font-weight: 800;
}

.lr__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.lr__head-actions {
  display: flex;
  align-items: center;
  gap: 6px;
  flex: 0 0 auto;
}

.lr__delete {
  color: var(--app-expense);
}

.lr__test {
  margin: 0;
  font-size: 14.5px;
  font-weight: 700;
  color: var(--app-text);
}

.lr__value-row {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-top: 10px;
}

.lr__value {
  font-size: 20px;
  font-weight: 800;
  color: var(--app-text);
  direction: ltr;
}

.lr__value--abnormal {
  color: var(--app-expense);
}

.lr__unit {
  margin-inline-start: 4px;
  font-size: 12px;
  font-weight: 600;
  color: var(--app-muted);
}

.lr__foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-top: 10px;
  padding-top: 10px;
  border-top: 1px solid var(--app-border);
  font-size: 11.5px;
  color: var(--app-muted);
}

.lr__ref {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.lr__date {
  flex: 0 0 auto;
}

.lr-doc__icon {
  background: var(--app-indigo-soft);
  color: var(--app-indigo);
}

.lr-doc__actions {
  display: flex;
  gap: 6px;
}
</style>
