<template>
  <UiPageContainer class="di-page">
    <!-- ── Masthead ─────────────────────────────────────────────── -->
    <header class="di-hero">
      <span class="di-hero__glow" aria-hidden="true" />

      <div class="di-hero__copy">
        <p class="di-eyebrow">
          <span class="di-eyebrow__pulse" aria-hidden="true" />
          {{ t('documentIntelligence.workspace') }}
        </p>
        <h1 class="di-hero__title">{{ t('documentIntelligence.title') }}</h1>
        <p class="di-hero__sub">{{ t('documentIntelligence.subtitle') }}</p>
      </div>

      <div class="di-hero__side">
        <p v-if="lastSync" class="di-sync">
          <Clock class="di-icon di-icon--xs di-icon--fill" />
          {{ t('documentIntelligence.updatedAt', { time: formatTime(lastSync) }) }}
        </p>
        <div class="di-hero__actions">
          <button
            type="button"
            class="di-icon-btn"
            :aria-label="t('documentIntelligence.refresh')"
            :title="t('documentIntelligence.refresh')"
            :disabled="loading"
            @click="refreshAll"
          >
            <v-progress-circular v-if="loading" indeterminate size="16" width="2" />
            <Repeat v-else class="di-icon di-icon--fill" />
          </button>
          <button
            type="button"
            class="di-btn di-btn--primary di-btn--lg"
            :disabled="!selectedIds.length || queueing"
            @click="queueSelected"
          >
            <v-progress-circular v-if="queueing" indeterminate size="15" width="2" color="white" />
            <Microscope v-else class="di-icon" />
            {{ t('documentIntelligence.queueSelected', { count: selectedIds.length }) }}
          </button>
        </div>
      </div>
    </header>

    <!-- ── Overview: KPIs + processing pipeline ─────────────────── -->
    <section class="di-overview" aria-labelledby="di-overview-label">
      <h2 id="di-overview-label" class="di-visually-hidden">
        {{ t('documentIntelligence.statsLabel') }}
      </h2>

      <div class="di-kpis">
        <article v-for="kpi in kpis" :key="kpi.key" class="di-kpi">
          <span class="di-kpi__icon asa-tint" :class="kpi.tint" aria-hidden="true">
            <component :is="kpi.icon" class="di-icon di-icon--lg" :class="{ 'di-icon--fill': kpi.fill }" />
          </span>
          <div class="di-kpi__text">
            <p class="di-kpi__value">{{ formatNumber(kpi.value) }}</p>
            <p class="di-kpi__label">{{ kpi.label }}</p>
          </div>
        </article>
      </div>

      <div class="di-pipeline">
        <div class="di-pipeline__head">
          <p class="di-pipeline__title">{{ t('documentIntelligence.pipeline') }}</p>
          <p class="di-pipeline__total">{{ formatNumber(stats.totalDocuments) }}</p>
        </div>

        <div
          class="di-pipeline__bar"
          role="img"
          :aria-label="t('documentIntelligence.pipeline')"
        >
          <span
            v-for="segment in visibleSegments"
            :key="segment.key"
            class="di-pipeline__segment"
            :class="segment.class"
            :style="{ flexGrow: segment.value }"
          />
          <span v-if="!visibleSegments.length" class="di-pipeline__empty" aria-hidden="true" />
        </div>

        <ul class="di-legend">
          <li v-for="segment in pipelineSegments" :key="segment.key" class="di-legend__item">
            <span class="di-legend__dot" :class="segment.class" aria-hidden="true" />
            <span class="di-legend__label">{{ segment.label }}</span>
            <strong class="di-legend__value">{{ formatNumber(segment.value) }}</strong>
          </li>
        </ul>
      </div>
    </section>

    <!-- ── Search + status filters ──────────────────────────────── -->
    <section class="di-controls">
      <div class="di-searchbox">
        <Search class="di-icon di-searchbox__icon" aria-hidden="true" />
        <input
          v-model="search"
          type="search"
          dir="auto"
          class="di-searchbox__input"
          autocomplete="off"
          spellcheck="false"
          :placeholder="t('documentIntelligence.searchPlaceholder')"
          :aria-label="t('documentIntelligence.searchPlaceholder')"
          @input="onSearchInput"
          @keydown.esc="clearSearch"
        >
        <button
          v-if="search"
          type="button"
          class="di-searchbox__clear"
          :aria-label="t('documentIntelligence.clearSearch')"
          @click="clearSearch"
        >
          <X class="di-icon di-icon--xs" />
        </button>
      </div>

      <div class="di-filters" role="group" :aria-label="t('documentIntelligence.statsLabel')">
        <button
          v-for="filter in statusFilters"
          :key="filter.value"
          type="button"
          class="di-filter"
          :class="{ 'is-active': statusFilter === filter.value }"
          :aria-pressed="statusFilter === filter.value"
          @click="setStatusFilter(filter.value)"
        >
          <span v-if="filter.dot" class="di-filter__dot" :class="filter.dot" aria-hidden="true" />
          {{ filter.label }}
        </button>
      </div>
    </section>

    <!-- ── Patient roster ───────────────────────────────────────── -->
    <section class="di-roster" aria-labelledby="di-roster-title">
      <header class="di-roster__head">
        <div class="di-roster__heading">
          <h2 id="di-roster-title" class="di-roster__title">
            {{ t('documentIntelligence.patientsLabel', { count: total }) }}
          </h2>
          <p v-if="patients.length" class="di-roster__hint">
            {{ t('documentIntelligence.showingCount', { shown: patients.length, total }) }}
          </p>
        </div>

        <label v-if="patients.length" class="di-check di-check--labelled">
          <input
            type="checkbox"
            class="di-check__input"
            :checked="allSelected"
            @change="toggleSelectAll"
          >
          <span class="di-check__box" :class="{ 'is-partial': someSelected }" aria-hidden="true">
            <svg v-if="allSelected" viewBox="0 0 12 12" class="di-check__mark">
              <path
                d="M2.2 6.4 4.7 8.9 9.8 3.4"
                fill="none"
                stroke="currentColor"
                stroke-width="1.8"
                stroke-linecap="round"
                stroke-linejoin="round"
              />
            </svg>
            <span v-else-if="someSelected" class="di-check__dash" />
          </span>
          <span class="di-check__label">{{ t('documentIntelligence.selectAll') }}</span>
        </label>
      </header>

      <div v-if="loading" class="di-skeletons" aria-hidden="true">
        <div v-for="n in 5" :key="n" class="di-skel-row">
          <span class="asa-skel di-skel di-skel--check" />
          <span class="asa-skel di-skel di-skel--avatar" />
          <span class="di-skel__main">
            <span class="asa-skel di-skel di-skel--line di-skel--w40" />
            <span class="asa-skel di-skel di-skel--line di-skel--w64 di-skel--thin" />
          </span>
          <span class="asa-skel di-skel di-skel--pill" />
        </div>
      </div>

      <div v-else-if="!patients.length" class="di-empty">
        <span class="di-empty__icon asa-tint asa-tint--indigo" aria-hidden="true">
          <FolderOpen class="di-icon di-icon--xl" />
        </span>
        <p class="di-empty__title">
          {{ search || statusFilter !== 'all'
            ? t('documentIntelligence.noMatchTitle')
            : t('documentIntelligence.noDocumentsTitle') }}
        </p>
        <p class="di-empty__sub">
          {{ search || statusFilter !== 'all'
            ? t('documentIntelligence.noMatchDesc')
            : t('documentIntelligence.noDocumentsDesc') }}
        </p>
        <button
          v-if="search || statusFilter !== 'all'"
          type="button"
          class="di-btn di-btn--soft"
          @click="clearFilters"
        >
          {{ t('documentIntelligence.clearFilters') }}
        </button>
      </div>

      <div v-else class="di-rows" role="list">
        <article
          v-for="row in patients"
          :key="row.patient.id"
          class="di-row"
          :class="{ 'is-selected': isSelected(row.patient.id) }"
          role="listitem"
        >
          <label class="di-check" :title="t('documentIntelligence.selectPatient')">
            <input
              type="checkbox"
              class="di-check__input"
              :checked="isSelected(row.patient.id)"
              :aria-label="t('documentIntelligence.selectPatient')"
              @change="toggleSelect(row.patient.id)"
            >
            <span class="di-check__box" aria-hidden="true">
              <svg v-if="isSelected(row.patient.id)" viewBox="0 0 12 12" class="di-check__mark">
                <path
                  d="M2.2 6.4 4.7 8.9 9.8 3.4"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="1.8"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                />
              </svg>
            </span>
          </label>

          <span class="di-avatar asa-tint" :class="tintFor(row.patient.id)" aria-hidden="true">
            {{ initials(row.patient) }}
          </span>

          <div class="di-row__main">
            <div class="di-row__title">
              <h3 class="di-row__name">{{ row.patient.firstName }} {{ row.patient.lastName }}</h3>
              <span
                v-if="pendingCount(row)"
                class="di-badge di-badge--queued"
                :title="statusLabel('pending')"
              >
                <span class="di-badge__dot" aria-hidden="true" />
                {{ formatNumber(pendingCount(row)) }}
              </span>
              <span
                v-if="readyCount(row)"
                class="di-badge di-badge--ready"
                :title="statusLabel('completed')"
              >
                <span class="di-badge__dot" aria-hidden="true" />
                {{ formatNumber(readyCount(row)) }}
              </span>
              <span
                v-if="failedCount(row)"
                class="di-badge di-badge--failed"
                :title="statusLabel('failed')"
              >
                <span class="di-badge__dot" aria-hidden="true" />
                {{ formatNumber(failedCount(row)) }}
              </span>
            </div>

            <p class="di-row__meta">
              <span v-if="row.patient.nationalId" class="di-meta crm-ltr">{{ row.patient.nationalId }}</span>
              <span v-if="row.patient.phone" class="di-meta crm-ltr">{{ row.patient.phone }}</span>
              <span v-if="row.lastUploadedAt" class="di-meta di-meta--quiet">
                {{ t('documentIntelligence.lastUpload') }} · {{ formatDate(row.lastUploadedAt) }}
              </span>
            </p>

            <div v-if="row.documentTypes.length" class="di-row__types">
              <span v-for="type in row.documentTypes" :key="type.type" class="di-type">
                {{ typeLabel(type.type) }}<em>{{ formatNumber(type.count) }}</em>
              </span>
            </div>
          </div>

          <div class="di-row__stats">
            <div class="di-metric">
              <strong>{{ formatNumber(row.documentCount) }}</strong>
              <span>{{ t('documentIntelligence.statDocumentsShort') }}</span>
            </div>
            <div class="di-metric">
              <strong>{{ formatNumber(row.extractedTestCount) }}</strong>
              <span>{{ t('documentIntelligence.statTestsShort') }}</span>
            </div>
          </div>

          <div class="di-row__actions">
            <button type="button" class="di-btn di-btn--plain" @click="openPatient(row)">
              <Eye class="di-icon" />
              {{ t('documentIntelligence.review') }}
            </button>
            <button
              type="button"
              class="di-btn di-btn--icon"
              :aria-label="t('documentIntelligence.analyze')"
              :title="t('documentIntelligence.analyze')"
              :disabled="queueingId === row.patient.id || row.extractableCount === 0"
              @click="queuePatient(row)"
            >
              <v-progress-circular
                v-if="queueingId === row.patient.id"
                indeterminate
                size="14"
                width="2"
              />
              <Microscope v-else class="di-icon" />
            </button>
            <button
              type="button"
              class="di-btn di-btn--success"
              :disabled="confirmingId === row.patient.id || readyCount(row) === 0"
              @click="confirmPatient(row)"
            >
              <v-progress-circular
                v-if="confirmingId === row.patient.id"
                indeterminate
                size="14"
                width="2"
                color="white"
              />
              <CheckCircle v-else class="di-icon" />
              {{ t('documentIntelligence.record') }}
            </button>
          </div>
        </article>
      </div>

      <footer v-if="patients.length" class="di-roster__foot">
        <div ref="sentinelRef" class="di-sentinel" aria-hidden="true" />
        <p v-if="loadingMore" class="di-roster__more">
          <v-progress-circular indeterminate size="16" width="2" />
          {{ t('documentIntelligence.loadingMore') }}
        </p>
        <p v-else-if="!hasMore" class="di-roster__end">
          {{ t('documentIntelligence.endOfList') }}
        </p>
      </footer>
    </section>

    <!-- ── Batch action bar ─────────────────────────────────────── -->
    <Transition name="di-batch">
      <div v-if="selectedIds.length" class="di-batch" role="status">
        <span class="di-batch__count">
          {{ t('documentIntelligence.selectedCount', { count: selectedIds.length }) }}
        </span>
        <button type="button" class="di-btn di-btn--plain" @click="clearSelection">
          {{ t('documentIntelligence.clearSelection') }}
        </button>
        <button
          type="button"
          class="di-btn di-btn--primary"
          :disabled="queueing"
          @click="queueSelected"
        >
          <v-progress-circular v-if="queueing" indeterminate size="14" width="2" color="white" />
          <Microscope v-else class="di-icon" />
          {{ t('documentIntelligence.analyze') }}
        </button>
      </div>
    </Transition>

    <!-- ── Patient document sheet ───────────────────────────────── -->
    <v-dialog v-model="detailOpen" max-width="1040">
      <div class="di-sheet">
        <header class="di-sheet__head">
          <div class="di-sheet__identity">
            <span
              class="di-avatar di-avatar--lg asa-tint"
              :class="detailPatient ? tintFor(detailPatient.id) : 'asa-tint--indigo'"
              aria-hidden="true"
            >
              {{ detailPatient ? initials(detailPatient) : '?' }}
            </span>
            <div class="di-sheet__who">
              <h2 class="di-sheet__name">
                {{ detailPatient ? `${detailPatient.firstName} ${detailPatient.lastName}` : '' }}
              </h2>
              <p v-if="detailPatient?.nationalId || detailPatient?.phone" class="di-sheet__contact">
                <span v-if="detailPatient?.nationalId" class="crm-ltr">{{ detailPatient.nationalId }}</span>
                <span v-if="detailPatient?.phone" class="crm-ltr">{{ detailPatient.phone }}</span>
              </p>
            </div>
          </div>

          <div class="di-sheet__summary">
            <div class="di-sheet__stat">
              <strong>{{ formatNumber(detailDocs.length) }}</strong>
              <span>{{ t('documentIntelligence.statDocumentsShort') }}</span>
            </div>
            <div class="di-sheet__stat">
              <strong>{{ formatNumber(detailTests) }}</strong>
              <span>{{ t('documentIntelligence.statTestsShort') }}</span>
            </div>
            <div class="di-sheet__stat is-accent">
              <strong>{{ formatNumber(detailReadyCount) }}</strong>
              <span>{{ t('documentIntelligence.statReady') }}</span>
            </div>
          </div>

          <button
            type="button"
            class="di-icon-btn di-sheet__close"
            :aria-label="t('documentIntelligence.detail.close')"
            @click="detailOpen = false"
          >
            <X class="di-icon" />
          </button>
        </header>

        <div class="di-sheet__bar">
          <button
            type="button"
            class="di-btn di-btn--soft"
            :disabled="!detailPatient || detailQueueing || detailDocs.length === 0"
            @click="queueDetailPatient"
          >
            <v-progress-circular v-if="detailQueueing" indeterminate size="14" width="2" />
            <Microscope v-else class="di-icon" />
            {{ t('documentIntelligence.detail.analyzeAll') }}
          </button>
          <button
            type="button"
            class="di-btn di-btn--primary"
            :disabled="detailConfirming || detailReadyCount === 0"
            @click="confirmDetailPatient"
          >
            <v-progress-circular v-if="detailConfirming" indeterminate size="14" width="2" color="white" />
            <CheckCircle v-else class="di-icon" />
            {{ t('documentIntelligence.detail.recordReady', { count: detailReadyCount }) }}
          </button>
        </div>

        <div class="di-sheet__body">
          <div v-if="detailLoading" class="di-skeletons" aria-hidden="true">
            <div v-for="n in 4" :key="n" class="di-skel-row di-skel-row--doc">
              <span class="asa-skel di-skel di-skel--icon" />
              <span class="di-skel__main">
                <span class="asa-skel di-skel di-skel--line di-skel--w48" />
                <span class="asa-skel di-skel di-skel--line di-skel--w72 di-skel--thin" />
              </span>
            </div>
          </div>

          <div v-else-if="!detailDocs.length" class="di-empty di-empty--inline">
            <span class="di-empty__icon asa-tint asa-tint--indigo" aria-hidden="true">
              <FolderOpen class="di-icon di-icon--lg" />
            </span>
            <p class="di-empty__title">{{ t('documentIntelligence.detail.noDocs') }}</p>
          </div>

          <div v-else class="di-docs">
            <article
              v-for="doc in detailDocs"
              :key="doc.id"
              class="di-doc"
              :class="`is-${doc.status}`"
            >
              <span class="di-doc__icon asa-tint asa-tint--sm" :class="docTint(doc)" aria-hidden="true">
                <FileText class="di-icon di-icon--fill" />
              </span>

              <div class="di-doc__main">
                <p class="di-doc__name">{{ doc.fileName }}</p>
                <div class="di-doc__meta">
                  <span class="di-type">{{ typeLabel(doc.fileType) }}</span>
                  <span class="di-doc__dot" aria-hidden="true">·</span>
                  <span>{{ formatSize(doc.fileSize) }}</span>
                  <span class="di-doc__dot" aria-hidden="true">·</span>
                  <span>{{ formatDate(doc.createdAt) }}</span>
                  <span v-if="doc.status === 'completed' || doc.status === 'confirmed'" class="di-doc__tests">
                    {{ t('documentIntelligence.testsCount', { count: doc.testCount }) }}
                  </span>
                </div>
                <p v-if="doc.error" class="di-doc__error">{{ doc.error }}</p>
              </div>

              <div class="di-doc__side">
                <span class="asa-pill di-pill" :class="statusClass(doc.status)">
                  <span class="di-pill__dot" aria-hidden="true" />
                  {{ statusLabel(doc.status) }}
                </span>

                <div class="di-doc__actions">
                  <button
                    v-if="doc.status !== 'none'"
                    type="button"
                    class="di-btn di-btn--soft di-btn--sm"
                    @click="openExtraction(doc)"
                  >
                    <Eye class="di-icon di-icon--sm" />
                    {{ t('documentIntelligence.detail.openReview') }}
                  </button>
                  <button
                    v-if="doc.extractable && doc.status !== 'pending' && doc.status !== 'processing' && doc.status !== 'confirmed'"
                    type="button"
                    class="di-btn di-btn--plain di-btn--sm"
                    :disabled="busyDocId === doc.id"
                    @click="analyzeDocument(doc)"
                  >
                    <v-progress-circular v-if="busyDocId === doc.id" indeterminate size="12" width="2" />
                    <Microscope v-else class="di-icon di-icon--sm" />
                    {{ doc.status === 'none'
                      ? t('documentIntelligence.analyze')
                      : t('documentIntelligence.detail.reanalyze') }}
                  </button>
                  <button
                    v-if="doc.status === 'completed'"
                    type="button"
                    class="di-btn di-btn--success di-btn--sm"
                    :disabled="busyDocId === doc.id"
                    @click="recordDocument(doc)"
                  >
                    <v-progress-circular v-if="busyDocId === doc.id" indeterminate size="12" width="2" color="white" />
                    <CheckCircle v-else class="di-icon di-icon--sm" />
                    {{ t('documentIntelligence.record') }}
                  </button>
                </div>
              </div>
            </article>
          </div>
        </div>
      </div>
    </v-dialog>

    <DocumentExtractionDialog
      v-model="extractionOpen"
      :patient-id="detailPatient?.id || ''"
      :attachment-id="extractionDoc?.id || null"
      :file-name="extractionDoc?.fileName || ''"
      @confirmed="onExtractionConfirmed"
      @updated="onExtractionUpdated"
    />
  </UiPageContainer>
</template>

<script setup lang="ts">
import { ref, computed, nextTick, onMounted, onBeforeUnmount } from 'vue'
import Microscope from '~/components/icons/Microscope.vue'
import FolderOpen from '~/components/icons/FolderOpen.vue'
import FileText from '~/components/icons/FileText.vue'
import Eye from '~/components/icons/Eye.vue'
import X from '~/components/icons/X.vue'
import Search from '~/components/icons/Search.vue'
import Repeat from '~/components/icons/Repeat.vue'
import CheckCircle from '~/components/icons/CheckCircle.vue'
import Clock from '~/components/icons/Clock.vue'
import Activity from '~/components/icons/Activity.vue'
import DocumentExtractionDialog from '~/components/lab/DocumentExtractionDialog.vue'

type OverviewStatus = 'none' | 'pending' | 'processing' | 'completed' | 'failed' | 'confirmed'

interface PatientOverview {
  patient: {
    id: string
    firstName: string
    lastName: string
    nationalId: string | null
    phone: string | null
  }
  documentCount: number
  extractableCount: number
  extractedTestCount: number
  documentTypes: Array<{ type: string; count: number }>
  statusCounts: Record<OverviewStatus, number>
  lastUploadedAt: string | null
  lastProcessedAt: string | null
}

interface OverviewStats {
  totalPatients: number
  totalDocuments: number
  pending: number
  processing: number
  completed: number
  failed: number
  confirmed: number
  extractedTests: number
}

interface OverviewPagination {
  page: number
  limit: number
  total: number
  totalPages: number
  hasMore: boolean
}

interface OverviewResult {
  patients: PatientOverview[]
  stats: OverviewStats
  generatedAt: string
  pagination?: OverviewPagination
}

interface PatientDocument {
  id: string
  fileName: string
  fileType: string
  mimeType: string
  fileSize: number
  createdAt: string | null
  extractionId: string | null
  status: OverviewStatus
  documentType: string | null
  confidence: string | null
  processedAt: string | null
  error: string | null
  testCount: number
  extractable: boolean
}

interface ApiResponse<T> {
  success: boolean
  data: T
  message?: string
}

const { t, te, locale } = useI18n()
const { apiFetch } = useApi()
const { $toast } = useNuxtApp()

const TINTS = [
  'asa-tint--teal',
  'asa-tint--green',
  'asa-tint--orange',
  'asa-tint--amber',
  'asa-tint--rose',
  'asa-tint--indigo',
]

const patients = ref<PatientOverview[]>([])
const stats = ref<OverviewStats>({
  totalPatients: 0,
  totalDocuments: 0,
  pending: 0,
  processing: 0,
  completed: 0,
  failed: 0,
  confirmed: 0,
  extractedTests: 0,
})
const loading = ref(true)
const search = ref('')
const statusFilter = ref('all')
const selectedIds = ref<string[]>([])
const queueing = ref(false)
const queueingId = ref<string | null>(null)
const confirmingId = ref<string | null>(null)
const lastSync = ref<string | null>(null)

const PAGE_LIMIT = 20
const MAX_LIMIT = 100
const page = ref(1)
const total = ref(0)
const loadingMore = ref(false)
const hasMore = computed(() => patients.value.length < total.value)
const sentinelRef = ref<HTMLElement | null>(null)
let observer: IntersectionObserver | null = null
let requestSeq = 0

const detailOpen = ref(false)
const detailPatient = ref<PatientOverview['patient'] | null>(null)
const detailDocs = ref<PatientDocument[]>([])
const detailLoading = ref(false)
const detailQueueing = ref(false)
const detailConfirming = ref(false)
const busyDocId = ref<string | null>(null)

const extractionOpen = ref(false)
const extractionDoc = ref<PatientDocument | null>(null)

const statusFilters = computed(() => [
  { value: 'all', label: t('documentIntelligence.filterAll'), dot: '' },
  { value: 'pending', label: t('documentIntelligence.filterPending'), dot: 'di-dot--queued' },
  { value: 'ready', label: t('documentIntelligence.filterReady'), dot: 'di-dot--ready' },
  { value: 'confirmed', label: t('documentIntelligence.filterConfirmed'), dot: 'di-dot--recorded' },
  { value: 'failed', label: t('documentIntelligence.filterFailed'), dot: 'di-dot--failed' },
])

const kpis = computed(() => [
  {
    key: 'documents',
    value: stats.value.totalDocuments,
    label: t('documentIntelligence.statDocuments'),
    icon: FileText,
    tint: 'asa-tint--indigo',
    fill: true,
  },
  {
    key: 'queue',
    value: stats.value.pending + stats.value.processing,
    label: t('documentIntelligence.statPending'),
    icon: Clock,
    tint: 'asa-tint--amber',
    fill: true,
  },
  {
    key: 'ready',
    value: stats.value.completed,
    label: t('documentIntelligence.statReady'),
    icon: Microscope,
    tint: 'asa-tint--teal',
    fill: false,
  },
  {
    key: 'tests',
    value: stats.value.extractedTests,
    label: t('documentIntelligence.statTests'),
    icon: Activity,
    tint: 'asa-tint--green',
    fill: false,
  },
])

const pipelineSegments = computed(() => {
  const queued = stats.value.pending + stats.value.processing
  const ready = stats.value.completed
  const recorded = stats.value.confirmed
  const failed = stats.value.failed
  const idle = Math.max(0, stats.value.totalDocuments - queued - ready - recorded - failed)

  return [
    { key: 'queued', value: queued, label: t('documentIntelligence.status.pending'), class: 'di-seg--queued' },
    { key: 'ready', value: ready, label: t('documentIntelligence.status.completed'), class: 'di-seg--ready' },
    { key: 'recorded', value: recorded, label: t('documentIntelligence.status.confirmed'), class: 'di-seg--recorded' },
    { key: 'failed', value: failed, label: t('documentIntelligence.status.failed'), class: 'di-seg--failed' },
    { key: 'idle', value: idle, label: t('documentIntelligence.status.none'), class: 'di-seg--idle' },
  ]
})

const visibleSegments = computed(() => pipelineSegments.value.filter((segment) => segment.value > 0))

const allSelected = computed(
  () => patients.value.length > 0 && patients.value.every((row) => selectedIds.value.includes(row.patient.id)),
)
const someSelected = computed(() => selectedIds.value.length > 0 && !allSelected.value)

const detailTests = computed(() => detailDocs.value.reduce((total, doc) => total + doc.testCount, 0))
const detailReadyCount = computed(() => detailDocs.value.filter((doc) => doc.status === 'completed').length)

const hasActiveJobs = computed(
  () =>
    stats.value.pending + stats.value.processing > 0 ||
    (detailOpen.value &&
      detailDocs.value.some((doc) => doc.status === 'pending' || doc.status === 'processing')),
)

let searchTimer: ReturnType<typeof setTimeout> | null = null
let pollTimer: ReturnType<typeof setInterval> | null = null

function isSelected(id: string) {
  return selectedIds.value.includes(id)
}

function toggleSelect(id: string) {
  if (isSelected(id)) selectedIds.value = selectedIds.value.filter((value) => value !== id)
  else selectedIds.value = [...selectedIds.value, id]
}

function toggleSelectAll() {
  if (allSelected.value) selectedIds.value = []
  else selectedIds.value = patients.value.map((row) => row.patient.id)
}

function clearSelection() {
  selectedIds.value = []
}

function onSearchInput() {
  if (searchTimer) clearTimeout(searchTimer)
  searchTimer = setTimeout(() => fetchOverview(), 350)
}

function clearSearch() {
  if (!search.value) return
  search.value = ''
  if (searchTimer) clearTimeout(searchTimer)
  fetchOverview()
}

function setStatusFilter(value: string) {
  statusFilter.value = value
  fetchOverview()
}

function clearFilters() {
  search.value = ''
  statusFilter.value = 'all'
  fetchOverview()
}

function buildOverviewQuery(pageNum: number, limit: number) {
  const params = new URLSearchParams()
  if (search.value.trim()) params.set('search', search.value.trim())
  if (statusFilter.value !== 'all') params.set('status', statusFilter.value)
  params.set('page', String(pageNum))
  params.set('limit', String(limit))
  return params.toString()
}

function disconnectObserver() {
  observer?.disconnect()
  observer = null
}

function observeSentinel() {
  if (!sentinelRef.value) return
  disconnectObserver()
  observer = new IntersectionObserver(
    (entries) => {
      const entry = entries[0]
      if (entry?.isIntersecting && hasMore.value && !loading.value && !loadingMore.value) {
        page.value += 1
        loadOverviewPage(page.value)
      }
    },
    { rootMargin: '200px 0px' },
  )
  observer.observe(sentinelRef.value)
}

function pruneSelection() {
  const visible = new Set(patients.value.map((row) => row.patient.id))
  selectedIds.value = selectedIds.value.filter((id) => visible.has(id))
}

function markSynced(generatedAt?: string) {
  lastSync.value = generatedAt || new Date().toISOString()
}

async function loadOverviewPage(pageNum: number) {
  const seq = ++requestSeq
  if (pageNum === 1) loading.value = true
  else loadingMore.value = true
  try {
    const query = buildOverviewQuery(pageNum, PAGE_LIMIT)
    const res = await apiFetch<ApiResponse<OverviewResult>>(
      `/api/document-intelligence/overview?${query}`,
    )
    if (seq !== requestSeq) return
    if (res.success) {
      stats.value = res.data.stats
      markSynced(res.data.generatedAt)
      total.value = res.data.pagination?.total ?? (res.data.patients || []).length
      if (pageNum === 1) {
        patients.value = res.data.patients || []
      } else {
        const existing = new Set(patients.value.map((row) => row.patient.id))
        const fresh = (res.data.patients || []).filter((row) => !existing.has(row.patient.id))
        patients.value = [...patients.value, ...fresh]
        if ((res.data.patients || []).length === 0 || fresh.length === 0) {
          total.value = patients.value.length
        }
      }
      pruneSelection()
      await nextTick()
      observeSentinel()
    }
  } catch {
    if (seq === requestSeq) {
      if (pageNum > 1) page.value = pageNum - 1
      $toast.error(t('documentIntelligence.actionError'))
    }
  } finally {
    if (seq === requestSeq) {
      loading.value = false
      loadingMore.value = false
    }
  }
}

/**
 * Re-fetch the currently loaded window so background polling and post-action
 * refreshes don't reset the user's scroll position back to the first page.
 */
async function refreshLoaded() {
  if (loading.value) return
  const limit = Math.min(Math.max(patients.value.length, PAGE_LIMIT), MAX_LIMIT)
  const seq = ++requestSeq
  loadingMore.value = false
  try {
    const query = buildOverviewQuery(1, limit)
    const res = await apiFetch<ApiResponse<OverviewResult>>(
      `/api/document-intelligence/overview?${query}`,
    )
    if (seq !== requestSeq) return
    if (res.success) {
      patients.value = res.data.patients || []
      stats.value = res.data.stats
      markSynced(res.data.generatedAt)
      total.value = res.data.pagination?.total ?? patients.value.length
      pruneSelection()
      await nextTick()
      observeSentinel()
    }
  } catch {
    // Silent refresh — errors are surfaced by the explicit refresh button.
  }
}

async function fetchOverview(silent = false) {
  if (silent) {
    await refreshLoaded()
    return
  }
  disconnectObserver()
  page.value = 1
  await loadOverviewPage(1)
}

async function refreshAll() {
  await fetchOverview()
  if (detailOpen.value) await fetchPatientDocuments()
}

async function queuePatients(patientIds: string[]) {
  if (!patientIds.length) return
  queueing.value = true
  try {
    const res = await apiFetch<ApiResponse<{ queued: number; skipped: number; patients: number }>>(
      '/api/document-intelligence/queue',
      { method: 'POST', body: { patientIds } },
    )
    if (res.data?.queued > 0) {
      $toast.success(t('documentIntelligence.queueSuccess', { count: res.data.queued }))
    } else {
      $toast.info(t('documentIntelligence.queueNone'))
    }
    selectedIds.value = []
    await fetchOverview(true)
    if (detailOpen.value) await fetchPatientDocuments(true)
  } catch (err) {
    handleActionError(err)
  } finally {
    queueing.value = false
  }
}

async function queueSelected() {
  await queuePatients(selectedIds.value)
}

async function queuePatient(row: PatientOverview) {
  queueingId.value = row.patient.id
  try {
    await queuePatients([row.patient.id])
  } finally {
    queueingId.value = null
  }
}

async function queueDetailPatient() {
  if (!detailPatient.value) return
  detailQueueing.value = true
  try {
    const res = await apiFetch<ApiResponse<{ queued: number; skipped: number; patients: number }>>(
      '/api/document-intelligence/queue',
      { method: 'POST', body: { patientIds: [detailPatient.value.id] } },
    )
    if (res.data?.queued > 0) {
      $toast.success(t('documentIntelligence.queueSuccess', { count: res.data.queued }))
    } else {
      $toast.info(t('documentIntelligence.queueNone'))
    }
    await Promise.all([fetchOverview(true), fetchPatientDocuments(true)])
  } catch (err) {
    handleActionError(err)
  } finally {
    detailQueueing.value = false
  }
}

async function confirmPatient(row: PatientOverview) {
  confirmingId.value = row.patient.id
  try {
    await confirmExtractions(row.patient.id)
  } finally {
    confirmingId.value = null
  }
}

async function confirmDetailPatient() {
  if (!detailPatient.value) return
  detailConfirming.value = true
  try {
    await confirmExtractions(detailPatient.value.id)
  } finally {
    detailConfirming.value = false
  }
}

async function confirmExtractions(patientId: string, attachmentIds?: string[]) {
  try {
    const res = await apiFetch<ApiResponse<{ confirmed: number; failed: number; skipped: number; errors: string[] }>>(
      `/api/document-intelligence/patients/${patientId}/confirm`,
      { method: 'POST', body: attachmentIds ? { attachmentIds } : {} },
    )
    if (res.data?.confirmed > 0) {
      $toast.success(t('documentIntelligence.confirmSuccess', { count: res.data.confirmed }))
    } else {
      $toast.info(t('documentIntelligence.confirmNone'))
    }
    if (res.data?.failed > 0) {
      $toast.warning(t('documentIntelligence.confirmPartial', { count: res.data.failed }))
    }
    await fetchOverview(true)
    if (detailOpen.value) await fetchPatientDocuments(true)
  } catch (err) {
    handleActionError(err)
  }
}

async function openPatient(row: PatientOverview) {
  detailPatient.value = row.patient
  detailDocs.value = []
  detailOpen.value = true
  await fetchPatientDocuments()
}

async function fetchPatientDocuments(silent = false) {
  const patientId = detailPatient.value?.id
  if (!patientId) return
  if (!silent) detailLoading.value = true
  try {
    const res = await apiFetch<ApiResponse<PatientDocument[]>>(
      `/api/document-intelligence/patients/${patientId}/documents`,
    )
    if (res.success) detailDocs.value = res.data || []
  } catch {
    if (!silent) $toast.error(t('documentIntelligence.actionError'))
  } finally {
    if (!silent) detailLoading.value = false
  }
}

async function analyzeDocument(doc: PatientDocument) {
  const patientId = detailPatient.value?.id
  if (!patientId) return
  busyDocId.value = doc.id
  try {
    await apiFetch(`/api/patients/${patientId}/attachments/${doc.id}/extraction/reprocess`, {
      method: 'POST',
    })
    $toast.success(t('documentIntelligence.queueSuccess', { count: 1 }))
    await Promise.all([fetchOverview(true), fetchPatientDocuments(true)])
  } catch (err) {
    handleActionError(err)
  } finally {
    busyDocId.value = null
  }
}

async function recordDocument(doc: PatientDocument) {
  const patientId = detailPatient.value?.id
  if (!patientId) return
  busyDocId.value = doc.id
  try {
    await confirmExtractions(patientId, [doc.id])
  } finally {
    busyDocId.value = null
  }
}

function openExtraction(doc: PatientDocument) {
  extractionDoc.value = doc
  extractionOpen.value = true
}

async function onExtractionConfirmed() {
  await Promise.all([fetchOverview(true), fetchPatientDocuments(true)])
}

async function onExtractionUpdated() {
  await Promise.all([fetchOverview(true), fetchPatientDocuments(true)])
}

function handleActionError(err: unknown) {
  const status =
    (err as { response?: { status?: number } })?.response?.status ??
    (err as { status?: number })?.status ??
    (err as { data?: { status?: number } })?.data?.status
  $toast.error(
    status === 503 ? t('documentIntelligence.disabled') : t('documentIntelligence.actionError'),
  )
}

function pendingCount(row: PatientOverview) {
  return row.statusCounts.pending + row.statusCounts.processing
}

function readyCount(row: PatientOverview) {
  return row.statusCounts.completed
}

function failedCount(row: PatientOverview) {
  return row.statusCounts.failed
}

function statusLabel(status: OverviewStatus) {
  return t(`documentIntelligence.status.${status}`)
}

function statusClass(status: OverviewStatus) {
  switch (status) {
    case 'pending':
      return 'asa-pill--amber'
    case 'processing':
      return 'asa-pill--indigo'
    case 'completed':
      return 'asa-pill--teal'
    case 'confirmed':
      return 'asa-pill--green'
    case 'failed':
      return 'asa-pill--rose'
    default:
      return 'di-pill--muted'
  }
}

function docTint(doc: PatientDocument) {
  switch (doc.status) {
    case 'confirmed':
      return 'asa-tint--green'
    case 'completed':
      return 'asa-tint--teal'
    case 'failed':
      return 'asa-tint--rose'
    case 'pending':
    case 'processing':
      return 'asa-tint--amber'
    default:
      return 'asa-tint--indigo'
  }
}

function typeLabel(type: string) {
  const key = `documentIntelligence.types.${type}`
  return te(key) ? t(key) : type
}

function tintFor(id: string) {
  let hash = 0
  for (let index = 0; index < id.length; index++) {
    hash = (hash * 31 + id.charCodeAt(index)) >>> 0
  }
  return TINTS[hash % TINTS.length]
}

function initials(patient: PatientOverview['patient']) {
  const first = patient.firstName?.trim()?.[0] ?? ''
  const last = patient.lastName?.trim()?.[0] ?? ''
  return `${first}${last}`.toUpperCase() || '?'
}

const numberFormatter = computed(
  () => new Intl.NumberFormat(locale.value === 'fa' ? 'fa-IR' : 'en-US'),
)

function formatNumber(value: number) {
  return numberFormatter.value.format(value)
}

function formatDate(value: string | null) {
  if (!value) return '—'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return '—'
  return new Intl.DateTimeFormat(locale.value === 'fa' ? 'fa-IR' : 'en-US', {
    dateStyle: 'medium',
  }).format(date)
}

function formatTime(value: string | null) {
  if (!value) return '—'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return '—'
  return new Intl.DateTimeFormat(locale.value === 'fa' ? 'fa-IR' : 'en-US', {
    hour: '2-digit',
    minute: '2-digit',
  }).format(date)
}

function formatSize(bytes: number) {
  if (!bytes) return '0 KB'
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

onMounted(() => {
  fetchOverview()
  pollTimer = setInterval(() => {
    if (!hasActiveJobs.value) return
    fetchOverview(true)
    if (detailOpen.value) fetchPatientDocuments(true)
  }, 5000)
})

onBeforeUnmount(() => {
  if (pollTimer) clearInterval(pollTimer)
  if (searchTimer) clearTimeout(searchTimer)
  disconnectObserver()
})
</script>

<style scoped>
/* ═══════════════════════════════════════════════════════════════
   TOKENS
   ═══════════════════════════════════════════════════════════════ */
.di-page {
  width: 100%;
  max-width: 1280px;
  margin-inline: auto;
  padding-bottom: 3rem;
  color: var(--di-ink);
}

/* The dialog is teleported outside .di-page, so it needs the same tokens. */
.di-page,
.di-sheet {
  --di-accent: #0a6cff;
  --di-accent-deep: #0057d9;
  --di-accent-soft: rgba(10, 108, 255, 0.1);
  --di-accent-ring: rgba(10, 108, 255, 0.32);
  --di-surface: var(--asa-bg-card);
  --di-ring: var(--asa-card-ring);
  --di-hairline: var(--asa-sep);
  --di-ink: var(--asa-label);
  --di-ink-2: var(--asa-label-2);
  --di-ink-3: var(--asa-label-3);
  --di-canvas: color-mix(in srgb, var(--asa-label) 3%, transparent);
  --di-shadow-sm: 0 1px 2px rgba(17, 24, 39, 0.05);
  --di-shadow-lg: 0 24px 48px -24px rgba(17, 24, 39, 0.3);
  --di-ease: cubic-bezier(0.22, 1, 0.36, 1);
}

.dark .di-page,
.dark .di-sheet {
  --di-accent: #4d9bff;
  --di-accent-deep: #7ab4ff;
  --di-accent-soft: rgba(77, 155, 255, 0.14);
  --di-accent-ring: rgba(77, 155, 255, 0.42);
  --di-shadow-sm: 0 1px 2px rgba(0, 0, 0, 0.4);
  --di-shadow-lg: 0 28px 56px -28px rgba(0, 0, 0, 0.85);
}

.di-visually-hidden {
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  margin: -1px;
  overflow: hidden;
  clip: rect(0 0 0 0);
  white-space: nowrap;
  border: 0;
}

/* Icon components render an <svg> root, so size the element itself.
   Stroke icons must not be filled; fill-based icons opt in below. */
.di-icon {
  width: 16px;
  height: 16px;
  flex-shrink: 0;
}

.di-icon--fill {
  fill: currentColor;
}

.di-icon--xs {
  width: 13px;
  height: 13px;
}

.di-icon--sm {
  width: 14px;
  height: 14px;
}

.di-icon--lg {
  width: 20px;
  height: 20px;
}

.di-icon--xl {
  width: 26px;
  height: 26px;
}

/* ═══════════════════════════════════════════════════════════════
   MASTHEAD
   ═══════════════════════════════════════════════════════════════ */
.di-hero {
  position: relative;
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  justify-content: space-between;
  gap: 1.5rem;
  padding: 1.75rem 1.75rem 1.625rem;
  border: 1px solid var(--di-ring);
  border-radius: 1.625rem;
  background:
    linear-gradient(135deg, color-mix(in srgb, var(--di-accent) 7%, var(--di-surface)) 0%, var(--di-surface) 58%);
  box-shadow: var(--asa-card-shadow);
  overflow: hidden;
}

.di-hero__glow {
  position: absolute;
  inset-block-start: -120px;
  inset-inline-end: -80px;
  width: 320px;
  height: 320px;
  border-radius: 50%;
  background: radial-gradient(circle, color-mix(in srgb, var(--di-accent) 24%, transparent), transparent 68%);
  pointer-events: none;
}

.di-hero__copy {
  position: relative;
  min-width: 0;
  flex: 1 1 340px;
}

.di-eyebrow {
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  font-size: 0.6875rem;
  font-weight: 700;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  color: var(--di-accent-deep);
}

.di-eyebrow__pulse {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: var(--di-accent);
  box-shadow: 0 0 0 3px var(--di-accent-soft);
  animation: di-pulse 2.4s ease-in-out infinite;
}

.di-hero__title {
  margin-top: 0.5rem;
  font-size: clamp(1.75rem, 3vw, 2.25rem);
  font-weight: 800;
  letter-spacing: -0.035em;
  line-height: 1.1;
  color: var(--di-ink);
}

.di-hero__sub {
  margin-top: 0.5rem;
  max-width: 46ch;
  font-size: 0.8125rem;
  line-height: 1.65;
  color: var(--di-ink-2);
}

.di-hero__side {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 0.75rem;
}

.di-sync {
  display: inline-flex;
  align-items: center;
  gap: 0.375rem;
  font-size: 0.6875rem;
  font-weight: 500;
  color: var(--di-ink-3);
}

.di-hero__actions {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

/* ═══════════════════════════════════════════════════════════════
   BUTTONS
   ═══════════════════════════════════════════════════════════════ */
.di-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.375rem;
  height: 2.125rem;
  padding-inline: 0.875rem;
  border: 1px solid transparent;
  border-radius: 0.625rem;
  background: transparent;
  font-family: inherit;
  font-size: 0.75rem;
  font-weight: 600;
  letter-spacing: 0.01em;
  color: var(--di-ink);
  white-space: nowrap;
  cursor: pointer;
  transition:
    background-color 160ms var(--di-ease),
    border-color 160ms var(--di-ease),
    color 160ms var(--di-ease),
    transform 120ms var(--di-ease),
    box-shadow 160ms var(--di-ease);
}

.di-btn:active:not(:disabled) {
  transform: scale(0.975);
}

.di-btn:focus-visible {
  outline: 3px solid var(--di-accent-ring);
  outline-offset: 2px;
}

.di-btn:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}

.di-btn--lg {
  height: 2.5rem;
  padding-inline: 1.125rem;
  font-size: 0.8125rem;
  border-radius: 0.75rem;
}

.di-btn--sm {
  height: 1.875rem;
  padding-inline: 0.625rem;
  font-size: 0.6875rem;
  border-radius: 0.5rem;
}

.di-btn--primary {
  background: var(--di-accent);
  color: #ffffff;
  box-shadow: 0 1px 2px rgba(10, 108, 255, 0.28), inset 0 -1px 0 rgba(0, 0, 0, 0.12);
}

.di-btn--primary:hover:not(:disabled) {
  background: var(--di-accent-deep);
}

.di-btn--soft {
  background: var(--di-accent-soft);
  color: var(--di-accent-deep);
}

.di-btn--soft:hover:not(:disabled) {
  background: color-mix(in srgb, var(--di-accent) 18%, transparent);
}

.di-btn--plain {
  border-color: var(--di-ring);
  color: var(--di-ink-2);
}

.di-btn--plain:hover:not(:disabled) {
  background: var(--di-canvas);
  color: var(--di-ink);
}

.di-btn--success {
  background: var(--asa-green-soft);
  color: var(--asa-green);
}

.di-btn--success:hover:not(:disabled) {
  background: color-mix(in srgb, var(--asa-green) 24%, transparent);
}

.di-btn--icon {
  width: 2.125rem;
  padding: 0;
  border-color: var(--di-ring);
  color: var(--di-ink-2);
}

.di-btn--icon:hover:not(:disabled) {
  background: var(--di-canvas);
  color: var(--di-ink);
}

.di-icon-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 2.5rem;
  height: 2.5rem;
  border: 1px solid var(--di-ring);
  border-radius: 0.75rem;
  background: color-mix(in srgb, var(--di-surface) 70%, transparent);
  color: var(--di-ink-2);
  cursor: pointer;
  transition:
    background-color 160ms var(--di-ease),
    color 160ms var(--di-ease),
    border-color 160ms var(--di-ease);
}

.di-icon-btn:hover:not(:disabled) {
  background: var(--di-surface);
  color: var(--di-ink);
  border-color: color-mix(in srgb, var(--di-ink) 16%, transparent);
}

.di-icon-btn:focus-visible {
  outline: 3px solid var(--di-accent-ring);
  outline-offset: 2px;
}

.di-icon-btn:disabled {
  opacity: 0.5;
  cursor: default;
}

/* ═══════════════════════════════════════════════════════════════
   OVERVIEW
   ═══════════════════════════════════════════════════════════════ */
.di-overview {
  display: grid;
  grid-template-columns: minmax(0, 1.2fr) minmax(0, 1fr);
  gap: 1.75rem;
  margin-top: 1.125rem;
  padding: 1.375rem 1.5rem;
  border: 1px solid var(--di-ring);
  border-radius: 1.375rem;
  background: var(--di-surface);
  box-shadow: var(--asa-card-shadow);
}

.di-kpis {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 1.125rem 1.5rem;
  align-content: center;
}

.di-kpi {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  min-width: 0;
}

.di-kpi__icon {
  width: 2.5rem;
  height: 2.5rem;
  border-radius: 0.75rem;
}

.di-kpi__text {
  min-width: 0;
}

.di-kpi__value {
  font-size: 1.375rem;
  font-weight: 800;
  letter-spacing: -0.03em;
  line-height: 1.1;
  font-variant-numeric: tabular-nums;
  color: var(--di-ink);
}

.di-kpi__label {
  margin-top: 0.1875rem;
  font-size: 0.6875rem;
  font-weight: 500;
  color: var(--di-ink-2);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.di-pipeline {
  display: flex;
  flex-direction: column;
  justify-content: center;
  gap: 0.75rem;
  padding-inline-start: 1.75rem;
  border-inline-start: 1px solid var(--di-hairline);
}

.di-pipeline__head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 0.75rem;
}

.di-pipeline__title {
  font-size: 0.75rem;
  font-weight: 600;
  color: var(--di-ink-2);
}

.di-pipeline__total {
  font-size: 0.6875rem;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
  color: var(--di-ink-3);
}

.di-pipeline__bar {
  display: flex;
  gap: 3px;
  height: 0.625rem;
  border-radius: 9999px;
  overflow: hidden;
  background: var(--di-canvas);
}

.di-pipeline__segment {
  flex-basis: 0;
  min-width: 3px;
  border-radius: 9999px;
  transition: flex-grow 420ms var(--di-ease);
}

.di-pipeline__empty {
  flex: 1;
  background: var(--di-canvas);
}

.di-legend {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 0.375rem 1rem;
  margin: 0;
  padding: 0;
  list-style: none;
}

.di-legend__item {
  display: flex;
  align-items: center;
  gap: 0.375rem;
  font-size: 0.6875rem;
  color: var(--di-ink-2);
}

.di-legend__dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  flex-shrink: 0;
}

.di-legend__label {
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}

.di-legend__value {
  margin-inline-start: auto;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
  color: var(--di-ink);
}

/* Pipeline colors */
.di-seg--queued {
  background: var(--asa-amber);
}

.di-seg--ready {
  background: var(--di-accent);
}

.di-seg--recorded {
  background: var(--asa-green);
}

.di-seg--failed {
  background: var(--asa-rose);
}

.di-seg--idle {
  background: color-mix(in srgb, var(--di-ink) 16%, transparent);
}

.di-legend__dot.di-seg--idle {
  background: color-mix(in srgb, var(--di-ink) 26%, transparent);
}

/* ═══════════════════════════════════════════════════════════════
   CONTROLS
   ═══════════════════════════════════════════════════════════════ */
.di-controls {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.75rem;
  margin-top: 1.125rem;
}

.di-searchbox {
  position: relative;
  display: flex;
  align-items: center;
  gap: 0.5rem;
  flex: 1 1 20rem;
  min-width: 0;
  height: 2.75rem;
  padding-inline: 0.875rem;
  border: 1px solid var(--di-ring);
  border-radius: 0.875rem;
  background: var(--di-surface);
  box-shadow: var(--di-shadow-sm);
  transition: border-color 160ms var(--di-ease), box-shadow 160ms var(--di-ease);
}

.di-searchbox:focus-within {
  border-color: var(--di-accent);
  box-shadow: 0 0 0 3px var(--di-accent-soft);
}

.di-searchbox__icon {
  color: var(--di-ink-3);
}

.di-searchbox__input {
  flex: 1;
  min-width: 0;
  height: 100%;
  border: none;
  background: transparent;
  font-family: inherit;
  font-size: 0.8125rem;
  color: var(--di-ink);
  outline: none;
}

.di-searchbox__input::placeholder {
  color: var(--di-ink-3);
}

.di-searchbox__input::-webkit-search-cancel-button {
  display: none;
}

.di-searchbox__clear {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 1.375rem;
  height: 1.375rem;
  border: none;
  border-radius: 50%;
  background: var(--di-canvas);
  color: var(--di-ink-2);
  cursor: pointer;
  transition: background-color 160ms var(--di-ease), color 160ms var(--di-ease);
}

.di-searchbox__clear:hover {
  background: color-mix(in srgb, var(--di-ink) 14%, transparent);
  color: var(--di-ink);
}

.di-filters {
  display: flex;
  flex-wrap: wrap;
  gap: 0.25rem;
  padding: 0.25rem;
  border: 1px solid var(--di-ring);
  border-radius: 0.875rem;
  background: color-mix(in srgb, var(--di-ink) 4%, var(--di-surface));
}

.di-filter {
  display: inline-flex;
  align-items: center;
  gap: 0.375rem;
  height: 2.125rem;
  padding-inline: 0.75rem;
  border: none;
  border-radius: 0.625rem;
  background: transparent;
  font-family: inherit;
  font-size: 0.75rem;
  font-weight: 600;
  color: var(--di-ink-2);
  cursor: pointer;
  transition:
    background-color 160ms var(--di-ease),
    color 160ms var(--di-ease),
    box-shadow 160ms var(--di-ease);
}

.di-filter:hover {
  color: var(--di-ink);
}

.di-filter:focus-visible {
  outline: 3px solid var(--di-accent-ring);
  outline-offset: 1px;
}

.di-filter.is-active {
  background: var(--di-surface);
  color: var(--di-ink);
  box-shadow: 0 1px 2px rgba(17, 24, 39, 0.08);
}

.dark .di-filter.is-active {
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.5);
}

.di-filter__dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  flex-shrink: 0;
}

.di-dot--queued {
  background: var(--asa-amber);
}

.di-dot--ready {
  background: var(--di-accent);
}

.di-dot--recorded {
  background: var(--asa-green);
}

.di-dot--failed {
  background: var(--asa-rose);
}

/* ═══════════════════════════════════════════════════════════════
   ROSTER
   ═══════════════════════════════════════════════════════════════ */
.di-roster {
  margin-top: 1.125rem;
  border: 1px solid var(--di-ring);
  border-radius: 1.375rem;
  background: var(--di-surface);
  box-shadow: var(--asa-card-shadow);
  overflow: hidden;
}

.di-roster__head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
  padding: 1rem 1.25rem;
  border-bottom: 1px solid var(--di-hairline);
}

.di-roster__heading {
  min-width: 0;
}

.di-roster__title {
  font-size: 0.875rem;
  font-weight: 700;
  letter-spacing: -0.01em;
  color: var(--di-ink);
}

.di-roster__hint {
  margin-top: 0.125rem;
  font-size: 0.6875rem;
  color: var(--di-ink-3);
  font-variant-numeric: tabular-nums;
}

.di-rows {
  display: flex;
  flex-direction: column;
}

.di-row {
  position: relative;
  display: grid;
  grid-template-columns: auto auto minmax(0, 1fr) auto auto;
  align-items: center;
  gap: 0.875rem;
  padding: 0.9375rem 1.25rem;
  transition: background-color 160ms var(--di-ease);
}

.di-row + .di-row {
  border-top: 1px solid var(--di-hairline);
}

.di-row::before {
  content: '';
  position: absolute;
  inset-block: 0.625rem;
  inset-inline-start: 0;
  width: 3px;
  border-radius: 0 3px 3px 0;
  background: var(--di-accent);
  opacity: 0;
  transition: opacity 160ms var(--di-ease);
}

.di-row.is-selected {
  background: color-mix(in srgb, var(--di-accent) 5%, transparent);
}

.di-row.is-selected::before {
  opacity: 1;
}

@media (hover: hover) {
  .di-row:hover {
    background: color-mix(in srgb, var(--di-ink) 3%, transparent);
  }
}

.di-row__main {
  min-width: 0;
}

.di-row__title {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.375rem;
}

.di-row__name {
  font-size: 0.875rem;
  font-weight: 700;
  letter-spacing: -0.01em;
  color: var(--di-ink);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.di-row__meta {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.375rem;
  margin-top: 0.25rem;
}

.di-meta {
  padding: 0.0625rem 0.375rem;
  border-radius: 0.375rem;
  background: var(--di-canvas);
  font-size: 0.6875rem;
  font-variant-numeric: tabular-nums;
  color: var(--di-ink-2);
}

.di-meta--quiet {
  background: transparent;
  padding-inline: 0;
  color: var(--di-ink-3);
}

.di-row__types {
  display: flex;
  flex-wrap: wrap;
  gap: 0.25rem;
  margin-top: 0.375rem;
}

.di-type {
  display: inline-flex;
  align-items: center;
  gap: 0.25rem;
  padding: 0.125rem 0.4375rem;
  border: 1px solid var(--di-ring);
  border-radius: 0.4375rem;
  font-size: 0.625rem;
  font-weight: 600;
  color: var(--di-ink-2);
}

.di-type em {
  font-style: normal;
  font-variant-numeric: tabular-nums;
  color: var(--di-ink-3);
}

.di-row__stats {
  display: flex;
  align-items: center;
  gap: 0.875rem;
  padding-inline: 0.25rem;
}

.di-metric {
  min-width: 2.25rem;
  text-align: center;
}

.di-metric strong {
  display: block;
  font-size: 0.9375rem;
  font-weight: 800;
  letter-spacing: -0.02em;
  line-height: 1.15;
  font-variant-numeric: tabular-nums;
  color: var(--di-ink);
}

.di-metric span {
  display: block;
  margin-top: 0.125rem;
  font-size: 0.5625rem;
  font-weight: 600;
  letter-spacing: 0.03em;
  text-transform: uppercase;
  color: var(--di-ink-3);
  white-space: nowrap;
}

.di-row__actions {
  display: flex;
  align-items: center;
  gap: 0.375rem;
}

/* Row status badges */
.di-badge {
  display: inline-flex;
  align-items: center;
  gap: 0.25rem;
  height: 1.125rem;
  padding-inline: 0.375rem;
  border-radius: 9999px;
  font-size: 0.625rem;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
}

.di-badge__dot {
  width: 5px;
  height: 5px;
  border-radius: 50%;
  background: currentColor;
}

.di-badge--queued {
  background: var(--asa-amber-soft);
  color: var(--asa-amber);
}

.di-badge--ready {
  background: var(--asa-accent-soft);
  color: var(--asa-accent-deep);
}

.di-badge--failed {
  background: var(--asa-rose-soft);
  color: var(--asa-rose);
}

/* Avatar */
.di-avatar {
  width: 2.75rem;
  height: 2.75rem;
  border-radius: 0.875rem;
  font-size: 0.8125rem;
  font-weight: 700;
  letter-spacing: 0.01em;
}

.di-avatar--lg {
  width: 3.25rem;
  height: 3.25rem;
  border-radius: 1rem;
  font-size: 0.9375rem;
}

/* Checkbox */
.di-check {
  position: relative;
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  cursor: pointer;
  user-select: none;
}

.di-check__input {
  position: absolute;
  width: 1px;
  height: 1px;
  opacity: 0;
  pointer-events: none;
}

.di-check__box {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 1.125rem;
  height: 1.125rem;
  border: 1.5px solid color-mix(in srgb, var(--di-ink) 26%, transparent);
  border-radius: 0.375rem;
  background: transparent;
  color: #ffffff;
  transition:
    background-color 150ms var(--di-ease),
    border-color 150ms var(--di-ease);
}

.di-check:hover .di-check__box {
  border-color: var(--di-accent);
}

.di-check__input:checked + .di-check__box,
.di-check__box.is-partial {
  background: var(--di-accent);
  border-color: var(--di-accent);
}

.di-check__input:focus-visible + .di-check__box {
  outline: 3px solid var(--di-accent-ring);
  outline-offset: 2px;
}

.di-check__mark {
  width: 0.75rem;
  height: 0.75rem;
}

.di-check__dash {
  width: 0.5rem;
  height: 1.5px;
  border-radius: 1px;
  background: #ffffff;
}

.di-check__label {
  font-size: 0.75rem;
  font-weight: 600;
  color: var(--di-ink-2);
}

.di-check--labelled {
  padding: 0.25rem 0.5rem;
  border-radius: 0.5rem;
  transition: background-color 160ms var(--di-ease);
}

.di-check--labelled:hover {
  background: var(--di-canvas);
}

/* Roster footer */
.di-roster__foot {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.5rem;
  padding: 0.75rem 1.25rem 1rem;
  border-top: 1px solid var(--di-hairline);
}

.di-sentinel {
  width: 100%;
  height: 1px;
}

.di-roster__more {
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  font-size: 0.75rem;
  color: var(--di-ink-2);
}

.di-roster__end {
  font-size: 0.6875rem;
  color: var(--di-ink-3);
}

/* ═══════════════════════════════════════════════════════════════
   EMPTY + SKELETON
   ═══════════════════════════════════════════════════════════════ */
.di-empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.5rem;
  padding: 3rem 1.5rem;
  text-align: center;
}

.di-empty--inline {
  padding: 2rem 1rem;
}

.di-empty__icon {
  width: 3.5rem;
  height: 3.5rem;
  border-radius: 1.125rem;
  margin-bottom: 0.25rem;
}

.di-empty--inline .di-empty__icon {
  width: 2.75rem;
  height: 2.75rem;
  border-radius: 0.875rem;
}

.di-empty__title {
  font-size: 0.875rem;
  font-weight: 700;
  color: var(--di-ink);
}

.di-empty__sub {
  max-width: 30rem;
  font-size: 0.75rem;
  line-height: 1.65;
  color: var(--di-ink-2);
}

.di-empty .di-btn {
  margin-top: 0.5rem;
}

.di-skeletons {
  display: flex;
  flex-direction: column;
}

.di-skel-row {
  display: flex;
  align-items: center;
  gap: 0.875rem;
  padding: 1rem 1.25rem;
}

.di-skel-row + .di-skel-row {
  border-top: 1px solid var(--di-hairline);
}

.di-skel {
  border-radius: 0.5rem;
}

.di-skel--check {
  width: 1.125rem;
  height: 1.125rem;
  border-radius: 0.375rem;
  flex-shrink: 0;
}

.di-skel--avatar {
  width: 2.75rem;
  height: 2.75rem;
  border-radius: 0.875rem;
  flex-shrink: 0;
}

.di-skel--icon {
  width: 2rem;
  height: 2rem;
  border-radius: 0.625rem;
  flex-shrink: 0;
}

.di-skel--pill {
  width: 5.5rem;
  height: 1.75rem;
  margin-inline-start: auto;
}

.di-skel__main {
  display: flex;
  flex-direction: column;
  gap: 0.4375rem;
  flex: 1;
  min-width: 0;
}

.di-skel--line {
  height: 0.75rem;
}

.di-skel--thin {
  height: 0.5rem;
}

.di-skel--w40 {
  width: 40%;
}

.di-skel--w48 {
  width: 48%;
}

.di-skel--w64 {
  width: 64%;
}

.di-skel--w72 {
  width: 72%;
}

/* ═══════════════════════════════════════════════════════════════
   BATCH BAR
   ═══════════════════════════════════════════════════════════════ */
.di-batch {
  position: fixed;
  inset-block-end: 1.25rem;
  inset-inline: 0;
  z-index: 40;
  display: flex;
  align-items: center;
  gap: 0.75rem;
  width: fit-content;
  max-width: calc(100vw - 2rem);
  margin-inline: auto;
  padding: 0.5rem 0.5rem 0.5rem 1rem;
  border: 1px solid var(--di-ring);
  border-radius: 9999px;
  background: color-mix(in srgb, var(--di-surface) 88%, transparent);
  box-shadow: var(--di-shadow-lg);
  backdrop-filter: blur(20px) saturate(1.6);
  -webkit-backdrop-filter: blur(20px) saturate(1.6);
}

.di-batch__count {
  font-size: 0.75rem;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
  color: var(--di-ink);
}

.di-batch-enter-active,
.di-batch-leave-active {
  transition: opacity 220ms var(--di-ease), transform 220ms var(--di-ease);
}

.di-batch-enter-from,
.di-batch-leave-to {
  opacity: 0;
  transform: translateY(0.75rem);
}

/* ═══════════════════════════════════════════════════════════════
   PATIENT SHEET (dialog)
   ═══════════════════════════════════════════════════════════════ */
.di-sheet {
  display: flex;
  flex-direction: column;
  width: 100%;
  max-height: 90vh;
  border: 1px solid var(--di-ring);
  border-radius: 1.5rem;
  background: var(--di-surface);
  box-shadow: var(--di-shadow-lg);
  overflow: hidden;
}

.di-sheet__head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: flex-start;
  gap: 1rem;
  padding: 1.25rem 1.5rem 1rem;
  border-bottom: 1px solid var(--di-hairline);
}

.di-sheet__identity {
  display: flex;
  align-items: center;
  gap: 0.875rem;
  min-width: 0;
  flex: 0 1 auto;
}

.di-sheet__who {
  min-width: 0;
}

.di-sheet__name {
  font-size: 1.125rem;
  font-weight: 800;
  letter-spacing: -0.025em;
  color: var(--di-ink);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.di-sheet__contact {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  margin-top: 0.1875rem;
  font-size: 0.6875rem;
  font-variant-numeric: tabular-nums;
  color: var(--di-ink-2);
}

.di-sheet__summary {
  display: flex;
  align-items: center;
  gap: 1.25rem;
  padding-inline: 0.25rem;
}

.di-sheet__stat {
  text-align: center;
}

.di-sheet__stat strong {
  display: block;
  font-size: 1.0625rem;
  font-weight: 800;
  letter-spacing: -0.02em;
  line-height: 1.1;
  font-variant-numeric: tabular-nums;
  color: var(--di-ink);
}

.di-sheet__stat span {
  display: block;
  margin-top: 0.125rem;
  font-size: 0.5625rem;
  font-weight: 600;
  letter-spacing: 0.03em;
  text-transform: uppercase;
  color: var(--di-ink-3);
}

.di-sheet__stat.is-accent strong {
  color: var(--di-accent-deep);
}

.di-sheet__close {
  flex-shrink: 0;
  margin-inline-start: auto;
}

.di-sheet__bar {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  padding: 0.75rem 1.5rem;
  border-bottom: 1px solid var(--di-hairline);
  background: color-mix(in srgb, var(--di-ink) 2%, transparent);
}

.di-sheet__body {
  flex: 1 1 auto;
  min-height: 0;
  padding: 1rem 1.5rem 1.5rem;
  overflow-y: auto;
  overscroll-behavior: contain;
}

/* Documents */
.di-docs {
  display: flex;
  flex-direction: column;
  gap: 0.625rem;
}

.di-doc {
  position: relative;
  display: grid;
  grid-template-columns: auto minmax(0, 1fr) auto;
  align-items: center;
  gap: 0.875rem;
  padding: 0.75rem 0.875rem;
  border: 1px solid var(--di-ring);
  border-radius: 0.875rem;
  background: color-mix(in srgb, var(--di-ink) 2%, transparent);
  transition: border-color 160ms var(--di-ease), background-color 160ms var(--di-ease);
}

.di-doc::before {
  content: '';
  position: absolute;
  inset-block: 0.625rem;
  inset-inline-start: 0;
  width: 3px;
  border-radius: 0 3px 3px 0;
  background: var(--di-ink-3);
}

.di-doc.is-completed::before {
  background: var(--di-accent);
}

.di-doc.is-confirmed::before {
  background: var(--asa-green);
}

.di-doc.is-failed::before {
  background: var(--asa-rose);
}

.di-doc.is-pending::before,
.di-doc.is-processing::before {
  background: var(--asa-amber);
}

@media (hover: hover) {
  .di-doc:hover {
    background: color-mix(in srgb, var(--di-ink) 4%, transparent);
  }
}

.di-doc__icon {
  width: 2rem;
  height: 2rem;
  border-radius: 0.625rem;
}

.di-doc__main {
  min-width: 0;
}

.di-doc__name {
  font-size: 0.8125rem;
  font-weight: 600;
  color: var(--di-ink);
  overflow-wrap: anywhere;
}

.di-doc__meta {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.375rem;
  margin-top: 0.1875rem;
  font-size: 0.6875rem;
  color: var(--di-ink-2);
}

.di-doc__dot {
  color: var(--di-ink-3);
}

.di-doc__tests {
  padding: 0.0625rem 0.375rem;
  border-radius: 0.375rem;
  background: var(--di-canvas);
  font-weight: 600;
  color: var(--di-ink-2);
}

.di-doc__error {
  margin-top: 0.25rem;
  font-size: 0.6875rem;
  color: var(--asa-rose);
}

.di-doc__side {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  flex-wrap: wrap;
  justify-content: flex-end;
}

.di-doc__actions {
  display: flex;
  flex-wrap: wrap;
  gap: 0.375rem;
}

.di-pill {
  padding: 0.1875rem 0.5rem !important;
  font-size: 0.625rem;
}

.di-pill__dot {
  width: 5px;
  height: 5px;
  border-radius: 50%;
  background: currentColor;
}

.di-pill--muted {
  background: color-mix(in srgb, var(--di-ink) 8%, transparent);
  color: var(--di-ink-2);
}

/* ═══════════════════════════════════════════════════════════════
   ANIMATION
   ═══════════════════════════════════════════════════════════════ */
@keyframes di-pulse {
  0%,
  100% {
    opacity: 1;
    transform: scale(1);
  }

  50% {
    opacity: 0.45;
    transform: scale(0.82);
  }
}

/* ═══════════════════════════════════════════════════════════════
   RESPONSIVE
   ═══════════════════════════════════════════════════════════════ */
@media (max-width: 1100px) {
  .di-overview {
    grid-template-columns: minmax(0, 1fr);
    gap: 1.25rem;
  }

  .di-pipeline {
    padding-inline-start: 0;
    padding-block-start: 1.125rem;
    border-inline-start: none;
    border-block-start: 1px solid var(--di-hairline);
  }

  .di-row {
    grid-template-columns: auto auto minmax(0, 1fr) auto;
    row-gap: 0.75rem;
  }

  .di-row__stats {
    grid-column: 3 / 5;
    justify-content: flex-start;
    padding: 0;
  }

  .di-row__actions {
    grid-column: 1 / -1;
    justify-content: flex-end;
  }
}

@media (max-width: 720px) {
  .di-page {
    padding-bottom: 2rem;
  }

  .di-hero {
    padding: 1.25rem;
    border-radius: 1.25rem;
  }

  .di-hero__side {
    width: 100%;
    align-items: stretch;
  }

  .di-sync {
    order: 2;
    justify-content: flex-start;
  }

  .di-hero__actions {
    justify-content: space-between;
  }

  .di-hero__actions .di-btn--lg {
    flex: 1;
  }

  .di-overview {
    padding: 1.125rem;
    border-radius: 1.125rem;
  }

  .di-kpis {
    gap: 1rem;
  }

  .di-kpi__value {
    font-size: 1.25rem;
  }

  .di-legend {
    grid-template-columns: minmax(0, 1fr);
  }

  .di-controls {
    flex-direction: column;
    align-items: stretch;
  }

  .di-filters {
    overflow-x: auto;
    flex-wrap: nowrap;
    scrollbar-width: none;
  }

  .di-filters::-webkit-scrollbar {
    display: none;
  }

  .di-filter {
    flex-shrink: 0;
  }

  .di-row {
    grid-template-columns: auto auto minmax(0, 1fr);
    padding: 0.875rem 1rem;
    gap: 0.75rem;
  }

  .di-row__stats {
    grid-column: 3;
  }

  .di-row__actions {
    grid-column: 1 / -1;
  }

  .di-row__actions .di-btn--soft {
    flex: 1;
  }

  .di-roster__head {
    padding: 0.875rem 1rem;
  }

  .di-sheet__head {
    padding: 1rem;
  }

  .di-sheet__summary {
    order: 3;
    width: 100%;
    justify-content: space-between;
    gap: 0.5rem;
    padding: 0.75rem 0;
    border-top: 1px solid var(--di-hairline);
  }

  .di-sheet__close {
    position: absolute;
    inset-block-start: 0.75rem;
    inset-inline-end: 0.75rem;
  }

  .di-sheet__head {
    position: relative;
  }

  .di-sheet__bar {
    padding: 0.75rem 1rem;
  }

  .di-sheet__body {
    padding: 0.875rem 1rem 1.25rem;
  }

  .di-doc {
    grid-template-columns: auto minmax(0, 1fr);
  }

  .di-doc__side {
    grid-column: 1 / -1;
    justify-content: space-between;
  }

  .di-doc__actions {
    justify-content: flex-end;
  }

  .di-batch {
    inset-block-end: 0.75rem;
    width: calc(100vw - 1.5rem);
    justify-content: space-between;
  }
}

@media (max-width: 420px) {
  .di-kpis {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 0.875rem;
  }

  .di-kpi {
    gap: 0.5rem;
  }

  .di-kpi__icon {
    width: 2.125rem;
    height: 2.125rem;
    border-radius: 0.625rem;
  }

  .di-kpi__value {
    font-size: 1.125rem;
  }

  .di-kpi__label {
    font-size: 0.625rem;
    white-space: normal;
    overflow: visible;
    text-overflow: clip;
    line-height: 1.35;
  }

  .di-row__stats {
    display: none;
  }

  .di-batch {
    flex-wrap: wrap;
    border-radius: 1rem;
  }
}

@media (prefers-reduced-motion: reduce) {
  .di-eyebrow__pulse {
    animation: none;
  }

  .di-batch-enter-active,
  .di-batch-leave-active,
  .di-pipeline__segment {
    transition: none;
  }
}
</style>
