<template>
  <v-dialog
    :model-value="modelValue"
    max-width="1200"
    persistent
    scrollable
    :content-props="{ dir: isRtl ? 'rtl' : 'ltr' }"
    @update:model-value="emit('update:modelValue', $event)"
  >
    <v-card class="xdlg" elevation="0">
      <!-- ─── Header ─── -->
      <header class="xdlg__head">
        <div class="xdlg__head-main">
          <span class="xdlg__head-icon" aria-hidden="true">
            <Microscope class="w-4! h-4! fill-current" />
          </span>
          <div class="xdlg__head-text">
            <h2 class="xdlg__title">
              {{ t('labResults.extraction.title') }}
            </h2>
            <p class="xdlg__file" :title="fileName">
              {{ fileName || '—' }}
            </p>
            <p v-if="fileMeta" class="xdlg__meta">
              {{ fileMeta }}
              <template v-if="attachment?.createdAt">
                · {{ t('labResults.extraction.uploadedAt') }} {{ formatDate(attachment.createdAt) }}
              </template>
            </p>
          </div>
        </div>

        <div class="xdlg__head-side">
          <span class="asa-pill" :class="statusPill">
            {{ statusText }}
          </span>
          <button
            type="button"
            class="xdlg__close"
            :aria-label="t('common.close')"
            :disabled="busy"
            @click="close"
          >
            <X class="w-4! h-4! fill-current" />
          </button>
        </div>
      </header>

      <!-- ─── Body (single scroll container) ─── -->
      <v-card-text class="xdlg__body">
        <div class="xdlg__grid">
          <!-- Preview -->
          <aside class="xdlg__preview">
            <div class="xdlg__pane-head">
              <p class="xdlg__eyebrow">
                {{ t('labResults.extraction.preview') }}
              </p>
              <div class="xdlg__pane-actions">
                <button
                  type="button"
                  class="xdlg__icon-btn"
                  :disabled="!previewUrl"
                  :aria-label="t('labResults.extraction.openOriginal')"
                  :title="t('labResults.extraction.openOriginal')"
                  @click="openOriginal"
                >
                  <Eye class="w-4! h-4! fill-current" />
                </button>
                <button
                  type="button"
                  class="xdlg__icon-btn"
                  :disabled="!attachmentId"
                  :aria-label="t('labResults.extraction.download')"
                  :title="t('labResults.extraction.download')"
                  @click="downloadOriginal"
                >
                  <Download class="w-4! h-4! fill-current" />
                </button>
              </div>
            </div>

            <div class="xdlg__frame">
              <div v-if="previewLoading" class="xdlg__preview-state">
                <v-progress-circular indeterminate size="24" width="2" color="#94a3b8" />
              </div>

              <img
                v-else-if="previewUrl && isImage"
                :src="previewUrl"
                :alt="fileName || t('labResults.extraction.preview')"
                class="xdlg__image"
                loading="lazy"
                decoding="async"
              >

              <iframe
                v-else-if="previewUrl && isPdf"
                :src="previewUrl"
                :title="fileName || t('labResults.extraction.preview')"
                class="xdlg__pdf"
              />

              <div v-else-if="previewUrl" class="xdlg__preview-state">
                <FileText class="w-6! h-6! fill-current" />
                <a
                  :href="previewUrl"
                  target="_blank"
                  rel="noopener noreferrer"
                  class="xdlg__link"
                >
                  <Eye class="w-4! h-4! fill-current" />
                  {{ t('labResults.extraction.openOriginal') }}
                </a>
              </div>

              <div v-else class="xdlg__preview-state xdlg__preview-state--muted">
                <FileText class="w-6! h-6! fill-current" />
                <p class="xdlg__preview-text">
                  {{ previewError
                    ? t('labResults.extraction.previewError')
                    : t('labResults.extraction.previewUnavailable') }}
                </p>
                <button
                  v-if="previewError"
                  type="button"
                  class="asa-btn asa-btn--ghost asa-btn--sm"
                  @click="loadPreview"
                >
                  {{ t('labResults.extraction.retry') }}
                </button>
              </div>
            </div>
          </aside>

          <!-- Extracted data -->
          <section class="xdlg__details">
            <div v-if="loading" class="xdlg__stack" aria-busy="true">
              <div v-for="n in 4" :key="n" class="asa-skel xdlg__skel" />
            </div>

            <div v-else-if="loadError" class="xdlg__banner xdlg__banner--rose">
              <span class="xdlg__banner-icon">
                <CloseCircle class="w-4! h-4! fill-current" />
              </span>
              <div class="xdlg__banner-body">
                <p>{{ loadError }}</p>
                <button
                  type="button"
                  class="asa-btn asa-btn--ghost asa-btn--sm xdlg__banner-action"
                  @click="load()"
                >
                  {{ t('labResults.extraction.retry') }}
                </button>
              </div>
            </div>

            <div v-else-if="!extraction" class="xdlg__empty">
              <span class="xdlg__empty-icon" aria-hidden="true">
                <Microscope class="w-6! h-6! fill-current" />
              </span>
              <p class="xdlg__empty-title">
                {{ t('labResults.extraction.notQueued') }}
              </p>
              <p class="xdlg__empty-desc">
                {{ t('labResults.extraction.notQueuedDesc') }}
              </p>
              <button
                type="button"
                class="asa-btn asa-btn--primary xdlg__empty-action"
                :disabled="reprocessing"
                @click="reprocess"
              >
                <v-progress-circular
                  v-if="reprocessing"
                  indeterminate
                  size="12"
                  width="2"
                  color="white"
                  class="me-1"
                />
                {{ t('labResults.extraction.reprocess') }}
              </button>
            </div>

            <template v-else>
              <div v-if="data" class="xdlg__banner xdlg__banner--amber">
                <span class="xdlg__banner-icon">
                  <ShieldCheck class="w-4! h-4! fill-current" />
                </span>
                <p>{{ t('labResults.extraction.aiNotice') }}</p>
              </div>

              <div v-if="isProcessing" class="xdlg__banner xdlg__banner--accent">
                <v-progress-circular indeterminate size="14" width="2" color="#5f8fea" />
                <p>{{ t('labResults.extraction.processingHint') }}</p>
              </div>

              <div
                v-if="status === 'failed'"
                class="xdlg__banner xdlg__banner--rose"
              >
                <span class="xdlg__banner-icon">
                  <CloseCircle class="w-4! h-4! fill-current" />
                </span>
                <p>{{ extraction.error || t('labResults.extraction.status.failed') }}</p>
              </div>

              <template v-if="data">
                <!-- Summary -->
                <div class="xdlg__stats">
                  <div class="xdlg__stat">
                    <span class="xdlg__stat-label">{{ t('labResults.extraction.documentType') }}</span>
                    <span class="xdlg__stat-value">{{ docTypeLabel(docType) }}</span>
                  </div>
                  <div class="xdlg__stat">
                    <span class="xdlg__stat-label">{{ t('labResults.extraction.confidence') }}</span>
                    <span class="xdlg__stat-value xdlg__conf">
                      <span :class="`xdlg__conf-text--${confidenceTone(confidenceValue)}`">
                        {{ confidencePercent(confidenceValue) }}
                      </span>
                      <span class="xdlg__conf-track" aria-hidden="true">
                        <span
                          class="xdlg__conf-fill"
                          :class="`xdlg__conf-fill--${confidenceTone(confidenceValue)}`"
                          :style="{ width: confidenceWidth(confidenceValue) }"
                        />
                      </span>
                    </span>
                  </div>
                  <div class="xdlg__stat">
                    <span class="xdlg__stat-label">{{ t('labResults.extraction.language') }}</span>
                    <span class="xdlg__stat-value">{{ data.language || '—' }}</span>
                  </div>
                  <div class="xdlg__stat">
                    <span class="xdlg__stat-label">{{ t('labResults.extraction.processedAt') }}</span>
                    <span class="xdlg__stat-value">{{ formatDateTime(extraction.processedAt) }}</span>
                  </div>
                </div>

                <!-- Provider & extracted patient -->
                <div class="xdlg__cols">
                  <section v-if="data.provider" class="xdlg__card">
                    <p class="xdlg__eyebrow">
                      {{ t('labResults.extraction.providerInfo') }}
                    </p>
                    <dl class="xdlg__dl">
                      <div>
                        <dt>{{ t('labResults.extraction.labName') }}</dt>
                        <dd>{{ data.provider.labName || '—' }}</dd>
                      </div>
                      <div>
                        <dt>{{ t('labResults.extraction.doctor') }}</dt>
                        <dd>{{ data.provider.doctorName || '—' }}</dd>
                      </div>
                      <div>
                        <dt>{{ t('labResults.extraction.reportDate') }}</dt>
                        <dd>{{ formatDate(data.provider.reportDate) }}</dd>
                      </div>
                    </dl>
                  </section>

                  <section v-if="data.patient" class="xdlg__card">
                    <p class="xdlg__eyebrow">
                      {{ t('labResults.extraction.patientInfo') }}
                    </p>
                    <dl class="xdlg__dl">
                      <div>
                        <dt>{{ t('labResults.extraction.fullName') }}</dt>
                        <dd>{{ data.patient.fullName || '—' }}</dd>
                      </div>
                      <div>
                        <dt>{{ t('labResults.extraction.nationalId') }}</dt>
                        <dd>{{ data.patient.nationalId || '—' }}</dd>
                      </div>
                      <div>
                        <dt>{{ t('labResults.extraction.birthDate') }}</dt>
                        <dd>{{ formatDate(data.patient.birthDate) }}</dd>
                      </div>
                      <div>
                        <dt>{{ t('labResults.extraction.phone') }}</dt>
                        <dd>{{ data.patient.phone || '—' }}</dd>
                      </div>
                    </dl>
                  </section>
                </div>

                <!-- Warnings -->
                <section v-if="data.warnings?.length" class="xdlg__section">
                  <div class="xdlg__section-head">
                    <p class="xdlg__eyebrow">
                      {{ t('labResults.extraction.warnings') }}
                      <span class="xdlg__count">{{ data.warnings.length }}</span>
                    </p>
                  </div>
                  <ul class="xdlg__warnings">
                    <li v-for="(warning, index) in data.warnings" :key="index">
                      {{ warning }}
                    </li>
                  </ul>
                </section>

                <!-- Tests -->
                <section class="xdlg__section">
                  <div class="xdlg__section-head">
                    <p class="xdlg__eyebrow">
                      {{ t('labResults.extraction.tests') }}
                      <span class="xdlg__count">{{ tests.length }}</span>
                    </p>
                    <button
                      v-if="canEdit"
                      type="button"
                      class="asa-btn asa-btn--ghost asa-btn--sm"
                      @click="addTest"
                    >
                      <Plus class="w-3.5! h-3.5! fill-current" />
                      {{ t('labResults.extraction.addTest') }}
                    </button>
                  </div>

                  <div v-if="!tests.length" class="xdlg__muted-box">
                    {{ t('labResults.extraction.noTests') }}
                  </div>

                  <div v-else class="xdlg__table-wrap">
                    <table class="xdlg__table">
                      <caption class="sr-only">
                        {{ t('labResults.extraction.tests') }}
                      </caption>
                      <thead>
                        <tr>
                          <th class="xdlg__th-index">
                            #
                          </th>
                          <th>{{ t('labResults.extraction.name') }}</th>
                          <th>{{ t('labResults.extraction.category') }}</th>
                          <th>{{ t('labResults.extraction.value') }}</th>
                          <th>{{ t('labResults.extraction.unit') }}</th>
                          <th>{{ t('labResults.extraction.referenceRange') }}</th>
                          <th class="xdlg__th-center">
                            {{ t('labResults.extraction.abnormal') }}
                          </th>
                          <th class="xdlg__th-actions"/>
                        </tr>
                      </thead>
                      <tbody>
                        <template v-for="(test, index) in tests" :key="index">
                          <tr :class="{ 'xdlg__row--abnormal': test.abnormalFlag }">
                            <td class="xdlg__td-index">
                              {{ index + 1 }}
                            </td>
                            <td class="xdlg__td-name">
                              <span
                                v-if="test.confidence !== null && test.confidence !== undefined"
                                class="xdlg__dot"
                                :class="`xdlg__dot--${confidenceTone(test.confidence)}`"
                                :title="`${t('labResults.extraction.confidence')}: ${confidencePercent(test.confidence)}`"
                                aria-hidden="true"
                              />
                              <input
                                v-model="test.name"
                                :disabled="!canEdit"
                                class="xdlg__cell xdlg__cell--strong"
                                :aria-label="t('labResults.extraction.name')"
                              >
                            </td>
                            <td>
                              <select
                                v-model="test.category"
                                :disabled="!canEdit"
                                class="xdlg__cell xdlg__cell--select"
                                :aria-label="t('labResults.extraction.category')"
                              >
                                <option
                                  v-for="category in CATEGORY_OPTIONS"
                                  :key="category"
                                  :value="category"
                                >
                                  {{ categoryLabel(category) }}
                                </option>
                              </select>
                            </td>
                            <td>
                              <input
                                v-model="test.value"
                                :disabled="!canEdit"
                                class="xdlg__cell xdlg__cell--mono"
                                :aria-label="t('labResults.extraction.value')"
                              >
                            </td>
                            <td>
                              <input
                                v-model="test.unit"
                                :disabled="!canEdit"
                                class="xdlg__cell xdlg__cell--mono"
                                :aria-label="t('labResults.extraction.unit')"
                              >
                            </td>
                            <td>
                              <div class="xdlg__range">
                                <input
                                  v-model="test.referenceLow"
                                  :disabled="!canEdit"
                                  class="xdlg__cell xdlg__cell--mono"
                                  :aria-label="t('labResults.extraction.referenceLow')"
                                >
                                <span class="xdlg__range-sep" aria-hidden="true">–</span>
                                <input
                                  v-model="test.referenceHigh"
                                  :disabled="!canEdit"
                                  class="xdlg__cell xdlg__cell--mono"
                                  :aria-label="t('labResults.extraction.referenceHigh')"
                                >
                              </div>
                            </td>
                            <td class="xdlg__td-center">
                              <input
                                v-model="test.abnormalFlag"
                                type="checkbox"
                                :disabled="!canEdit"
                                class="xdlg__check"
                                :aria-label="t('labResults.extraction.abnormal')"
                              >
                            </td>
                            <td class="xdlg__td-actions">
                              <button
                                type="button"
                                class="xdlg__icon-btn"
                                :aria-expanded="isRowOpen(index)"
                                :aria-label="isRowOpen(index)
                                  ? t('labResults.extraction.collapseRow')
                                  : t('labResults.extraction.expandRow')"
                                :title="isRowOpen(index)
                                  ? t('labResults.extraction.collapseRow')
                                  : t('labResults.extraction.expandRow')"
                                @click="toggleRow(index)"
                              >
                                <v-icon size="16">
                                  {{ isRowOpen(index) ? 'mdi-chevron-up' : 'mdi-chevron-down' }}
                                </v-icon>
                              </button>
                              <button
                                v-if="canEdit"
                                type="button"
                                class="xdlg__icon-btn xdlg__icon-btn--danger"
                                :aria-label="t('labResults.extraction.removeTest')"
                                :title="t('labResults.extraction.removeTest')"
                                @click="removeTest(index)"
                              >
                                <Trash2 class="w-3.5! h-3.5! fill-current" />
                              </button>
                            </td>
                          </tr>

                          <tr v-if="isRowOpen(index)" class="xdlg__row-details">
                            <td colspan="8">
                              <div class="xdlg__details-grid">
                                <label class="xdlg__field">
                                  <span>{{ t('labResults.extraction.nameEn') }}</span>
                                  <input
                                    v-model="test.nameEn"
                                    :disabled="!canEdit"
                                    class="xdlg__cell"
                                  >
                                </label>
                                <label class="xdlg__field">
                                  <span>{{ t('labResults.extraction.pageNumber') }}</span>
                                  <input
                                    v-model.number="test.page"
                                    type="number"
                                    min="1"
                                    inputmode="numeric"
                                    :disabled="!canEdit"
                                    class="xdlg__cell xdlg__cell--mono"
                                  >
                                </label>
                                <label class="xdlg__field">
                                  <span>{{ t('labResults.extraction.confidence') }}</span>
                                  <span
                                    class="xdlg__cell xdlg__cell--static"
                                    :class="`xdlg__conf-text--${confidenceTone(test.confidence)}`"
                                  >
                                    {{ confidencePercent(test.confidence) }}
                                  </span>
                                </label>
                                <label class="xdlg__field xdlg__field--wide">
                                  <span>{{ t('labResults.extraction.notes') }}</span>
                                  <textarea
                                    v-model="test.notes"
                                    :disabled="!canEdit"
                                    rows="2"
                                    class="xdlg__cell xdlg__textarea"
                                  />
                                </label>
                              </div>
                            </td>
                          </tr>
                        </template>
                      </tbody>
                    </table>
                  </div>
                </section>

                <!-- Medications & diagnoses -->
                <div class="xdlg__cols">
                  <section class="xdlg__card">
                    <p class="xdlg__eyebrow">
                      {{ t('labResults.extraction.medications') }}
                      <span class="xdlg__count">{{ medications.length }}</span>
                    </p>
                    <ul v-if="medications.length" class="xdlg__list">
                      <li v-for="(medication, index) in medications" :key="index">
                        <p class="xdlg__list-title">
                          {{ medication.name }}
                        </p>
                        <p
                          v-if="medication.dosage || medication.frequency"
                          class="xdlg__list-meta"
                        >
                          <span v-if="medication.dosage">
                            {{ t('labResults.extraction.dosage') }}: {{ medication.dosage }}
                          </span>
                          <span v-if="medication.frequency">
                            {{ t('labResults.extraction.frequency') }}: {{ medication.frequency }}
                          </span>
                        </p>
                        <p v-if="medication.notes" class="xdlg__list-notes">
                          {{ medication.notes }}
                        </p>
                      </li>
                    </ul>
                    <p v-else class="xdlg__muted-text">
                      {{ t('labResults.extraction.noMedications') }}
                    </p>
                  </section>

                  <section class="xdlg__card">
                    <p class="xdlg__eyebrow">
                      {{ t('labResults.extraction.diagnoses') }}
                      <span class="xdlg__count">{{ diagnoses.length }}</span>
                    </p>
                    <ul v-if="diagnoses.length" class="xdlg__list">
                      <li v-for="(diagnosis, index) in diagnoses" :key="index">
                        <p class="xdlg__list-title">
                          {{ diagnosis.name }}
                        </p>
                        <p v-if="diagnosis.notes" class="xdlg__list-notes">
                          {{ diagnosis.notes }}
                        </p>
                      </li>
                    </ul>
                    <p v-else class="xdlg__muted-text">
                      {{ t('labResults.extraction.noDiagnoses') }}
                    </p>
                  </section>
                </div>

                <!-- Notes -->
                <section v-if="canEdit || data.notes" class="xdlg__section">
                  <p class="xdlg__eyebrow">
                    {{ t('labResults.extraction.notes') }}
                  </p>
                  <textarea
                    v-if="canEdit"
                    v-model="data.notes"
                    rows="3"
                    dir="auto"
                    class="xdlg__cell xdlg__textarea xdlg__textarea--block"
                  />
                  <p v-else class="xdlg__notes" dir="auto">
                    {{ data.notes }}
                  </p>
                </section>

                <!-- Raw OCR text -->
                <section v-if="rawText" class="xdlg__section">
                  <div class="xdlg__section-head">
                    <p class="xdlg__eyebrow">
                      {{ t('labResults.extraction.rawText') }}
                    </p>
                    <div class="xdlg__pane-actions">
                      <button
                        type="button"
                        class="asa-btn asa-btn--ghost asa-btn--sm"
                        @click="copyRawText"
                      >
                        {{ copied
                          ? t('labResults.extraction.copied')
                          : t('labResults.extraction.copy') }}
                      </button>
                      <button
                        type="button"
                        class="asa-btn asa-btn--ghost asa-btn--sm"
                        :aria-expanded="rawOpen"
                        @click="rawOpen = !rawOpen"
                      >
                        {{ rawOpen
                          ? t('labResults.extraction.hideRawText')
                          : t('labResults.extraction.showRawText') }}
                      </button>
                    </div>
                  </div>
                  <pre v-if="rawOpen" class="xdlg__raw" dir="auto">{{ rawText }}</pre>
                </section>
              </template>

              <div v-else-if="!isProcessing && status !== 'failed'" class="xdlg__muted-box">
                {{ t('labResults.extraction.noData') }}
              </div>
            </template>
          </section>
        </div>
      </v-card-text>

      <!-- ─── Footer ─── -->
      <footer class="xdlg__foot">
        <div class="xdlg__foot-side">
          <button
            v-if="canReprocess"
            type="button"
            class="asa-btn asa-btn--ghost asa-btn--sm"
            :disabled="busy"
            @click="reprocess"
          >
            <v-progress-circular
              v-if="reprocessing"
              indeterminate
              size="12"
              width="2"
              class="me-1"
            />
            <Repeat v-else class="w-3.5! h-3.5! fill-current" />
            {{ t('labResults.extraction.reprocess') }}
          </button>
          <span v-if="isDirty" class="xdlg__dirty">
            <span class="xdlg__dirty-dot" aria-hidden="true" />
            {{ t('labResults.extraction.unsaved') }}
          </span>
        </div>

        <div class="xdlg__foot-side xdlg__foot-side--end">
          <button
            type="button"
            class="asa-btn asa-btn--ghost"
            :disabled="busy"
            @click="close"
          >
            {{ t('common.close') }}
          </button>
          <button
            v-if="canEdit"
            type="button"
            class="asa-btn asa-btn--ghost"
            :disabled="saving || confirming || !isDirty"
            @click="save"
          >
            <v-progress-circular
              v-if="saving"
              indeterminate
              size="12"
              width="2"
              class="me-1"
            />
            {{ t('labResults.extraction.save') }}
          </button>
          <button
            v-if="canConfirm"
            type="button"
            class="asa-btn asa-btn--primary"
            :disabled="confirming || saving"
            @click="confirm"
          >
            <v-progress-circular
              v-if="confirming"
              indeterminate
              size="12"
              width="2"
              color="white"
              class="me-1"
            />
            <CheckCircle v-else class="w-4! h-4! fill-current" />
            {{ t('labResults.extraction.confirm') }}
          </button>
        </div>
      </footer>
    </v-card>
  </v-dialog>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import Microscope from '~/components/icons/Microscope.vue'
import X from '~/components/icons/X.vue'
import Eye from '~/components/icons/Eye.vue'
import Plus from '~/components/icons/Plus.vue'
import Trash2 from '~/components/icons/Trash2.vue'
import Download from '~/components/icons/Download.vue'
import FileText from '~/components/icons/FileText.vue'
import Repeat from '~/components/icons/Repeat.vue'
import ShieldCheck from '~/components/icons/ShieldCheck.vue'
import CloseCircle from '~/components/icons/CloseCircle.vue'
import CheckCircle from '~/components/icons/CheckCircle.vue'

interface ExtractedTest {
  name: string
  nameEn?: string | null
  category?: string | null
  value?: string | null
  unit?: string | null
  referenceLow?: string | null
  referenceHigh?: string | null
  abnormalFlag?: boolean | null
  confidence?: number | string | null
  page?: number | string | null
  notes?: string | null
}

interface ExtractedPatient {
  fullName?: string | null
  nationalId?: string | null
  birthDate?: string | null
  phone?: string | null
}

interface ExtractedProvider {
  labName?: string | null
  doctorName?: string | null
  reportDate?: string | null
}

interface ExtractedMedication {
  name: string
  dosage?: string | null
  frequency?: string | null
  notes?: string | null
}

interface ExtractedDiagnosis {
  name: string
  notes?: string | null
}

interface ExtractedDocument {
  documentType?: string | null
  language?: string | null
  rawText?: string | null
  patient?: ExtractedPatient | null
  provider?: ExtractedProvider | null
  tests: ExtractedTest[]
  medications?: ExtractedMedication[]
  diagnoses?: ExtractedDiagnosis[]
  notes?: string | null
  warnings?: string[]
  confidence?: number | string | null
}

interface ExtractionRecord {
  id: string
  status: string
  documentType?: string | null
  rawText?: string | null
  structuredData?: ExtractedDocument | null
  confidence?: string | number | null
  error?: string | null
  processedAt?: string | null
}

interface AttachmentMeta {
  id: string
  fileName: string
  fileType?: string | null
  mimeType: string
  fileSize?: number | null
  createdAt?: string | null
}

interface ExtractionResponse {
  attachment: AttachmentMeta
  extraction: ExtractionRecord | null
}

type ConfidenceTone = 'high' | 'mid' | 'low' | 'muted'

const props = defineProps<{
  modelValue: boolean
  patientId: string
  attachmentId: string | null
  fileName?: string
}>()

const emit = defineEmits<{
  'update:modelValue': [value: boolean]
  confirmed: []
  updated: []
}>()

const { t, te, locale } = useI18n()
const { isRtl } = useLang()
const { apiFetch } = useApi()
const { token } = useAuth()
const { $toast } = useNuxtApp()
const apiBase = useRuntimeConfig().public.apiBase

const CATEGORY_OPTIONS = [
  'hormone',
  'hematology',
  'biochemistry',
  'tumor_marker',
  'microbiology',
  'urinalysis',
  'genetics',
  'cytology',
  'pathology',
  'molecular',
  'other',
] as const

const loading = ref(false)
const saving = ref(false)
const confirming = ref(false)
const reprocessing = ref(false)
const loadError = ref('')
const extraction = ref<ExtractionRecord | null>(null)
const data = ref<ExtractedDocument | null>(null)
const attachment = ref<AttachmentMeta | null>(null)
const previewUrl = ref<string | null>(null)
const previewLoading = ref(false)
const previewError = ref(false)
const expandedRows = ref<number[]>([])
const rawOpen = ref(false)
const copied = ref(false)
const baseline = ref('')

let previewObjectUrl: string | null = null
let pollTimer: ReturnType<typeof setTimeout> | null = null
let copyTimer: ReturnType<typeof setTimeout> | null = null
let loadSeq = 0
let previewSeq = 0

const status = computed(() => extraction.value?.status ?? '')
const isProcessing = computed(() => status.value === 'pending' || status.value === 'processing')
const canEdit = computed(() => status.value === 'completed')
const canReprocess = computed(() => status.value === 'completed' || status.value === 'failed')

const tests = computed(() => data.value?.tests ?? [])
const medications = computed(() => data.value?.medications ?? [])
const diagnoses = computed(() => data.value?.diagnoses ?? [])
const validTests = computed(() => tests.value.filter((test) => test.name?.trim()))
const canConfirm = computed(() => canEdit.value && validTests.value.length > 0)

const busy = computed(() => saving.value || confirming.value || reprocessing.value)
const fileName = computed(() => props.fileName || attachment.value?.fileName || '')
const isImage = computed(() => {
  const mime = attachment.value?.mimeType
  if (mime) return mime.startsWith('image/')
  return /\.(png|jpe?g|webp|gif|bmp)$/i.test(fileName.value)
})
const isPdf = computed(() => {
  const mime = attachment.value?.mimeType
  if (mime) return mime === 'application/pdf'
  return /\.pdf$/i.test(fileName.value)
})
const rawText = computed(() => data.value?.rawText || extraction.value?.rawText || '')
const docType = computed(() => data.value?.documentType || extraction.value?.documentType || null)
const confidenceValue = computed(() => data.value?.confidence ?? extraction.value?.confidence ?? null)

const isDirty = computed(
  () => canEdit.value && !!data.value && JSON.stringify(data.value) !== baseline.value,
)

const statusText = computed(() =>
  status.value ? statusLabel(status.value) : t('labResults.extraction.notAnalyzed'),
)

const statusPill = computed(() => statusPillClass(status.value))

const fileMeta = computed(() => {
  if (!attachment.value) return ''
  const type = docTypeLabel(attachment.value.fileType)
  const size = formatSize(attachment.value.fileSize)
  return [type !== '—' ? type : '', size !== '—' ? size : ''].filter(Boolean).join(' · ')
})

function statusLabel(value: string): string {
  const key = `labResults.extraction.status.${value}`
  return te(key) ? t(key) : value
}

function statusPillClass(value: string): string {
  switch (value) {
    case 'completed':
      return 'asa-pill--teal'
    case 'confirmed':
      return 'asa-pill--green'
    case 'failed':
      return 'asa-pill--rose'
    case 'pending':
    case 'processing':
      return 'asa-pill--amber'
    default:
      return 'xdlg__pill--muted'
  }
}

function docTypeLabel(value: string | null | undefined): string {
  if (!value) return '—'
  const namespaces = [
    'labResults.docTypes',
    'documentIntelligence.types',
    'labResults.categories',
  ]
  for (const namespace of namespaces) {
    const key = `${namespace}.${value}`
    if (te(key)) return t(key)
  }
  return value
}

function categoryLabel(value: string | null | undefined): string {
  if (!value) return '—'
  const key = `labResults.categories.${value}`
  return te(key) ? t(key) : value
}

function confidenceScore(value: string | number | null | undefined): number | null {
  if (value === null || value === undefined || value === '') return null
  const numeric = Number(value)
  if (!Number.isFinite(numeric)) return null
  const percent = numeric > 1 ? numeric : numeric * 100
  return Math.max(0, Math.min(100, Math.round(percent)))
}

function confidencePercent(value: string | number | null | undefined): string {
  const score = confidenceScore(value)
  return score === null ? '—' : `${score}%`
}

function confidenceWidth(value: string | number | null | undefined): string {
  return `${confidenceScore(value) ?? 0}%`
}

function confidenceTone(value: string | number | null | undefined): ConfidenceTone {
  const score = confidenceScore(value)
  if (score === null) return 'muted'
  if (score >= 80) return 'high'
  if (score >= 50) return 'mid'
  return 'low'
}

function toDate(value: string | null | undefined): Date | null {
  if (!value) return null
  const dateOnly = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value)
  if (dateOnly) {
    return new Date(Number(dateOnly[1]), Number(dateOnly[2]) - 1, Number(dateOnly[3]))
  }
  const parsed = new Date(value)
  return Number.isNaN(parsed.getTime()) ? null : parsed
}

function formatDate(value: string | null | undefined): string {
  const date = toDate(value)
  if (!date) return '—'
  return new Intl.DateTimeFormat(locale.value === 'fa' ? 'fa-IR' : 'en-US', {
    dateStyle: 'medium',
  }).format(date)
}

function formatDateTime(value: string | null | undefined): string {
  const date = toDate(value)
  if (!date) return '—'
  return new Intl.DateTimeFormat(locale.value === 'fa' ? 'fa-IR' : 'en-US', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date)
}

function formatSize(bytes: number | null | undefined): string {
  if (!bytes || bytes <= 0) return '—'
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

function readError(err: unknown): string {
  if (!err || typeof err !== 'object') return ''
  const payload = err as { data?: { error?: string } }
  return payload.data?.error || ''
}

function normalizeDocument(document: ExtractedDocument): ExtractedDocument {
  const normalizedTests = Array.isArray(document.tests) ? document.tests : []
  return {
    ...document,
    tests: normalizedTests.map((test) => ({
      ...test,
      category: test.category ?? 'other',
    })),
    medications: Array.isArray(document.medications) ? document.medications : [],
    diagnoses: Array.isArray(document.diagnoses) ? document.diagnoses : [],
    warnings: Array.isArray(document.warnings) ? document.warnings : [],
  }
}

function isRowOpen(index: number): boolean {
  return expandedRows.value.includes(index)
}

function toggleRow(index: number): void {
  expandedRows.value = isRowOpen(index)
    ? expandedRows.value.filter((value) => value !== index)
    : [...expandedRows.value, index]
}

function addTest(): void {
  if (!data.value) return
  data.value.tests.push({
    name: '',
    nameEn: '',
    category: 'other',
    value: '',
    unit: '',
    referenceLow: '',
    referenceHigh: '',
    abnormalFlag: false,
    confidence: null,
    page: null,
    notes: '',
  })
}

function removeTest(index: number): void {
  data.value?.tests.splice(index, 1)
  expandedRows.value = []
}

function buildPayload(): ExtractedDocument | null {
  if (!data.value) return null
  return {
    ...data.value,
    tests: data.value.tests.filter((test) => test.name?.trim()),
  }
}

function clearPoll(): void {
  if (pollTimer) {
    clearTimeout(pollTimer)
    pollTimer = null
  }
}

function schedulePoll(): void {
  clearPoll()
  if (!props.modelValue) return
  if (isProcessing.value) {
    pollTimer = setTimeout(() => {
      void load({ silent: true })
    }, 3000)
  }
}

function clearPreview(): void {
  if (previewObjectUrl) {
    URL.revokeObjectURL(previewObjectUrl)
    previewObjectUrl = null
  }
  previewUrl.value = null
  previewError.value = false
}

async function loadPreview(): Promise<void> {
  const attachmentId = props.attachmentId
  if (!attachmentId) return

  const seq = ++previewSeq
  clearPreview()
  previewLoading.value = true

  try {
    let url: string | null = null

    try {
      const res = await apiFetch<{ success?: boolean; data?: { downloadUrl?: string } }>(
        `/api/patients/${props.patientId}/attachments/${attachmentId}/download`,
      )
      url = res?.data?.downloadUrl ?? null
    } catch {
      // Local storage has no presigned URL; fall back to authenticated streaming.
    }

    if (!url) {
      const response = await fetch(`${apiBase}/api/patients/files/${attachmentId}`, {
        headers: token.value ? { Authorization: `Bearer ${token.value}` } : {},
      })
      if (!response.ok) throw new Error(`Preview request failed (${response.status})`)
      const blob = await response.blob()
      url = URL.createObjectURL(blob)
      previewObjectUrl = url
    }

    if (seq !== previewSeq) {
      if (url.startsWith('blob:')) URL.revokeObjectURL(url)
      return
    }

    previewUrl.value = url
  } catch {
    if (seq === previewSeq) previewError.value = true
  } finally {
    if (seq === previewSeq) previewLoading.value = false
  }
}

function openOriginal(): void {
  if (!previewUrl.value) return
  window.open(previewUrl.value, '_blank', 'noopener,noreferrer')
}

async function downloadOriginal(): Promise<void> {
  const attachmentId = props.attachmentId
  if (!attachmentId) return

  try {
    let href = previewUrl.value
    let shouldRevoke = false

    if (!href) {
      const response = await fetch(`${apiBase}/api/patients/files/${attachmentId}`, {
        headers: token.value ? { Authorization: `Bearer ${token.value}` } : {},
      })
      if (!response.ok) throw new Error(`Download failed (${response.status})`)
      href = URL.createObjectURL(await response.blob())
      shouldRevoke = true
    }

    const link = document.createElement('a')
    link.href = href
    link.download = fileName.value || 'document'
    link.rel = 'noopener'
    document.body.appendChild(link)
    link.click()
    link.remove()

    if (shouldRevoke) {
      setTimeout(() => URL.revokeObjectURL(href as string), 1000)
    }
  } catch {
    $toast.error(t('labResults.extraction.previewError'))
  }
}

async function copyRawText(): Promise<void> {
  const text = rawText.value
  if (!text) return

  try {
    if (!navigator.clipboard?.writeText) throw new Error('Clipboard unavailable')
    await navigator.clipboard.writeText(text)
    copied.value = true
    if (copyTimer) clearTimeout(copyTimer)
    copyTimer = setTimeout(() => {
      copied.value = false
    }, 1600)
  } catch {
    $toast.error(t('labResults.extraction.copyError'))
  }
}

async function load(options: { silent?: boolean } = {}): Promise<void> {
  if (!props.attachmentId || !props.patientId) return

  const seq = ++loadSeq
  if (!options.silent && !extraction.value) loading.value = true
  if (!options.silent) loadError.value = ''

  try {
    const res = await apiFetch<{ success?: boolean; data?: ExtractionResponse }>(
      `/api/patients/${props.patientId}/attachments/${props.attachmentId}/extraction`,
    )
    if (seq !== loadSeq) return

    const payload = res?.data
    if (!payload) throw new Error('Missing extraction payload')

    attachment.value = payload.attachment
    extraction.value = payload.extraction
    data.value = payload.extraction?.structuredData
      ? normalizeDocument(payload.extraction.structuredData)
      : null
    baseline.value = data.value ? JSON.stringify(data.value) : ''
    schedulePoll()
  } catch {
    if (seq === loadSeq) {
      if (options.silent) {
        schedulePoll()
      } else {
        loadError.value = t('labResults.extraction.loadError')
      }
    }
  } finally {
    if (seq === loadSeq) loading.value = false
  }
}

async function save(): Promise<boolean> {
  const payload = buildPayload()
  if (!payload || !props.attachmentId) return false

  saving.value = true
  try {
    const res = await apiFetch<{ success?: boolean }>(
      `/api/patients/${props.patientId}/attachments/${props.attachmentId}/extraction`,
      { method: 'PATCH', body: { structuredData: payload } },
    )
    if (res?.success) {
      data.value = payload
      baseline.value = JSON.stringify(payload)
      expandedRows.value = []
      $toast.success(t('labResults.extraction.saved'))
      emit('updated')
      return true
    }
    $toast.error(t('labResults.extraction.saveError'))
    return false
  } catch (err) {
    $toast.error(readError(err) || t('labResults.extraction.saveError'))
    return false
  } finally {
    saving.value = false
  }
}

async function confirm(): Promise<void> {
  if (!props.attachmentId) return

  // Persist any edits first. The confirm call itself intentionally sends no
  // test payload so rows the clinician deleted from the patient record are
  // not recreated from a stale dialog snapshot.
  if (isDirty.value) {
    const saved = await save()
    if (!saved) return
  }

  confirming.value = true
  try {
    const res = await apiFetch<{ success?: boolean; error?: string }>(
      `/api/patients/${props.patientId}/attachments/${props.attachmentId}/extraction/confirm`,
      { method: 'POST', body: {} },
    )
    if (res?.success) {
      $toast.success(t('labResults.extraction.confirmed'))
      emit('confirmed')
      close()
    } else {
      $toast.error(res?.error || t('labResults.extraction.confirmError'))
    }
  } catch (err) {
    $toast.error(readError(err) || t('labResults.extraction.confirmError'))
  } finally {
    confirming.value = false
  }
}

async function reprocess(): Promise<void> {
  if (!props.attachmentId) return
  if (
    status.value === 'completed'
    && !window.confirm(t('labResults.extraction.reprocessConfirm'))
  ) {
    return
  }

  reprocessing.value = true
  try {
    const res = await apiFetch<{ success?: boolean }>(
      `/api/patients/${props.patientId}/attachments/${props.attachmentId}/extraction/reprocess`,
      { method: 'POST' },
    )
    if (res?.success) {
      $toast.success(t('labResults.extraction.reprocessQueued'))
      expandedRows.value = []
      await load()
    } else {
      $toast.error(t('labResults.extraction.reprocessError'))
    }
  } catch (err) {
    $toast.error(readError(err) || t('labResults.extraction.reprocessError'))
  } finally {
    reprocessing.value = false
  }
}

function close(): void {
  emit('update:modelValue', false)
}

function reset(): void {
  clearPoll()
  if (copyTimer) {
    clearTimeout(copyTimer)
    copyTimer = null
  }
  loadSeq++
  previewSeq++
  clearPreview()
  extraction.value = null
  data.value = null
  attachment.value = null
  loadError.value = ''
  loading.value = false
  saving.value = false
  confirming.value = false
  reprocessing.value = false
  expandedRows.value = []
  rawOpen.value = false
  copied.value = false
  baseline.value = ''
}

watch(
  () => [props.modelValue, props.attachmentId, props.patientId] as const,
  async ([open, attachmentId], previous) => {
    const [wasOpen, previousAttachmentId, previousPatientId] = previous ?? [false, null, '']
    if (!open || !attachmentId) {
      reset()
      return
    }
    if (
      !wasOpen
      || attachmentId !== previousAttachmentId
      || props.patientId !== previousPatientId
    ) {
      reset()
      await Promise.all([load(), loadPreview()])
    }
  },
  { immediate: true },
)

onBeforeUnmount(reset)
</script>

<style scoped>
.xdlg {
  display: flex;
  flex-direction: column;
  overflow: hidden !important;
  border: 1px solid var(--asa-card-ring);
  border-radius: 1.25rem !important;
  background: var(--asa-bg-card);
  box-shadow: 0 24px 64px -24px rgba(15, 23, 42, 0.45);
}

/* Header */
.xdlg__head {
  display: flex;
  flex: 0 0 auto;
  align-items: flex-start;
  justify-content: space-between;
  gap: 1rem;
  padding: 1.125rem 1.5rem;
  border-bottom: 1px solid var(--asa-sep);
}

.xdlg__head-main {
  display: flex;
  gap: 0.75rem;
  min-width: 0;
}

.xdlg__head-icon {
  display: inline-flex;
  flex: 0 0 auto;
  align-items: center;
  justify-content: center;
  width: 2.25rem;
  height: 2.25rem;
  border-radius: 0.75rem;
  background: var(--asa-accent-soft);
  color: var(--asa-accent-deep);
}

.xdlg__head-text {
  min-width: 0;
}

.xdlg__title {
  font-size: 1rem;
  font-weight: 700;
  letter-spacing: -0.01em;
  color: var(--asa-label);
}

.xdlg__file {
  margin-top: 0.125rem;
  overflow: hidden;
  font-size: 0.8125rem;
  color: var(--asa-label-2);
  text-overflow: ellipsis;
  white-space: nowrap;
}

.xdlg__meta {
  margin-top: 0.125rem;
  font-size: 0.6875rem;
  color: var(--asa-label-3);
}

.xdlg__head-side {
  display: flex;
  flex: 0 0 auto;
  align-items: center;
  gap: 0.5rem;
}

.xdlg__pill--muted {
  background: color-mix(in srgb, var(--asa-label) 8%, transparent);
  color: var(--asa-label-3);
}

.xdlg__close {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 2rem;
  height: 2rem;
  border-radius: 0.625rem;
  color: var(--asa-label-2);
  transition: background 160ms var(--ease-premium), color 160ms var(--ease-premium);
}

.xdlg__close:hover:not(:disabled) {
  background: color-mix(in srgb, var(--asa-label) 8%, transparent);
  color: var(--asa-label);
}

.xdlg__close:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}

/* Body */
.xdlg__body {
  min-height: 0;
  padding: 0 !important;
}

.xdlg__grid {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
}

.xdlg__preview {
  min-width: 0;
  padding: 1.125rem 1.25rem 1.375rem;
  border-bottom: 1px solid var(--asa-sep);
  background: color-mix(in srgb, var(--asa-label) 2.5%, transparent);
}

.xdlg__pane-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem;
  margin-bottom: 0.625rem;
}

.xdlg__pane-actions {
  display: flex;
  align-items: center;
  gap: 0.25rem;
}

.xdlg__eyebrow {
  display: flex;
  align-items: center;
  font-size: 0.625rem;
  font-weight: 700;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: var(--asa-label-3);
}

.xdlg__count {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 1.25rem;
  height: 1.25rem;
  margin-inline-start: 0.375rem;
  padding-inline: 0.375rem;
  border-radius: 9999px;
  background: color-mix(in srgb, var(--asa-label) 8%, transparent);
  color: var(--asa-label-2);
  font-size: 0.625rem;
  letter-spacing: 0;
}

.xdlg__icon-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 1.875rem;
  height: 1.875rem;
  border-radius: 0.5rem;
  color: var(--asa-label-2);
  transition: background 160ms var(--ease-premium), color 160ms var(--ease-premium);
}

.xdlg__icon-btn:hover:not(:disabled) {
  background: color-mix(in srgb, var(--asa-label) 8%, transparent);
  color: var(--asa-label);
}

.xdlg__icon-btn:disabled {
  opacity: 0.35;
  cursor: not-allowed;
}

.xdlg__icon-btn--danger:hover:not(:disabled) {
  background: var(--asa-rose-soft);
  color: var(--asa-rose);
}

.xdlg__frame {
  display: flex;
  align-items: center;
  justify-content: center;
  height: clamp(220px, 40vh, 380px);
  overflow: hidden;
  border: 1px solid var(--asa-card-ring);
  border-radius: 0.875rem;
  background: #fff;
}

.xdlg__image {
  width: auto;
  max-width: 100%;
  height: auto;
  max-height: 100%;
  object-fit: contain;
}

.xdlg__pdf {
  width: 100%;
  height: 100%;
  border: 0;
}

.xdlg__preview-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 0.625rem;
  padding: 1.5rem;
  color: var(--asa-accent-deep);
  text-align: center;
}

.xdlg__preview-state--muted {
  color: var(--asa-label-3);
}

.xdlg__preview-text {
  font-size: 0.75rem;
  line-height: 1.5;
}

.xdlg__link {
  display: inline-flex;
  align-items: center;
  gap: 0.375rem;
  font-size: 0.75rem;
  font-weight: 600;
  color: var(--asa-accent-deep);
}

.xdlg__link:hover {
  text-decoration: underline;
}

/* Details */
.xdlg__details {
  min-width: 0;
  padding: 1.25rem 1.5rem 1.75rem;
}

.xdlg__stack {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}

.xdlg__skel {
  height: 4rem;
  border-radius: 0.875rem;
}

.xdlg__banner {
  display: flex;
  align-items: flex-start;
  gap: 0.625rem;
  margin-bottom: 0.75rem;
  padding: 0.75rem 0.875rem;
  border-radius: 0.875rem;
  font-size: 0.75rem;
  line-height: 1.55;
}

.xdlg__banner-icon {
  display: inline-flex;
  flex: 0 0 auto;
  margin-top: 0.0625rem;
}

.xdlg__banner-body {
  min-width: 0;
}

.xdlg__banner-action {
  margin-top: 0.5rem;
}

.xdlg__banner--amber {
  background: var(--asa-amber-soft);
  color: var(--asa-amber);
}

.xdlg__banner--rose {
  background: var(--asa-rose-soft);
  color: var(--asa-rose);
}

.xdlg__banner--accent {
  background: var(--asa-accent-soft);
  color: var(--asa-accent-deep);
}

.xdlg__empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.5rem;
  padding: 3rem 1.5rem;
  text-align: center;
}

.xdlg__empty-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 3rem;
  height: 3rem;
  border-radius: 1rem;
  background: var(--asa-accent-soft);
  color: var(--asa-accent-deep);
}

.xdlg__empty-title {
  font-size: 0.875rem;
  font-weight: 600;
  color: var(--asa-label);
}

.xdlg__empty-desc {
  max-width: 24rem;
  font-size: 0.75rem;
  line-height: 1.6;
  color: var(--asa-label-3);
}

.xdlg__empty-action {
  margin-top: 0.5rem;
}

.xdlg__stats {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 0.625rem;
  margin-top: 1rem;
}

.xdlg__stat {
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
  min-width: 0;
  padding: 0.625rem 0.75rem;
  border: 1px solid var(--asa-card-ring);
  border-radius: 0.75rem;
  background: color-mix(in srgb, var(--asa-label) 2%, transparent);
}

.xdlg__stat-label {
  font-size: 0.625rem;
  font-weight: 700;
  letter-spacing: 0.05em;
  text-transform: uppercase;
  color: var(--asa-label-3);
}

.xdlg__stat-value {
  overflow-wrap: anywhere;
  font-size: 0.8125rem;
  font-weight: 600;
  color: var(--asa-label);
}

.xdlg__conf {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.xdlg__conf-track {
  flex: 1 1 auto;
  height: 0.3125rem;
  overflow: hidden;
  border-radius: 9999px;
  background: color-mix(in srgb, var(--asa-label) 10%, transparent);
}

.xdlg__conf-fill {
  display: block;
  height: 100%;
  border-radius: 9999px;
  transition: width 240ms var(--ease-premium);
}

.xdlg__conf-text--high {
  color: var(--asa-green);
}

.xdlg__conf-text--mid {
  color: var(--asa-amber);
}

.xdlg__conf-text--low {
  color: var(--asa-rose);
}

.xdlg__conf-text--muted {
  color: var(--asa-label-3);
}

.xdlg__conf-fill--high {
  background: var(--asa-green);
}

.xdlg__conf-fill--mid {
  background: var(--asa-amber);
}

.xdlg__conf-fill--low {
  background: var(--asa-rose);
}

.xdlg__conf-fill--muted {
  background: var(--asa-label-3);
}

.xdlg__cols {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
  gap: 0.625rem;
  margin-top: 0.75rem;
}

.xdlg__card {
  min-width: 0;
  padding: 0.75rem 0.875rem;
  border: 1px solid var(--asa-card-ring);
  border-radius: 0.875rem;
  background: color-mix(in srgb, var(--asa-label) 2%, transparent);
}

.xdlg__dl {
  display: flex;
  flex-direction: column;
  gap: 0.4375rem;
  margin: 0.5rem 0 0;
}

.xdlg__dl > div {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 0.75rem;
}

.xdlg__dl dt {
  flex: 0 0 auto;
  font-size: 0.6875rem;
  color: var(--asa-label-3);
}

.xdlg__dl dd {
  min-width: 0;
  margin: 0;
  overflow-wrap: anywhere;
  font-size: 0.75rem;
  font-weight: 600;
  color: var(--asa-label);
  text-align: end;
}

.xdlg__section {
  margin-top: 1.25rem;
}

.xdlg__section-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
  margin-bottom: 0.5rem;
}

.xdlg__warnings {
  display: flex;
  flex-direction: column;
  gap: 0.375rem;
  margin: 0;
  padding: 0;
  list-style: none;
}

.xdlg__warnings li {
  padding: 0.5rem 0.625rem;
  border: 1px solid color-mix(in srgb, var(--asa-amber) 24%, transparent);
  border-radius: 0.625rem;
  background: var(--asa-amber-soft);
  font-size: 0.75rem;
  line-height: 1.5;
  color: var(--asa-amber);
}

.xdlg__muted-box {
  padding: 1rem;
  border: 1px dashed var(--asa-card-ring);
  border-radius: 0.875rem;
  font-size: 0.75rem;
  color: var(--asa-label-3);
  text-align: center;
}

.xdlg__muted-text {
  margin-top: 0.5rem;
  font-size: 0.75rem;
  color: var(--asa-label-3);
}

/* Tests table */
.xdlg__table-wrap {
  overflow-x: auto;
  border: 1px solid var(--asa-card-ring);
  border-radius: 0.875rem;
  -webkit-overflow-scrolling: touch;
}

.xdlg__table {
  width: 100%;
  min-width: 560px;
  border-collapse: collapse;
  font-size: 0.75rem;
}

.xdlg__table th {
  padding: 0.5rem;
  border-bottom: 1px solid var(--asa-sep);
  background: color-mix(in srgb, var(--asa-label) 3.5%, transparent);
  color: var(--asa-label-3);
  font-size: 0.625rem;
  font-weight: 700;
  letter-spacing: 0.04em;
  text-align: start;
  text-transform: uppercase;
  white-space: nowrap;
}

.xdlg__table td {
  padding: 0.3125rem 0.5rem;
  border-bottom: 1px solid color-mix(in srgb, var(--asa-label) 6%, transparent);
  vertical-align: middle;
}

.xdlg__table tbody tr:last-child td {
  border-bottom: 0;
}

.xdlg__th-index {
  width: 2rem;
}

.xdlg__th-center,
.xdlg__td-center {
  text-align: center;
}

.xdlg__th-actions,
.xdlg__td-actions {
  width: 4.5rem;
  text-align: end;
  white-space: nowrap;
}

.xdlg__td-index {
  color: var(--asa-label-3);
  font-size: 0.6875rem;
  font-variant-numeric: tabular-nums;
}

.xdlg__td-name {
  min-width: 7rem;
}

.xdlg__td-actions .xdlg__icon-btn {
  width: 1.625rem;
  height: 1.625rem;
}

.xdlg__row--abnormal {
  background: color-mix(in srgb, var(--asa-rose) 7%, transparent);
}

.xdlg__row-details td {
  padding: 0.625rem 0.75rem 0.75rem;
  background: color-mix(in srgb, var(--asa-label) 3%, transparent);
}

.xdlg__dot {
  display: inline-block;
  flex: 0 0 auto;
  width: 0.375rem;
  height: 0.375rem;
  margin-inline-end: 0.375rem;
  border-radius: 9999px;
  vertical-align: middle;
}

.xdlg__dot--high {
  background: var(--asa-green);
}

.xdlg__dot--mid {
  background: var(--asa-amber);
}

.xdlg__dot--low {
  background: var(--asa-rose);
}

.xdlg__dot--muted {
  background: var(--asa-label-3);
}

.xdlg__range {
  display: flex;
  align-items: center;
  gap: 0.25rem;
}

.xdlg__range-sep {
  flex: 0 0 auto;
  font-size: 0.6875rem;
  color: var(--asa-label-3);
}

.xdlg__check {
  width: 0.875rem;
  height: 0.875rem;
  accent-color: var(--asa-rose);
  cursor: pointer;
}

.xdlg__check:disabled {
  cursor: default;
}

.xdlg__cell {
  width: 100%;
  min-width: 0;
  padding: 0.25rem 0.375rem;
  border: 1px solid transparent;
  border-radius: 0.375rem;
  background: transparent;
  color: var(--asa-label);
  font-family: inherit;
  font-size: 0.75rem;
  transition: border-color 140ms var(--ease-premium), background 140ms var(--ease-premium),
    box-shadow 140ms var(--ease-premium);
}

.xdlg__cell:hover:not(:disabled) {
  border-color: var(--asa-card-ring);
}

.xdlg__cell:focus {
  border-color: var(--asa-accent);
  outline: none;
  background: var(--asa-bg-card);
  box-shadow: 0 0 0 2px var(--asa-accent-soft);
}

.xdlg__cell:disabled {
  opacity: 1;
  color: var(--asa-label);
  -webkit-text-fill-color: var(--asa-label);
  cursor: default;
}

.xdlg__cell--strong {
  font-weight: 600;
}

.xdlg__cell--mono {
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-variant-numeric: tabular-nums;
}

.xdlg__cell--select {
  padding-inline-end: 0.25rem;
}

.xdlg__cell--static {
  display: block;
  font-weight: 600;
}

.xdlg__textarea {
  min-height: 2.75rem;
  resize: vertical;
  line-height: 1.5;
}

.xdlg__textarea--block {
  min-height: 4.25rem;
  margin-top: 0.375rem;
  padding: 0.5rem 0.625rem;
  border-color: var(--asa-card-ring);
  background: color-mix(in srgb, var(--asa-label) 2%, transparent);
}

.xdlg__details-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
  gap: 0.625rem;
}

.xdlg__field {
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
  min-width: 0;
}

.xdlg__field > span {
  font-size: 0.625rem;
  font-weight: 700;
  letter-spacing: 0.05em;
  text-transform: uppercase;
  color: var(--asa-label-3);
}

.xdlg__field--wide {
  grid-column: 1 / -1;
}

/* Lists */
.xdlg__list {
  display: flex;
  flex-direction: column;
  gap: 0.4375rem;
  margin: 0.5rem 0 0;
  padding: 0;
  list-style: none;
}

.xdlg__list li {
  padding: 0.5rem 0.625rem;
  border: 1px solid var(--asa-card-ring);
  border-radius: 0.625rem;
  background: var(--asa-bg-card);
}

.xdlg__list-title {
  font-size: 0.75rem;
  font-weight: 600;
  color: var(--asa-label);
}

.xdlg__list-meta {
  display: flex;
  flex-wrap: wrap;
  gap: 0.25rem 0.75rem;
  margin-top: 0.125rem;
  font-size: 0.6875rem;
  color: var(--asa-label-2);
}

.xdlg__list-notes {
  margin-top: 0.25rem;
  font-size: 0.6875rem;
  line-height: 1.5;
  color: var(--asa-label-3);
}

.xdlg__notes {
  margin-top: 0.375rem;
  font-size: 0.75rem;
  line-height: 1.65;
  color: var(--asa-label-2);
  white-space: pre-wrap;
}

.xdlg__raw {
  max-height: 16rem;
  margin: 0;
  padding: 0.75rem;
  overflow: auto;
  border: 1px solid var(--asa-card-ring);
  border-radius: 0.75rem;
  background: color-mix(in srgb, var(--asa-label) 2.5%, transparent);
  color: var(--asa-label-2);
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: 0.6875rem;
  line-height: 1.6;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}

/* Footer */
.xdlg__foot {
  display: flex;
  flex: 0 0 auto;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
  padding: 0.875rem 1.5rem;
  border-top: 1px solid var(--asa-sep);
  background: var(--asa-bg-card);
}

.xdlg__foot-side {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem;
}

.xdlg__foot-side--end {
  margin-inline-start: auto;
}

.xdlg__dirty {
  display: inline-flex;
  align-items: center;
  gap: 0.375rem;
  font-size: 0.6875rem;
  font-weight: 600;
  color: var(--asa-amber);
}

.xdlg__dirty-dot {
  width: 0.375rem;
  height: 0.375rem;
  border-radius: 9999px;
  background: var(--asa-amber);
}

/* Scrollbar polish */
.xdlg__body::-webkit-scrollbar,
.xdlg__table-wrap::-webkit-scrollbar,
.xdlg__raw::-webkit-scrollbar {
  width: 10px;
  height: 10px;
}

.xdlg__body::-webkit-scrollbar-thumb,
.xdlg__table-wrap::-webkit-scrollbar-thumb,
.xdlg__raw::-webkit-scrollbar-thumb {
  border: 3px solid transparent;
  border-radius: 9999px;
  background: color-mix(in srgb, var(--asa-label) 22%, transparent);
  background-clip: content-box;
}

@media (min-width: 1024px) {
  .xdlg__grid {
    grid-template-columns: minmax(0, 0.95fr) minmax(0, 1.05fr);
  }

  .xdlg__preview {
    border-bottom: 0;
  }

  .xdlg__details {
    border-inline-start: 1px solid var(--asa-sep);
  }

  .xdlg__frame {
    height: clamp(260px, 52vh, 600px);
  }
}

@media (min-width: 1024px) and (min-height: 720px) {
  .xdlg__preview {
    position: sticky;
    top: 0;
    align-self: start;
  }
}

@media (max-width: 639px) {
  .xdlg__head {
    padding: 1rem;
  }

  .xdlg__preview,
  .xdlg__details {
    padding: 1rem;
  }

  .xdlg__foot {
    padding: 0.75rem 1rem;
  }

  .xdlg__stats {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
