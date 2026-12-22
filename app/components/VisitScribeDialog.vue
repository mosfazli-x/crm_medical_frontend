<template>
  <v-dialog
    :model-value="isOpen"
    persistent
    scrollable
    :fullscreen="isMobile"
    max-width="880px"
    transition="dialog-bottom-transition"
    @update:model-value="onDialogModel"
  >
    <v-card class="asa-dialog sc-card">
      <div class="asa-dialog__head">
        <div class="min-w-0!">
          <h2 class="asa-dialog__title">{{ t('visitScribe.title') }}</h2>
          <span class="asa-dialog__sub">{{ headerSubtitle }}</span>
        </div>
        <div class="d-flex align-center! gap-2!">
          <span v-if="stepLabel" class="sc-step-pill">{{ stepLabel }}</span>
          <button
            type="button"
            class="sc-x"
            :disabled="busy === 'upload' || busy === 'create' || busy === 'discard' || creatingVisit"
            :aria-label="t('visitScribe.close')"
            @click="closeDialog"
          >
            <v-icon size="18">mdi-close</v-icon>
          </button>
        </div>
      </div>

      <v-card-text class="asa-dialog__body">
        <!-- Loading -->
        <div v-if="view === 'loading'" class="sc-state">
          <v-progress-circular indeterminate size="30" width="3" color="#5f8feb" />
          <p class="sc-state__text">{{ t('visitScribe.loading') }}</p>
        </div>

        <!-- Visit picker (patient record mode: no visit was preselected) -->
        <div v-else-if="view === 'visit-picker'" class="sc-stack">
          <div>
            <h3 class="sc-section__title"><v-icon size="17">mdi-calendar-text-outline</v-icon>{{ t('visitScribe.visitPicker.heading') }}</h3>
            <p class="sc-hint mt-1!">{{ t('visitScribe.visitPicker.hint') }}</p>
          </div>

          <div v-if="pickerError" class="sc-alert sc-alert--rose">
            <v-icon size="18">mdi-alert-circle-outline</v-icon>
            <p class="sc-alert__text">{{ pickerError }}</p>
          </div>

          <div
            v-if="visitOptions.length"
            class="sc-visit-list"
            role="radiogroup"
            :aria-label="t('visitScribe.visitPicker.heading')"
          >
            <label
              v-for="option in visitOptions"
              :key="option.id"
              class="sc-visit"
              :class="{ 'sc-visit--on': pickerVisitId === option.id }"
            >
              <input
                v-model="pickerVisitId"
                type="radio"
                name="sc-visit-picker"
                class="sc-visit__radio"
                :value="option.id"
              >
              <span class="sc-visit__body">
                <span class="sc-visit__label">{{ option.label || '—' }}</span>
                <span v-if="option.type" class="asa-pill asa-pill--teal">{{ option.type }}</span>
              </span>
              <v-icon v-if="pickerVisitId === option.id" size="18" class="sc-visit__check">mdi-check-circle</v-icon>
            </label>
          </div>
          <div v-else class="sc-empty">
            <p class="sc-hint">{{ t('visitScribe.visitPicker.empty') }}</p>
          </div>

          <div class="sc-visit-create">
            <button
              type="button"
              class="asa-btn asa-btn--ghost asa-btn--sm"
              :disabled="!patientId || creatingVisit"
              @click="createVisitForScribe"
            >
              <v-progress-circular v-if="creatingVisit" indeterminate size="14" width="2" color="#5f8feb" />
              <v-icon v-else size="15">mdi-plus</v-icon>
              {{ creatingVisit ? t('visitScribe.visitPicker.creating') : t('visitScribe.visitPicker.createNew') }}
            </button>
            <p class="sc-hint">{{ t('visitScribe.visitPicker.createHint') }}</p>
          </div>
        </div>

        <!-- Consent -->
        <div v-else-if="view === 'consent'" class="sc-stack">
          <div v-if="initializeError" class="sc-alert sc-alert--rose">
            <v-icon size="18">mdi-alert-circle-outline</v-icon>
            <div class="min-w-0!">
              <p class="sc-alert__text">{{ initializeError }}</p>
              <button type="button" class="asa-btn asa-btn--ghost asa-btn--sm mt-2!" @click="retryInitialize">
                {{ t('visitScribe.consent.retryLoad') }}
              </button>
            </div>
          </div>

          <div class="sc-consent-hero">
            <span class="asa-tint asa-tint--teal"><v-icon size="24">mdi-microphone-message</v-icon></span>
            <div class="min-w-0!">
              <h3 class="sc-consent-hero__title">{{ t('visitScribe.consent.heading') }}</h3>
              <p class="sc-hint">{{ t('visitScribe.consent.intro') }}</p>
            </div>
          </div>

          <div class="sc-panel">
            <p class="sc-panel__title"><v-icon size="17">mdi-shield-lock-outline</v-icon>{{ t('visitScribe.consent.privacyTitle') }}</p>
            <p class="sc-hint">{{ t('visitScribe.consent.privacyBody') }}</p>
          </div>

          <div class="pf-field">
            <span class="asa-field-label">{{ t('visitScribe.consent.language') }}</span>
            <v-select
              v-model="language"
              :items="languageOptions"
              item-title="title"
              item-value="value"
              variant="solo"
              density="comfortable"
              hide-details
            />
          </div>

          <div class="sc-consent-checks">
            <v-checkbox
              v-model="consentRecording"
              hide-details
              density="comfortable"
              color="#5f8feb"
              :label="t('visitScribe.consent.confirmRecording')"
            />
            <v-checkbox
              v-model="consentAi"
              hide-details
              density="comfortable"
              color="#5f8feb"
              :label="t('visitScribe.consent.confirmAi')"
            />
          </div>
        </div>

        <!-- Record -->
        <div v-else-if="view === 'record'" class="sc-stack">
          <div v-if="session?.status === 'failed' && session.error" class="sc-alert sc-alert--rose">
            <v-icon size="18">mdi-alert-circle-outline</v-icon>
            <div class="min-w-0!">
              <p class="sc-alert__title">{{ t('visitScribe.recorder.failedTitle') }}</p>
              <p class="sc-alert__text">{{ session.error.message }}</p>
            </div>
          </div>

          <p v-if="canRetryTranscription" class="sc-hint-row">
            <v-icon size="15">mdi-information-outline</v-icon>
            <span>{{ t('visitScribe.recorder.retryHint') }}</span>
          </p>

          <div v-if="session?.status === 'failed' && session.audio?.hasAudio" class="sc-divider-label">
            {{ t('visitScribe.recorder.orRecordNew') }}
          </div>

          <div class="sc-record">
            <template v-if="micState === 'recording'">
              <div class="sc-record__live">
                <span class="sc-record__dot" />
                <span class="sc-record__timer" dir="ltr">{{ elapsedLabel }}</span>
              </div>
              <p class="sc-record__status">{{ t('visitScribe.recorder.recording') }}</p>
              <button type="button" class="asa-btn asa-btn--rose" @click="stopRecording">
                <v-icon size="18">mdi-stop</v-icon>
                {{ t('visitScribe.recorder.stop') }}
              </button>
            </template>
            <template v-else>
              <button
                type="button"
                class="sc-mic"
                :disabled="micState === 'requesting'"
                :aria-label="t('visitScribe.recorder.start')"
                @click="startRecording"
              >
                <v-progress-circular
                  v-if="micState === 'requesting'"
                  indeterminate
                  size="30"
                  width="3"
                  color="#5f8feb"
                />
                <v-icon v-else size="34">mdi-microphone</v-icon>
              </button>
              <p class="sc-record__status">
                {{ micState === 'requesting' ? t('visitScribe.recorder.requesting') : t('visitScribe.recorder.heading') }}
              </p>
            </template>
            <p class="sc-hint">{{ t('visitScribe.recorder.hint') }}</p>
            <p class="sc-hint">{{ t('visitScribe.recorder.maxDuration', { minutes: MAX_RECORDING_MINUTES }) }}</p>
          </div>

          <div v-if="micError" class="sc-alert sc-alert--rose">
            <v-icon size="18">mdi-alert-circle-outline</v-icon>
            <p class="sc-alert__text">{{ micError }}</p>
          </div>
        </div>

        <!-- Preview / uploading -->
        <div v-else-if="view === 'preview' || view === 'uploading'" class="sc-stack">
          <div class="sc-panel">
            <p class="sc-panel__title"><v-icon size="17">mdi-waveform</v-icon>{{ t('visitScribe.recorder.previewTitle') }}</p>
            <audio v-if="previewUrl" :src="previewUrl" controls class="sc-audio" />
            <p class="sc-hint mt-2!">{{ t('visitScribe.recorder.previewHint') }}</p>
            <div class="sc-meta">
              <span class="asa-pill asa-pill--teal" dir="ltr">{{ previewDurationLabel }}</span>
              <span class="asa-pill asa-pill--amber">{{ t('visitScribe.recorder.size', { size: formatBytes(pendingBlob?.size) }) }}</span>
            </div>
          </div>
          <div v-if="uploadError" class="sc-alert sc-alert--rose">
            <v-icon size="18">mdi-alert-circle-outline</v-icon>
            <p class="sc-alert__text">{{ uploadError }}</p>
          </div>
        </div>

        <!-- Processing -->
        <div v-else-if="view === 'processing'" class="sc-state">
          <v-progress-circular indeterminate size="34" width="3" color="#5f8feb" />
          <p class="sc-state__title">
            {{ session?.status === 'extracting' ? t('visitScribe.processing.extracting') : t('visitScribe.processing.transcribing') }}
          </p>
          <p class="sc-state__text">
            {{ session?.status === 'extracting' ? t('visitScribe.processing.extractingHint') : t('visitScribe.processing.transcribingHint') }}
          </p>
          <p class="sc-hint sc-state__hint">{{ t('visitScribe.processing.closeHint') }}</p>
          <div v-if="apiError === 'poll_failed'" class="sc-alert sc-alert--amber">
            <v-icon size="18">mdi-wifi-alert</v-icon>
            <div class="min-w-0!">
              <p class="sc-alert__text">{{ t('visitScribe.processing.pollError') }}</p>
              <button type="button" class="asa-btn asa-btn--ghost asa-btn--sm mt-2!" @click="recheckProcessing">
                {{ t('visitScribe.processing.recheck') }}
              </button>
            </div>
          </div>
        </div>

        <!-- Transcript review -->
        <div v-else-if="view === 'transcript'" class="sc-stack">
          <div v-if="session?.status === 'failed' && session.error" class="sc-alert sc-alert--rose">
            <v-icon size="18">mdi-alert-circle-outline</v-icon>
            <div class="min-w-0!">
              <p class="sc-alert__title">{{ t('visitScribe.transcript.extractionFailed') }}</p>
              <p class="sc-alert__text">{{ session.error.message }}</p>
            </div>
          </div>

          <div>
            <h3 class="sc-section__title"><v-icon size="17">mdi-text-box-check-outline</v-icon>{{ t('visitScribe.transcript.heading') }}</h3>
            <p class="sc-hint mt-1!">{{ t('visitScribe.transcript.hint') }}</p>
          </div>

          <div class="sc-meta">
            <span v-if="detectedLanguageLabel" class="asa-pill asa-pill--teal">
              {{ t('visitScribe.transcript.detectedLanguage', { language: detectedLanguageLabel }) }}
            </span>
            <span v-if="session?.transcription?.model" class="asa-pill asa-pill--amber" dir="ltr">
              {{ session.transcription.model }}
            </span>
            <span class="asa-pill asa-pill--amber">
              {{ t('visitScribe.transcript.wordCount', { count: pn(wordCount) }) }}
            </span>
          </div>

          <div class="pf-field">
            <span class="asa-field-label">{{ t('visitScribe.transcript.label') }}</span>
            <v-textarea
              v-model="transcriptInput"
              rows="10"
              auto-grow
              variant="solo"
              density="comfortable"
              hide-details
              :placeholder="t('visitScribe.transcript.placeholder')"
              class="sc-textarea"
            />
          </div>

          <div v-if="originalDiffers" class="sc-stack">
            <button type="button" class="asa-btn asa-btn--ghost asa-btn--sm align-self-start!" @click="showOriginal = !showOriginal">
              <v-icon size="15">{{ showOriginal ? 'mdi-eye-off-outline' : 'mdi-eye-outline' }}</v-icon>
              {{ showOriginal ? t('visitScribe.transcript.originalHide') : t('visitScribe.transcript.originalShow') }}
            </button>
            <div v-if="showOriginal" class="sc-stack">
              <span class="asa-field-label mb-0!">{{ t('visitScribe.transcript.originalLabel') }}</span>
              <div class="sc-original" dir="auto">{{ session?.originalTranscript }}</div>
            </div>
          </div>

          <p class="sc-hint">{{ t('visitScribe.transcript.editsHint') }}</p>
        </div>

        <!-- Draft review -->
        <template v-else-if="view === 'draft'">
          <div v-if="!draftForm" class="sc-state">
            <p class="sc-state__text">{{ t('visitScribe.draft.noDraft') }}</p>
          </div>
          <div v-else class="sc-stack">
            <div>
              <h3 class="sc-section__title"><v-icon size="17">mdi-file-document-edit-outline</v-icon>{{ t('visitScribe.draft.heading') }}</h3>
              <p class="sc-hint mt-1!">{{ t('visitScribe.draft.hint') }}</p>
            </div>

            <div v-if="dirty" class="sc-hint-row">
              <v-icon size="15">mdi-circle-medium</v-icon>
              <span>{{ t('visitScribe.draft.unsaved') }}</span>
            </div>

            <div v-if="draftForm.warnings.length" class="sc-alert sc-alert--amber">
              <v-icon size="18">mdi-alert-outline</v-icon>
              <div class="min-w-0!">
                <p class="sc-alert__title">{{ t('visitScribe.draft.warnings') }}</p>
                <ul class="sc-warning-list">
                  <li v-for="(warning, index) in draftForm.warnings" :key="index">{{ warning }}</li>
                </ul>
              </div>
            </div>

            <!-- Transcript reference -->
            <div class="sc-panel">
              <div class="sc-section__head">
                <p class="sc-panel__title mb-0!"><v-icon size="17">mdi-text-box-outline</v-icon>{{ t('visitScribe.draft.transcriptRef') }}</p>
                <button type="button" class="asa-btn asa-btn--ghost asa-btn--sm" @click="expandedTranscript = !expandedTranscript">
                  <v-icon size="15">{{ expandedTranscript ? 'mdi-chevron-up' : 'mdi-chevron-down' }}</v-icon>
                  {{ expandedTranscript ? t('visitScribe.draft.hideTranscript') : t('visitScribe.draft.showTranscript') }}
                </button>
              </div>
              <template v-if="expandedTranscript">
                <div class="sc-original mt-3!" dir="auto">{{ session?.transcript }}</div>
                <div class="mt-3!">
                  <div v-if="confirmEditTranscript" class="sc-inline-confirm">
                    <p class="sc-hint">{{ t('visitScribe.actions.editTranscriptConfirm') }}</p>
                    <div class="d-flex gap-2! flex-wrap!">
                      <button type="button" class="asa-btn asa-btn--ghost asa-btn--sm" :disabled="busy === 'transcript'" @click="confirmEditTranscript = false">
                        {{ t('visitScribe.actions.discardNo') }}
                      </button>
                      <button type="button" class="asa-btn asa-btn--amber asa-btn--sm" :disabled="busy === 'transcript'" @click="backToTranscript">
                        <v-progress-circular v-if="busy === 'transcript'" indeterminate size="14" width="2" color="#ffffff" />
                        {{ t('visitScribe.actions.editTranscriptConfirmYes') }}
                      </button>
                    </div>
                  </div>
                  <button v-else type="button" class="asa-btn asa-btn--ghost asa-btn--sm" @click="confirmEditTranscript = true">
                    <v-icon size="15">mdi-pencil-outline</v-icon>
                    {{ t('visitScribe.draft.editTranscript') }}
                  </button>
                </div>
              </template>
            </div>

            <!-- SOAP note -->
            <section class="sc-section">
              <h3 class="sc-section__title"><v-icon size="17">mdi-clipboard-text-outline</v-icon>{{ t('visitScribe.draft.soap.title') }}</h3>
              <div class="sc-stack">
                <div v-for="key in SOAP_KEYS" :key="key" class="pf-field">
                  <div class="sc-label-row">
                    <label class="sc-pick">
                      <input
                        v-model="selectedSoap[key]"
                        type="checkbox"
                        class="sc-check"
                        :disabled="!draftForm.soap[key].text.trim()"
                        :aria-label="t('visitScribe.draft.selection.include')"
                      >
                      <span class="asa-field-label mb-0!">{{ t(`visitScribe.fields.${key}`) }}</span>
                    </label>
                    <span class="sc-chips">
                      <span class="asa-pill" :class="confidenceClass(draftForm.soap[key].confidence)">
                        {{ t(`visitScribe.draft.confidence.${draftForm.soap[key].confidence}`) }}
                      </span>
                      <span class="asa-pill" :class="draftForm.soap[key].source === 'inferred' ? 'asa-pill--amber' : 'asa-pill--teal'">
                        {{ t(`visitScribe.draft.source.${draftForm.soap[key].source}`) }}
                      </span>
                    </span>
                  </div>
                  <div :class="{ 'sc-field-off': !selectedSoap[key] }">
                    <v-textarea
                      :model-value="draftForm.soap[key].text"
                      :rows="key === 'chiefComplaint' ? 2 : 3"
                      auto-grow
                      variant="solo"
                      density="comfortable"
                      hide-details
                      :placeholder="t('visitScribe.draft.soap.placeholder')"
                      @update:model-value="(value) => setSoapText(key, value)"
                    />
                  </div>
                </div>
              </div>
            </section>

            <!-- Vitals -->
            <section class="sc-section">
              <div class="sc-section__head">
                <h3 class="sc-section__title"><v-icon size="17">mdi-heart-pulse</v-icon>{{ t('visitScribe.draft.vitals.title') }}</h3>
                <div v-if="draftForm.vitals" class="sc-chips">
                  <span class="asa-pill" :class="confidenceClass(draftForm.vitals.confidence)">
                    {{ t(`visitScribe.draft.confidence.${draftForm.vitals.confidence}`) }}
                  </span>
                  <span class="asa-pill" :class="draftForm.vitals.source === 'inferred' ? 'asa-pill--amber' : 'asa-pill--teal'">
                    {{ t(`visitScribe.draft.source.${draftForm.vitals.source}`) }}
                  </span>
                  <button type="button" class="asa-btn asa-btn--ghost asa-btn--sm" @click="removeVitals">
                    <v-icon size="15">mdi-delete-outline</v-icon>
                    {{ t('visitScribe.draft.vitals.remove') }}
                  </button>
                </div>
              </div>

              <template v-if="draftForm.vitals">
                <div class="sc-grid3">
                  <div v-for="field in vitalFields" :key="field.key" class="pf-field">
                    <label class="sc-pick">
                      <input
                        v-model="selectedVitals[field.key]"
                        type="checkbox"
                        class="sc-check"
                        :aria-label="t('visitScribe.draft.selection.include')"
                      >
                      <span class="asa-field-label mb-0!">{{ t(`visitScribe.draft.vitals.fields.${field.key}`) }}</span>
                    </label>
                    <div :class="{ 'sc-field-off': !selectedVitals[field.key] }">
                      <v-text-field
                        :model-value="vitalInputs[field.key]"
                        inputmode="decimal"
                        variant="solo"
                        density="comfortable"
                        hide-details
                        :suffix="field.unit"
                        @update:model-value="(value) => setVital(field.key, value)"
                      />
                    </div>
                  </div>
                </div>
                <div class="pf-field">
                  <span class="asa-field-label">{{ t('visitScribe.draft.vitals.fields.notes') }}</span>
                  <div :class="{ 'sc-field-off': !hasSelectedVital }">
                    <v-textarea
                      :model-value="draftForm.vitals.notes || ''"
                      rows="2"
                      auto-grow
                      variant="solo"
                      density="comfortable"
                      hide-details
                      @update:model-value="setVitalsNotes"
                    />
                  </div>
                </div>
                <p v-if="bmiPreview" class="sc-hint">
                  {{ t('visitScribe.draft.vitals.bmi', { value: pn(bmiPreview) }) }} · {{ t('visitScribe.draft.vitals.bmiHint') }}
                </p>
              </template>
              <div v-else class="sc-empty">
                <p class="sc-hint">{{ t('visitScribe.draft.vitals.empty') }}</p>
                <button type="button" class="asa-btn asa-btn--ghost asa-btn--sm" @click="addVitals">
                  <v-icon size="15">mdi-plus</v-icon>
                  {{ t('visitScribe.draft.vitals.add') }}
                </button>
              </div>
            </section>

            <!-- Diagnoses -->
            <section class="sc-section">
              <div class="sc-section__head">
                <h3 class="sc-section__title"><v-icon size="17">mdi-stethoscope</v-icon>{{ t('visitScribe.draft.diagnoses.title') }}</h3>
                <button
                  type="button"
                  class="asa-btn asa-btn--ghost asa-btn--sm"
                  :disabled="draftForm.diagnoses.length >= 20"
                  @click="addDiagnosis"
                >
                  <v-icon size="15">mdi-plus</v-icon>
                  {{ t('visitScribe.draft.diagnoses.add') }}
                </button>
              </div>
              <p v-if="!draftForm.diagnoses.length" class="sc-hint">{{ t('visitScribe.draft.diagnoses.empty') }}</p>
              <div v-else class="sc-stack">
                <div v-for="(dx, index) in draftForm.diagnoses" :key="index" class="sc-dx">
                  <div class="sc-dx__head">
                    <input
                      v-model="selectedDiagnoses[index]"
                      type="checkbox"
                      class="sc-check"
                      :aria-label="t('visitScribe.draft.selection.include')"
                    >
                    <span class="sc-dx__index">{{ pn(index + 1) }}</span>
                    <span class="sc-chips">
                      <span class="asa-pill" :class="confidenceClass(dx.confidence)">
                        {{ t(`visitScribe.draft.confidence.${dx.confidence}`) }}
                      </span>
                      <span class="asa-pill" :class="dx.source === 'inferred' ? 'asa-pill--amber' : 'asa-pill--teal'">
                        {{ t(`visitScribe.draft.source.${dx.source}`) }}
                      </span>
                    </span>
                    <div class="flex-1!" />
                    <button
                      type="button"
                      class="sc-x sc-x--sm"
                      :aria-label="t('visitScribe.draft.diagnoses.remove')"
                      @click="removeDiagnosis(index)"
                    >
                      <v-icon size="16">mdi-trash-can-outline</v-icon>
                    </button>
                  </div>
                  <div class="sc-grid2">
                    <div class="pf-field sc-span2">
                      <span class="asa-field-label">{{ t('visitScribe.draft.diagnoses.description') }}</span>
                      <v-text-field
                        :model-value="dx.description"
                        variant="solo"
                        density="comfortable"
                        hide-details
                        @update:model-value="(value) => setDiagnosisDescription(dx, value)"
                      />
                    </div>
                    <div class="pf-field">
                      <span class="asa-field-label">{{ t('visitScribe.draft.diagnoses.status') }}</span>
                      <v-select
                        :model-value="dx.clinicalStatus"
                        :items="diagnosisStatusOptions"
                        item-title="title"
                        item-value="value"
                        variant="solo"
                        density="comfortable"
                        hide-details
                        @update:model-value="(value) => setDiagnosisStatus(dx, value)"
                      />
                    </div>
                    <div class="pf-field">
                      <span class="asa-field-label">{{ t('visitScribe.draft.diagnoses.icd') }}</span>
                      <v-autocomplete
                        :model-value="dx.icdCode"
                        :items="icdItemsFor(dx)"
                        item-value="code"
                        :item-title="icdOptionLabel"
                        :loading="icdLoading"
                        :no-data-text="icdError ? t('visitScribe.draft.diagnoses.icdError') : t('visitScribe.draft.diagnoses.icdNoResults')"
                        :placeholder="t('visitScribe.draft.diagnoses.icdPlaceholder')"
                        variant="solo"
                        density="comfortable"
                        hide-details
                        clearable
                        @update:model-value="(value) => onIcdPick(dx, value)"
                        @update:search="onIcdSearch"
                      />
                    </div>
                    <div class="pf-field sc-span2">
                      <span class="asa-field-label">{{ t('visitScribe.draft.diagnoses.notes') }}</span>
                      <v-text-field
                        :model-value="dx.notes || ''"
                        variant="solo"
                        density="comfortable"
                        hide-details
                        @update:model-value="(value) => setDiagnosisNotes(dx, value)"
                      />
                    </div>
                  </div>
                </div>
              </div>
            </section>

            <!-- Follow-up -->
            <section class="sc-section">
              <div class="sc-section__head">
                <label class="sc-pick">
                  <input
                    v-model="selectedFollowUp"
                    type="checkbox"
                    class="sc-check"
                    :disabled="!canApplyFollowUp"
                    :aria-label="t('visitScribe.draft.selection.include')"
                  >
                  <h3 class="sc-section__title"><v-icon size="17">mdi-calendar-sync</v-icon>{{ t('visitScribe.draft.followUp.title') }}</h3>
                </label>
                <button v-if="draftForm.followUp" type="button" class="asa-btn asa-btn--ghost asa-btn--sm" @click="removeFollowUp">
                  <v-icon size="15">mdi-delete-outline</v-icon>
                  {{ t('visitScribe.draft.followUp.remove') }}
                </button>
              </div>
              <template v-if="draftForm.followUp">
                <div class="sc-chips">
                  <span class="asa-pill" :class="confidenceClass(draftForm.followUp.confidence)">
                    {{ t(`visitScribe.draft.confidence.${draftForm.followUp.confidence}`) }}
                  </span>
                  <span class="asa-pill" :class="draftForm.followUp.source === 'inferred' ? 'asa-pill--amber' : 'asa-pill--teal'">
                    {{ t(`visitScribe.draft.source.${draftForm.followUp.source}`) }}
                  </span>
                </div>
                <div class="sc-grid2">
                  <div class="pf-field">
                    <span class="asa-field-label">{{ t('visitScribe.draft.followUp.date') }}</span>
                    <PersianDatetimePicker
                      v-model="followUpDateModel"
                      type="date"
                      display-format="jYYYY/jMM/jDD"
                      format="YYYY-MM-DD"
                      color="#5f8feb"
                      auto-submit
                      custom-input
                      clearable
                      class="w-full"
                    />
                  </div>
                </div>
                <div class="pf-field">
                  <span class="asa-field-label">{{ t('visitScribe.draft.followUp.instructions') }}</span>
                  <v-textarea
                    :model-value="draftForm.followUp.instructions || ''"
                    rows="2"
                    auto-grow
                    variant="solo"
                    density="comfortable"
                    hide-details
                    @update:model-value="setFollowUpInstructions"
                  />
                </div>
              </template>
              <div v-else class="sc-empty">
                <p class="sc-hint">{{ t('visitScribe.draft.followUp.empty') }}</p>
                <button type="button" class="asa-btn asa-btn--ghost asa-btn--sm" @click="addFollowUp">
                  <v-icon size="15">mdi-plus</v-icon>
                  {{ t('visitScribe.draft.followUp.add') }}
                </button>
              </div>
            </section>

            <!-- Apply to visit -->
            <section class="sc-section">
              <h3 class="sc-section__title"><v-icon size="17">mdi-file-document-check-outline</v-icon>{{ t('visitScribe.draft.apply.title') }}</h3>
              <p class="sc-hint">{{ t('visitScribe.draft.apply.hint') }}</p>
              <div class="sc-selection">
                <span class="asa-pill" :class="hasSelection ? 'asa-pill--teal' : 'asa-pill--amber'">
                  {{ t('visitScribe.draft.apply.selectedCount', { count: pn(selectedItemCount) }) }}
                </span>
                <p class="sc-hint">{{ t('visitScribe.draft.apply.confirmHint') }}</p>
              </div>
              <div v-if="conflictFields.length" class="sc-alert sc-alert--amber">
                <v-icon size="18">mdi-alert-outline</v-icon>
                <div class="min-w-0!">
                  <p class="sc-alert__text">{{ t('visitScribe.draft.apply.conflicts') }}</p>
                  <div class="sc-chips mt-1!">
                    <span v-for="key in conflictFields" :key="key" class="asa-pill asa-pill--amber">{{ fieldLabel(key) }}</span>
                  </div>
                </div>
              </div>
              <div class="sc-checks">
                <v-checkbox v-model="applySoap" :disabled="!hasSoapContent" hide-details density="comfortable" color="#5f8feb" :label="t('visitScribe.draft.apply.soap')" />
                <v-checkbox v-model="applyVitals" :disabled="!canApplyVitals" hide-details density="comfortable" color="#5f8feb" :label="t('visitScribe.draft.apply.vitals')" />
                <v-checkbox v-model="applyDiagnoses" :disabled="!canApplyDiagnoses" hide-details density="comfortable" color="#5f8feb" :label="t('visitScribe.draft.apply.diagnoses')" />
                <v-checkbox v-model="applyFollowUpDate" :disabled="!canApplyFollowUp" hide-details density="comfortable" color="#5f8feb" :label="t('visitScribe.draft.apply.followUp')" />
                <v-checkbox v-model="overwriteExisting" hide-details density="comfortable" color="#ff9500" :label="t('visitScribe.draft.apply.overwrite')" />
              </div>
              <p class="sc-hint">{{ t('visitScribe.draft.apply.overwriteHint') }}</p>
            </section>
          </div>
        </template>

        <!-- Approved -->
        <div v-else-if="view === 'done'" class="sc-stack">
          <div class="sc-done">
            <span class="sc-done__icon"><v-icon size="34">mdi-check-circle-outline</v-icon></span>
            <h3 class="sc-done__title">{{ t('visitScribe.done.title') }}</h3>
            <p class="sc-hint">{{ t('visitScribe.done.hint') }}</p>
          </div>
          <div class="sc-panel">
            <template v-if="hasAppliedChanges">
              <div v-if="updatedSoapLabels.length" class="sc-summary-row">
                <span class="sc-summary-row__label">{{ t('visitScribe.done.updatedFields') }}</span>
                <div class="sc-chips">
                  <span v-for="label in updatedSoapLabels" :key="label" class="asa-pill asa-pill--teal">{{ label }}</span>
                </div>
              </div>
              <div v-if="nextVisitApplied" class="sc-summary-row">
                <span class="sc-summary-row__label">{{ t('visitScribe.done.nextVisit') }}</span>
                <span class="asa-pill asa-pill--teal">{{ fieldLabel('nextVisitDate') }}</span>
              </div>
              <div v-if="vitalsApplied" class="sc-summary-row">
                <span class="sc-summary-row__label">{{ t('visitScribe.done.vitals') }}</span>
                <span class="asa-pill asa-pill--green"><v-icon size="13">mdi-check</v-icon></span>
              </div>
              <div v-if="diagnosesCreatedCount > 0" class="sc-summary-row">
                <span class="asa-pill asa-pill--teal">{{ t('visitScribe.done.diagnoses', { count: pn(diagnosesCreatedCount) }) }}</span>
              </div>
              <div v-if="skippedLabels.length" class="sc-summary-row">
                <span class="sc-summary-row__label">{{ t('visitScribe.done.skippedFields') }}</span>
                <div class="sc-chips">
                  <span v-for="label in skippedLabels" :key="label" class="asa-pill asa-pill--amber">{{ label }}</span>
                </div>
              </div>
            </template>
            <p v-else class="sc-hint">{{ t('visitScribe.done.noChanges') }}</p>
            <p v-if="approvedAtLabel" class="sc-hint mt-3!">{{ t('visitScribe.done.approvedAt', { date: approvedAtLabel }) }}</p>
          </div>
        </div>
      </v-card-text>

      <v-card-actions v-if="view !== 'loading'" class="asa-dialog__foot sc-foot">
        <div v-if="confirmDiscard" class="sc-foot__row">
          <span class="sc-discard-confirm">{{ t('visitScribe.actions.discardConfirm') }}</span>
          <div class="flex-1!" />
          <button type="button" class="asa-btn asa-btn--ghost" :disabled="busy === 'discard'" @click="confirmDiscard = false">
            {{ t('visitScribe.actions.discardNo') }}
          </button>
          <button type="button" class="asa-btn asa-btn--rose" :disabled="busy === 'discard'" @click="discardSession">
            <v-progress-circular v-if="busy === 'discard'" indeterminate size="16" width="2" color="#ffffff" />
            <template v-else>{{ t('visitScribe.actions.discardYes') }}</template>
          </button>
        </div>

        <div v-else-if="view === 'visit-picker'" class="sc-foot__row">
          <button type="button" class="asa-btn asa-btn--ghost" :disabled="creatingVisit" @click="closeDialog">{{ t('visitScribe.close') }}</button>
          <div class="flex-1!" />
          <button
            type="button"
            class="asa-btn asa-btn--primary"
            :disabled="!pickerVisitId || creatingVisit"
            @click="chooseVisit"
          >
            {{ t('visitScribe.visitPicker.continue') }}
          </button>
        </div>

        <div v-else-if="view === 'consent'" class="sc-foot__row">
          <button type="button" class="asa-btn asa-btn--ghost" @click="closeDialog">{{ t('visitScribe.close') }}</button>
          <div class="flex-1!" />
          <button
            type="button"
            class="asa-btn asa-btn--primary"
            :disabled="!consentReady || busy === 'create'"
            @click="confirmConsent"
          >
            <v-progress-circular v-if="busy === 'create'" indeterminate size="16" width="2" color="#ffffff" />
            <template v-else>{{ t('visitScribe.consent.continue') }}</template>
          </button>
        </div>

        <div v-else-if="view === 'record'" class="sc-foot__row">
          <button type="button" class="asa-btn asa-btn--ghost" @click="confirmDiscard = true">{{ t('visitScribe.actions.discard') }}</button>
          <div class="flex-1!" />
          <button type="button" class="asa-btn asa-btn--ghost" @click="closeDialog">{{ t('visitScribe.close') }}</button>
          <button
            v-if="canRetryTranscription"
            type="button"
            class="asa-btn asa-btn--primary"
            :disabled="busy === 'retry-transcription'"
            @click="retryTranscription"
          >
            <v-progress-circular v-if="busy === 'retry-transcription'" indeterminate size="16" width="2" color="#ffffff" />
            <v-icon v-else size="16">mdi-refresh</v-icon>
            {{ t('visitScribe.recorder.retry') }}
          </button>
        </div>

        <div v-else-if="view === 'preview' || view === 'uploading'" class="sc-foot__row">
          <button type="button" class="asa-btn asa-btn--ghost" :disabled="view === 'uploading'" @click="confirmDiscard = true">
            {{ t('visitScribe.actions.discard') }}
          </button>
          <div class="flex-1!" />
          <button type="button" class="asa-btn asa-btn--ghost" :disabled="view === 'uploading'" @click="discardPendingRecording">
            {{ t('visitScribe.recorder.rerecord') }}
          </button>
          <button
            type="button"
            class="asa-btn asa-btn--primary"
            :disabled="view === 'uploading' || !pendingBlob"
            @click="uploadRecording"
          >
            <v-progress-circular v-if="view === 'uploading'" indeterminate size="16" width="2" color="#ffffff" />
            <v-icon v-else size="16">mdi-cloud-upload-outline</v-icon>
            {{ view === 'uploading' ? t('visitScribe.recorder.uploading') : t('visitScribe.recorder.upload') }}
          </button>
        </div>

        <div v-else-if="view === 'processing'" class="sc-foot__row">
          <div class="flex-1!" />
          <button type="button" class="asa-btn asa-btn--ghost" @click="closeDialog">{{ t('visitScribe.close') }}</button>
        </div>

        <div v-else-if="view === 'transcript'" class="sc-foot__row">
          <button type="button" class="asa-btn asa-btn--ghost" @click="confirmDiscard = true">{{ t('visitScribe.actions.discard') }}</button>
          <div class="flex-1!" />
          <button v-if="transcriptChanged" type="button" class="asa-btn asa-btn--ghost" :disabled="busy === 'transcript' || busy === 'extract'" @click="saveTranscriptEdits()">
            <v-progress-circular v-if="busy === 'transcript'" indeterminate size="16" width="2" color="#5f8feb" />
            <template v-else>{{ t('visitScribe.transcript.save') }}</template>
          </button>
          <button type="button" class="asa-btn asa-btn--primary" :disabled="busy === 'extract' || busy === 'transcript' || !transcriptInput.trim()" @click="generateDraft">
            <v-progress-circular v-if="busy === 'extract'" indeterminate size="16" width="2" color="#ffffff" />
            <v-icon v-else size="16">mdi-auto-fix</v-icon>
            {{ session?.status === 'failed' ? t('visitScribe.transcript.regenerate') : t('visitScribe.transcript.generate') }}
          </button>
        </div>

        <div v-else-if="view === 'draft'" class="sc-foot__row">
          <button type="button" class="asa-btn asa-btn--ghost" @click="confirmDiscard = true">{{ t('visitScribe.actions.discard') }}</button>
          <div class="flex-1!" />
          <button type="button" class="asa-btn asa-btn--ghost" :disabled="busy === 'approve' || busy === 'draft' || !!busy" @click="onSaveDraft">
            <v-progress-circular v-if="busy === 'draft'" indeterminate size="16" width="2" color="#5f8feb" />
            <template v-else>{{ t('visitScribe.actions.saveDraft') }}</template>
          </button>
          <button type="button" class="asa-btn asa-btn--primary" :disabled="!!busy || !hasSelection" @click="onApprove">
            <v-progress-circular v-if="busy === 'approve'" indeterminate size="16" width="2" color="#ffffff" />
            <v-icon v-else size="16">mdi-check-all</v-icon>
            {{ t('visitScribe.actions.approve') }}
          </button>
        </div>

        <div v-else-if="view === 'done'" class="sc-foot__row">
          <div class="flex-1!" />
          <button type="button" class="asa-btn asa-btn--primary" @click="closeDialog">{{ t('visitScribe.close') }}</button>
        </div>
      </v-card-actions>
    </v-card>
  </v-dialog>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, reactive, ref, watch } from 'vue'
import {
  SCRIBE_AUDIO_MAX_BYTES,
  resolveScribeError,
  useVisitScribe,
  type ScribeApprovePayload,
  type ScribeConfidence,
  type ScribeDiagnosisDraft,
  type ScribeDiagnosisStatus,
  type ScribeDraft,
  type ScribeSession,
  type ScribeSoapKey,
  type ScribeVitalKey,
  type ScribeVitalsDraft,
  type ScribeVisitOption,
} from '~/composables/useVisitScribe'

interface VisitSnapshot {
  chiefComplaint?: string | null
  historyOfPresentIllness?: string | null
  symptoms?: string | null
  examination?: string | null
  findings?: string | null
  assessment?: string | null
  plan?: string | null
  nextVisitDate?: string | null
}

interface IcdOption {
  code: string
  title: string
  titleFa: string | null
}

type DialogView =
  | 'loading'
  | 'visit-picker'
  | 'consent'
  | 'record'
  | 'preview'
  | 'uploading'
  | 'processing'
  | 'transcript'
  | 'draft'
  | 'done'

type MicState = 'idle' | 'requesting' | 'recording'

const props = defineProps<{
  visitId: string | null
  patientId?: string | null
  patientName?: string
  visitDateLabel?: string
  /** Visits offered by the picker when no `visitId` is preselected (patient record mode). */
  visits?: ScribeVisitOption[]
}>()

const emit = defineEmits<{
  approved: [session: ScribeSession]
  visitCreated: [visit: ScribeVisitOption]
}>()

const isOpen = defineModel<boolean>('isOpen', { default: false })

const MAX_RECORDING_MINUTES = 60
const SOAP_KEYS: ScribeSoapKey[] = [
  'chiefComplaint',
  'historyOfPresentIllness',
  'symptoms',
  'examination',
  'findings',
  'assessment',
  'plan',
]
const VITAL_KEYS: ScribeVitalKey[] = [
  'bloodPressureSystolic',
  'bloodPressureDiastolic',
  'heartRate',
  'respiratoryRate',
  'temperatureCelsius',
  'oxygenSaturation',
  'weightKg',
  'heightCm',
  'painScore',
]
const DIAGNOSIS_STATUSES: ScribeDiagnosisStatus[] = ['confirmed', 'suspected', 'differential', 'historical']
const PREFERRED_MIME_TYPES = [
  'audio/webm;codecs=opus',
  'audio/webm',
  'audio/mp4',
  'audio/ogg;codecs=opus',
  'audio/ogg',
]

const { t, locale } = useI18n()
const { pn } = useLang()
const { $toast } = useNuxtApp()
const { apiFetch } = useApi()
const {
  session,
  busy,
  error: apiError,
  listSessions,
  getSession,
  createSession,
  uploadAudio: uploadScribeAudio,
  retryTranscription: retryScribeTranscription,
  saveTranscript: saveScribeTranscript,
  extractDraft: extractScribeDraft,
  saveDraft: saveScribeDraft,
  approve: approveScribeSession,
  discardSession: discardScribeSession,
  pollSession,
  stopPolling,
} = useVisitScribe()

/* ── Dialog state ── */
const loading = ref(false)
const initializeError = ref<string | null>(null)
const initializedFor = ref<string | null>(null)
const activeSessionId = ref<string | null>(null)
const visitSnapshot = ref<VisitSnapshot | null>(null)
const forceTranscript = ref(false)
const confirmDiscard = ref(false)
const isMobile = ref(false)

/* ── Patient record mode: visit picker ── */
const chosenVisitId = ref<string | null>(null)
const pickerVisitId = ref<string | null>(null)
const createdVisits = ref<ScribeVisitOption[]>([])
const creatingVisit = ref(false)
const pickerError = ref<string | null>(null)

/* ── Consent ── */
const language = ref<'fa' | 'en' | 'auto'>(locale.value === 'en' ? 'en' : 'fa')
const consentRecording = ref(false)
const consentAi = ref(false)

/* ── Recorder ── */
const micState = ref<MicState>('idle')
const micError = ref<string | null>(null)
const elapsedMs = ref(0)
const pendingBlob = ref<Blob | null>(null)
const pendingDurationMs = ref(0)
const previewUrl = ref<string | null>(null)
const uploadError = ref<string | null>(null)

let mediaRecorder: MediaRecorder | null = null
let mediaStream: MediaStream | null = null
let recordedChunks: Blob[] = []
let activeMimeType = ''
let recordStartedAt = 0
let elapsedTimer: ReturnType<typeof setInterval> | null = null
let recordMaxTimer: ReturnType<typeof setTimeout> | null = null
let mobileQuery: MediaQueryList | null = null
let initializeToken = 0

/* ── Transcript ── */
const transcriptInput = ref('')
const syncedTranscript = ref('')
const showOriginal = ref(false)

/* ── Draft ── */
const draftForm = ref<ScribeDraft | null>(null)
const syncedDraftKey = ref('')
const dirty = ref(false)
const expandedTranscript = ref(false)
const confirmEditTranscript = ref(false)
const overwriteExisting = ref(false)

/* ── Per-item confirmation (doctor checks what should be saved) ── */
const selectedSoap = reactive<Record<ScribeSoapKey, boolean>>({
  chiefComplaint: false,
  historyOfPresentIllness: false,
  symptoms: false,
  examination: false,
  findings: false,
  assessment: false,
  plan: false,
})
const selectedVitals = reactive<Record<ScribeVitalKey, boolean>>({
  bloodPressureSystolic: false,
  bloodPressureDiastolic: false,
  heartRate: false,
  respiratoryRate: false,
  temperatureCelsius: false,
  oxygenSaturation: false,
  weightKg: false,
  heightCm: false,
  painScore: false,
})
const selectedDiagnoses = ref<boolean[]>([])
const selectedFollowUp = ref(false)

const vitalInputs = reactive<Record<ScribeVitalKey, string>>({
  bloodPressureSystolic: '',
  bloodPressureDiastolic: '',
  heartRate: '',
  respiratoryRate: '',
  temperatureCelsius: '',
  oxygenSaturation: '',
  weightKg: '',
  heightCm: '',
  painScore: '',
})

/* ── ICD autocomplete ── */
const icdResults = ref<IcdOption[]>([])
const icdLoading = ref(false)
const icdError = ref(false)
let icdTimer: ReturnType<typeof setTimeout> | null = null
let icdToken = 0

/* ── Options & labels ── */
const languageOptions = computed(() => [
  { value: 'fa', title: t('visitScribe.consent.languages.fa') },
  { value: 'en', title: t('visitScribe.consent.languages.en') },
  { value: 'auto', title: t('visitScribe.consent.languages.auto') },
])

const diagnosisStatusOptions = computed(() =>
  DIAGNOSIS_STATUSES.map((value) => ({
    value,
    title: t(`visitScribe.draft.diagnoses.statuses.${value}`),
  })),
)

const vitalFields = computed(() =>
  VITAL_KEYS.map((key) => ({
    key,
    unit: t(`visitScribe.draft.vitals.units.${key}`),
  })),
)

const consentReady = computed(() => consentRecording.value && consentAi.value)

/* ── Target visit (fixed in calendar mode, picked in patient record mode) ── */
const targetVisitId = computed<string | null>(() => props.visitId ?? chosenVisitId.value)

const visitOptions = computed<ScribeVisitOption[]>(() => {
  const merged = new Map<string, ScribeVisitOption>()
  for (const option of [...(props.visits ?? []), ...createdVisits.value]) {
    if (option && option.id && !merged.has(option.id)) merged.set(option.id, option)
  }
  return [...merged.values()]
})

const activeVisitOption = computed<ScribeVisitOption | null>(() =>
  visitOptions.value.find((option) => option.id === targetVisitId.value) ?? null,
)

const headerSubtitle = computed(() => {
  const parts = [props.patientName, props.visitDateLabel || activeVisitOption.value?.label].filter(
    (part): part is string => Boolean(part && part.trim()),
  )
  return parts.length ? parts.join(' · ') : t('visitScribe.subtitle')
})

/* ── Derived view state ── */
const view = computed<DialogView>(() => {
  if (loading.value) return 'loading'
  if (!targetVisitId.value) return 'visit-picker'
  if (isOpen.value && initializedFor.value !== targetVisitId.value) return 'loading'
  const current = session.value
  if (!current) return 'consent'
  if (current.status === 'approved') return 'done'
  if (current.status === 'transcribing' || current.status === 'extracting') return 'processing'
  if (pendingBlob.value) return busy.value === 'upload' ? 'uploading' : 'preview'
  if (
    forceTranscript.value &&
    current.transcript &&
    (current.status === 'transcribed' || current.status === 'extracted' || current.status === 'failed')
  ) {
    return 'transcript'
  }
  if (current.status === 'extracted') return 'draft'
  if (current.status === 'transcribed') return 'transcript'
  if (current.status === 'failed') {
    if (current.error?.stage === 'transcription' || !current.transcript) return 'record'
    return 'transcript'
  }
  return 'record'
})

const stepLabel = computed(() => {
  switch (view.value) {
    case 'visit-picker':
      return t('visitScribe.steps.visit')
    case 'consent':
      return t('visitScribe.steps.consent')
    case 'record':
    case 'preview':
    case 'uploading':
      return t('visitScribe.steps.record')
    case 'processing':
      return t('visitScribe.steps.processing')
    case 'transcript':
      return t('visitScribe.steps.transcript')
    case 'draft':
      return t('visitScribe.steps.draft')
    case 'done':
      return t('visitScribe.steps.done')
    default:
      return ''
  }
})

const canRetryTranscription = computed(() => {
  const current = session.value
  return Boolean(
    current &&
      current.status === 'failed' &&
      current.error?.stage === 'transcription' &&
      current.transcript === null &&
      (current.audio?.hasAudio ?? true),
  )
})

const transcriptChanged = computed(
  () => transcriptInput.value.trim() !== (session.value?.transcript ?? '').trim(),
)

const originalDiffers = computed(() => {
  const original = session.value?.originalTranscript?.trim() ?? ''
  const stored = session.value?.transcript?.trim() ?? ''
  return Boolean(original) && original !== stored
})

const detectedLanguageLabel = computed(() => {
  const code = session.value?.transcription?.detectedLanguage?.toLowerCase() ?? ''
  if (!code) return ''
  if (code.startsWith('fa') || code.startsWith('pe') || code.startsWith('per')) {
    return t('visitScribe.consent.languages.fa')
  }
  if (code.startsWith('en')) return t('visitScribe.consent.languages.en')
  return code
})

const wordCount = computed(() => {
  const text = transcriptInput.value.trim()
  return text ? text.split(/\s+/).length : 0
})

const elapsedLabel = computed(() => formatClock(elapsedMs.value))
const previewDurationLabel = computed(() => formatClock(pendingDurationMs.value))

/* ── Draft derived state ── */
const hasSoapContent = computed(() => {
  const form = draftForm.value
  if (!form) return false
  return SOAP_KEYS.some((key) => form.soap[key]?.text.trim().length > 0)
})

const canApplyVitals = computed(() => {
  const vitals = draftForm.value?.vitals
  return Boolean(vitals && hasVitalMeasurements(vitals))
})

const canApplyDiagnoses = computed(() => (draftForm.value?.diagnoses.length ?? 0) > 0)

const canApplyFollowUp = computed(() => Boolean(draftForm.value?.followUp?.nextVisitDate))

/* ── Confirmation selection (only checked items are saved) ── */
const selectedSoapCount = computed(() => {
  const form = draftForm.value
  if (!form) return 0
  return SOAP_KEYS.filter((key) => selectedSoap[key] && form.soap[key].text.trim().length > 0).length
})

const selectedVitalCount = computed(() => {
  const vitals = draftForm.value?.vitals
  if (!vitals) return 0
  return VITAL_KEYS.filter((key) => selectedVitals[key] && typeof vitals[key] === 'number').length
})

const selectedDiagnosisCount = computed(() => {
  const diagnoses = draftForm.value?.diagnoses ?? []
  return diagnoses.filter((dx, index) => selectedDiagnoses.value[index] && dx.description.trim().length > 0).length
})

const selectedFollowUpCount = computed(() => (selectedFollowUp.value && canApplyFollowUp.value ? 1 : 0))

const selectedItemCount = computed(
  () => selectedSoapCount.value + selectedVitalCount.value + selectedDiagnosisCount.value + selectedFollowUpCount.value,
)
const hasSelection = computed(() => selectedItemCount.value > 0)
const hasSelectedVital = computed(() => selectedVitalCount.value > 0)

/** The section checkboxes act as select-all toggles for their items. */
const applySoap = computed<boolean>({
  get: () => {
    const form = draftForm.value
    if (!form) return false
    const filled = SOAP_KEYS.filter((key) => form.soap[key].text.trim().length > 0)
    return filled.length > 0 && filled.every((key) => selectedSoap[key])
  },
  set: (value) => {
    const form = draftForm.value
    if (!form) return
    for (const key of SOAP_KEYS) {
      selectedSoap[key] = Boolean(value) && form.soap[key].text.trim().length > 0
    }
  },
})

const applyVitals = computed<boolean>({
  get: () => {
    const vitals = draftForm.value?.vitals
    if (!vitals) return false
    const filled = VITAL_KEYS.filter((key) => typeof vitals[key] === 'number')
    return filled.length > 0 && filled.every((key) => selectedVitals[key])
  },
  set: (value) => {
    const vitals = draftForm.value?.vitals
    if (!vitals) return
    for (const key of VITAL_KEYS) {
      selectedVitals[key] = Boolean(value) && typeof vitals[key] === 'number'
    }
  },
})

const applyDiagnoses = computed<boolean>({
  get: () => {
    const diagnoses = draftForm.value?.diagnoses ?? []
    let any = false
    for (let index = 0; index < diagnoses.length; index += 1) {
      if (!diagnoses[index].description.trim()) continue
      any = true
      if (!selectedDiagnoses.value[index]) return false
    }
    return any
  },
  set: (value) => {
    const diagnoses = draftForm.value?.diagnoses ?? []
    selectedDiagnoses.value = diagnoses.map((dx) => Boolean(value) && dx.description.trim().length > 0)
  },
})

const applyFollowUpDate = computed<boolean>({
  get: () => selectedFollowUp.value && canApplyFollowUp.value,
  set: (value) => {
    selectedFollowUp.value = Boolean(value) && canApplyFollowUp.value
  },
})

const conflictFields = computed<string[]>(() => {
  const snapshot = visitSnapshot.value
  const form = draftForm.value
  if (!snapshot || !form) return []
  const existing: Record<ScribeSoapKey, string> = {
    chiefComplaint: (snapshot.chiefComplaint ?? '').trim(),
    historyOfPresentIllness: (snapshot.historyOfPresentIllness ?? '').trim(),
    symptoms: (snapshot.symptoms ?? '').trim(),
    examination: (snapshot.examination ?? '').trim(),
    findings: (snapshot.findings ?? '').trim(),
    assessment: (snapshot.assessment ?? '').trim(),
    plan: (snapshot.plan ?? '').trim(),
  }
  const conflicts: string[] = []
  for (const key of SOAP_KEYS) {
    if (!selectedSoap[key]) continue
    const incoming = form.soap[key]?.text.trim() ?? ''
    if (incoming && existing[key] && existing[key] !== incoming) conflicts.push(key)
  }
  const incomingDate = selectedFollowUp.value ? form.followUp?.nextVisitDate ?? null : null
  const existingDate = snapshot.nextVisitDate ? String(snapshot.nextVisitDate).slice(0, 10) : ''
  if (incomingDate && existingDate && existingDate !== incomingDate) conflicts.push('nextVisitDate')
  return conflicts
})

const followUpDateModel = computed<string | null>({
  get: () => draftForm.value?.followUp?.nextVisitDate ?? null,
  set: (value) => {
    const followUp = draftForm.value?.followUp
    if (!followUp) return
    const next = typeof value === 'string' && value.trim() ? value.trim() : null
    const hadDate = Boolean(followUp.nextVisitDate)
    followUp.nextVisitDate = next
    if (!hadDate && next) selectedFollowUp.value = true
    else if (!next) selectedFollowUp.value = false
    dirty.value = true
  },
})

const bmiPreview = computed<number | null>(() => {
  const vitals = draftForm.value?.vitals
  const weight = vitals?.weightKg
  const height = vitals?.heightCm
  if (typeof weight !== 'number' || typeof height !== 'number' || weight <= 0 || height <= 0) return null
  const meters = height / 100
  const bmi = weight / (meters * meters)
  if (!Number.isFinite(bmi)) return null
  return Math.round(bmi * 10) / 10
})

/* ── Approval summary ── */
const approvalResult = computed(() => session.value?.approval?.result ?? null)

const updatedSoapLabels = computed(() => {
  const updated = approvalResult.value?.visitFieldsUpdated ?? []
  return updated
    .filter((key) => (SOAP_KEYS as string[]).includes(key))
    .map((key) => fieldLabel(key))
})

const skippedLabels = computed(() => (approvalResult.value?.skippedFields ?? []).map((key) => fieldLabel(key)))
const nextVisitApplied = computed(() => Boolean(approvalResult.value?.nextVisitDateUpdated))
const vitalsApplied = computed(() => Boolean(approvalResult.value?.vitalSignId))
const diagnosesCreatedCount = computed(() => approvalResult.value?.diagnosisIds?.length ?? 0)
const hasAppliedChanges = computed(
  () =>
    updatedSoapLabels.value.length > 0 ||
    nextVisitApplied.value ||
    vitalsApplied.value ||
    diagnosesCreatedCount.value > 0,
)

const approvedAtLabel = computed(() => {
  const iso = session.value?.approval?.approvedAt
  if (!iso) return ''
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return ''
  try {
    return new Intl.DateTimeFormat(locale.value === 'fa' ? 'fa-IR' : 'en-US', {
      dateStyle: 'medium',
      timeStyle: 'short',
    }).format(date)
  } catch {
    return date.toLocaleString()
  }
})

/* ── Session → local UI hydration ── */
watch(session, (current) => {
  if (!current) {
    if (activeSessionId.value) {
      activeSessionId.value = null
      resetSessionUi()
    }
    return
  }
  if (current.id !== activeSessionId.value) {
    activeSessionId.value = current.id
    resetSessionUi()
  }

  const stored = current.transcript ?? ''
  if (stored !== syncedTranscript.value) {
    const userUnchanged = transcriptInput.value.trim() === syncedTranscript.value.trim()
    syncedTranscript.value = stored
    if (userUnchanged) transcriptInput.value = stored
  }

  if (current.status === 'extracted' && current.draft) {
    const key = `${current.id}:${current.extraction?.extractedAt ?? ''}`
    if (key !== syncedDraftKey.value) {
      syncedDraftKey.value = key
      draftForm.value = cloneDraft(current.draft)
      hydrateVitalInputs(draftForm.value.vitals)
      syncSelectionFromDraft(draftForm.value)
      dirty.value = false
      overwriteExisting.value = false
      expandedTranscript.value = false
      confirmEditTranscript.value = false
    }
  }
})

watch(isOpen, (open) => {
  if (open) {
    pickerError.value = null
    if (targetVisitId.value) void initialize()
    else syncPickerSelection()
  } else {
    initializeToken += 1
    loading.value = false
    stopPolling()
    confirmDiscard.value = false
    confirmEditTranscript.value = false
    if (!props.visitId) {
      chosenVisitId.value = null
      pickerVisitId.value = null
      initializedFor.value = null
      activeSessionId.value = null
      session.value = null
      visitSnapshot.value = null
      resetSessionUi()
      consentRecording.value = false
      consentAi.value = false
    }
  }
})

watch(targetVisitId, (visitId) => {
  if (!isOpen.value) return
  stopPolling()
  session.value = null
  activeSessionId.value = null
  visitSnapshot.value = null
  pickerError.value = null
  resetSessionUi()
  if (visitId) void initialize()
})

watch(
  () => props.patientId,
  () => {
    chosenVisitId.value = null
    pickerVisitId.value = null
    createdVisits.value = []
    pickerError.value = null
    if (isOpen.value && !props.visitId) syncPickerSelection()
  },
)

watch(visitOptions, () => {
  if (isOpen.value && !targetVisitId.value) syncPickerSelection()
})

/* ── Pure helpers ── */
function toLatinDigits(value: string): string {
  return value.replace(/[\u06F0-\u06F9\u0660-\u0669]/g, (ch) => {
    const code = ch.charCodeAt(0)
    if (code >= 0x06f0 && code <= 0x06f9) return String(code - 0x06f0)
    return String(code - 0x0660)
  })
}

function parseLocalizedNumber(raw: string | null | undefined): number | null {
  if (raw === null || raw === undefined) return null
  const normalized = toLatinDigits(String(raw))
    .replace(/\u066B/g, '.')
    .replace(/,/g, '.')
    .trim()
  if (!normalized || !/^-?\d+(\.\d+)?$/.test(normalized)) return null
  const parsed = Number(normalized)
  return Number.isFinite(parsed) ? parsed : null
}

function formatClock(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000))
  const minutes = Math.floor(total / 60)
  const seconds = total % 60
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`
}

function formatBytes(bytes: number | undefined | null): string {
  if (!bytes || bytes <= 0) return '0 KB'
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

function cloneDraft(draft: ScribeDraft): ScribeDraft {
  return JSON.parse(JSON.stringify(draft)) as ScribeDraft
}

function hydrateVitalInputs(vitals: ScribeVitalsDraft | null | undefined) {
  for (const key of VITAL_KEYS) {
    const value = vitals ? vitals[key] : null
    vitalInputs[key] = value === null || value === undefined ? '' : String(value)
  }
}

function hasVitalMeasurements(vitals: ScribeVitalsDraft): boolean {
  return VITAL_KEYS.some((key) => {
    const value = vitals[key]
    return typeof value === 'number' && Number.isFinite(value)
  })
}

function fieldLabel(key: string): string {
  return t(`visitScribe.fields.${key}`)
}

function confidenceClass(confidence: ScribeConfidence): string {
  if (confidence === 'high') return 'asa-pill--green'
  if (confidence === 'low') return 'asa-pill--rose'
  return 'asa-pill--amber'
}

function validateDraftForSubmit(form: ScribeDraft): boolean {
  for (const diagnosis of form.diagnoses) {
    if (!diagnosis.description.trim()) return false
  }
  return true
}

function prepareDraftPayload(form: ScribeDraft): ScribeDraft {
  const payload = cloneDraft(form)
  for (const key of SOAP_KEYS) {
    payload.soap[key].text = payload.soap[key].text.trim()
  }
  payload.diagnoses = payload.diagnoses.map((diagnosis) => ({
    ...diagnosis,
    description: diagnosis.description.trim(),
    icdCode: diagnosis.icdCode ? diagnosis.icdCode.trim().toUpperCase() : null,
    notes: diagnosis.notes && diagnosis.notes.trim() ? diagnosis.notes.trim() : null,
  }))
  if (payload.vitals) {
    payload.vitals.notes = payload.vitals.notes && payload.vitals.notes.trim() ? payload.vitals.notes.trim() : null
  }
  if (payload.followUp) {
    payload.followUp.instructions =
      payload.followUp.instructions && payload.followUp.instructions.trim()
        ? payload.followUp.instructions.trim()
        : null
  }
  return payload
}

function syncSelectionFromDraft(draft: ScribeDraft | null) {
  for (const key of SOAP_KEYS) {
    selectedSoap[key] = Boolean(draft?.soap[key]?.text.trim())
  }
  for (const key of VITAL_KEYS) {
    selectedVitals[key] = typeof draft?.vitals?.[key] === 'number'
  }
  selectedDiagnoses.value = draft
    ? draft.diagnoses.map((diagnosis) => diagnosis.description.trim().length > 0)
    : []
  selectedFollowUp.value = Boolean(draft?.followUp?.nextVisitDate)
}

function resetSessionUi() {
  draftForm.value = null
  syncedDraftKey.value = ''
  dirty.value = false
  expandedTranscript.value = false
  confirmEditTranscript.value = false
  forceTranscript.value = false
  confirmDiscard.value = false
  showOriginal.value = false
  transcriptInput.value = ''
  syncedTranscript.value = ''
  uploadError.value = null
  micError.value = null
  overwriteExisting.value = false
  syncSelectionFromDraft(null)
  hydrateVitalInputs(null)
  icdResults.value = []
  icdError.value = false
  cancelIcdSearch()
  clearPendingRecording()
}

/* ── Patient record mode: visit picker ── */
function syncPickerSelection() {
  const options = visitOptions.value
  if (!pickerVisitId.value || !options.some((option) => option.id === pickerVisitId.value)) {
    pickerVisitId.value = options[0]?.id ?? null
  }
}

function chooseVisit() {
  const visitId = pickerVisitId.value
  if (!visitId) return
  pickerError.value = null
  if (chosenVisitId.value === visitId) {
    if (initializedFor.value !== visitId) void initialize()
    return
  }
  chosenVisitId.value = visitId
}

async function createVisitForScribe() {
  const patientId = props.patientId
  if (!patientId || creatingVisit.value) return
  creatingVisit.value = true
  pickerError.value = null
  try {
    const res = await apiFetch<{
      success?: boolean
      visit?: { id?: string; visitType?: string | null }
    }>('/api/visits', {
      method: 'POST',
      body: {
        patientId,
        visitDate: new Date().toISOString(),
        visitType: t('visitScribe.visitPicker.defaultVisitType'),
      },
    })
    const visit = res?.visit
    if (!res?.success || !visit?.id) throw new Error('visit_create_failed')
    let label = ''
    try {
      label = new Intl.DateTimeFormat(locale.value === 'fa' ? 'fa-IR' : 'en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      }).format(new Date())
    } catch {
      label = t('visitScribe.visitPicker.defaultVisitType')
    }
    const option: ScribeVisitOption = {
      id: visit.id,
      label,
      type: visit.visitType || t('visitScribe.visitPicker.defaultVisitType'),
    }
    createdVisits.value = [option, ...createdVisits.value]
    pickerVisitId.value = option.id
    pickerError.value = null
    emit('visitCreated', option)
    chosenVisitId.value = option.id
  } catch (err) {
    pickerError.value = resolveScribeError(err, t('visitScribe.visitPicker.createFailed'))
  } finally {
    creatingVisit.value = false
  }
}

/* ── Recorder ── */
function clearElapsedTimers() {
  if (elapsedTimer) {
    clearInterval(elapsedTimer)
    elapsedTimer = null
  }
  if (recordMaxTimer) {
    clearTimeout(recordMaxTimer)
    recordMaxTimer = null
  }
}

function releaseStream() {
  if (mediaStream) {
    for (const track of mediaStream.getTracks()) track.stop()
    mediaStream = null
  }
}

function clearPendingRecording() {
  pendingBlob.value = null
  pendingDurationMs.value = 0
  if (previewUrl.value) {
    URL.revokeObjectURL(previewUrl.value)
    previewUrl.value = null
  }
}

async function startRecording() {
  micError.value = null
  if (micState.value !== 'idle') return
  if (typeof window === 'undefined' || !navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
    micError.value = t('visitScribe.recorder.unsupported')
    return
  }

  micState.value = 'requesting'
  let stream: MediaStream
  try {
    stream = await navigator.mediaDevices.getUserMedia({
      audio: { echoCancellation: true, noiseSuppression: true, channelCount: 1 },
    })
  } catch (err) {
    micState.value = 'idle'
    const name = (err as { name?: string } | null)?.name ?? ''
    if (name === 'NotAllowedError' || name === 'SecurityError' || name === 'PermissionDeniedError') {
      micError.value = t('visitScribe.recorder.permissionDenied')
    } else if (name === 'NotFoundError' || name === 'DevicesNotFoundError' || name === 'OverconstrainedError') {
      micError.value = t('visitScribe.recorder.noMicrophone')
    } else {
      micError.value = t('visitScribe.recorder.startFailed')
    }
    return
  }

  mediaStream = stream
  try {
    const preferred = PREFERRED_MIME_TYPES.find((mime) => MediaRecorder.isTypeSupported(mime)) ?? ''
    let recorder: MediaRecorder
    if (preferred) {
      recorder = new MediaRecorder(stream, { mimeType: preferred, audioBitsPerSecond: 32000 })
    } else {
      recorder = new MediaRecorder(stream)
    }
    activeMimeType = recorder.mimeType || preferred || 'audio/webm'
    mediaRecorder = recorder
    recordedChunks = []

    recorder.ondataavailable = (event: BlobEvent) => {
      if (event.data && event.data.size > 0) recordedChunks.push(event.data)
    }
    recorder.onerror = () => {
      clearElapsedTimers()
      releaseStream()
      mediaRecorder = null
      recordedChunks = []
      micState.value = 'idle'
      micError.value = t('visitScribe.recorder.recorderFailed')
    }
    recorder.onstop = finalizeRecording

    recordStartedAt = Date.now()
    elapsedMs.value = 0
    elapsedTimer = setInterval(() => {
      elapsedMs.value = Date.now() - recordStartedAt
    }, 250)
    recordMaxTimer = setTimeout(() => {
      stopRecording()
    }, MAX_RECORDING_MINUTES * 60 * 1000)
    recorder.start(1000)
    micState.value = 'recording'
  } catch {
    mediaRecorder = null
    releaseStream()
    micState.value = 'idle'
    micError.value = t('visitScribe.recorder.startFailed')
  }
}

function stopRecording() {
  clearElapsedTimers()
  const recorder = mediaRecorder
  if (recorder && recorder.state !== 'inactive') {
    try {
      recorder.stop()
    } catch {
      micState.value = 'idle'
      releaseStream()
    }
    return
  }
  micState.value = 'idle'
  releaseStream()
}

function finalizeRecording() {
  clearElapsedTimers()
  const durationMs = Math.max(0, Date.now() - recordStartedAt)
  const type = activeMimeType || 'audio/webm'
  const blob = new Blob(recordedChunks, { type })
  recordedChunks = []
  mediaRecorder = null
  releaseStream()
  micState.value = 'idle'

  if (blob.size === 0) {
    micError.value = t('visitScribe.recorder.emptyRecording')
    return
  }
  if (blob.size > SCRIBE_AUDIO_MAX_BYTES) {
    micError.value = t('visitScribe.recorder.tooLarge')
    return
  }
  clearPendingRecording()
  pendingBlob.value = blob
  pendingDurationMs.value = durationMs > 0 ? durationMs : 1000
  previewUrl.value = URL.createObjectURL(blob)
}

function abortRecording() {
  clearElapsedTimers()
  if (mediaRecorder) {
    try {
      mediaRecorder.onstop = null
      if (mediaRecorder.state !== 'inactive') mediaRecorder.stop()
    } catch {
      /* ignore */
    }
    mediaRecorder = null
  }
  recordedChunks = []
  releaseStream()
  micState.value = 'idle'
}

function discardPendingRecording() {
  uploadError.value = null
  clearPendingRecording()
}

/* ── Session lifecycle ── */
async function initialize() {
  const visitId = targetVisitId.value
  if (!visitId) return
  const token = ++initializeToken
  loading.value = true
  initializeError.value = null
  uploadError.value = null
  confirmDiscard.value = false
  confirmEditTranscript.value = false
  forceTranscript.value = false
  try {
    const [sessions, visitResponse] = await Promise.all([
      listSessions(visitId),
      apiFetch<{ success?: boolean; data?: VisitSnapshot }>(
        `/api/visits/${encodeURIComponent(visitId)}`,
      ).catch(() => null),
    ])
    if (token !== initializeToken) return
    visitSnapshot.value = visitResponse?.data ?? null
    const existing = sessions.find((item) => item.status !== 'discarded') ?? null
    initializedFor.value = visitId
    session.value = existing
    if (existing && (existing.status === 'transcribing' || existing.status === 'extracting')) {
      pollSession(visitId, existing.id)
    }
  } catch (err) {
    if (token !== initializeToken) return
    initializeError.value = resolveScribeError(err, t('visitScribe.errors.loadFailed'))
  } finally {
    if (token === initializeToken) loading.value = false
  }
}

function retryInitialize() {
  void initialize()
}

async function confirmConsent() {
  const visitId = targetVisitId.value
  if (!visitId || !consentReady.value) return
  initializeError.value = null
  try {
    const created = await createSession(visitId, language.value)
    initializedFor.value = visitId
    session.value = created
  } catch (err) {
    initializeError.value = resolveScribeError(err, t('visitScribe.errors.requestFailed'))
  }
}

async function uploadRecording() {
  const visitId = targetVisitId.value
  const current = session.value
  const blob = pendingBlob.value
  if (!visitId || !current || !blob) return
  uploadError.value = null
  if (blob.size > SCRIBE_AUDIO_MAX_BYTES) {
    uploadError.value = t('visitScribe.recorder.tooLarge')
    return
  }
  try {
    const updated = await uploadScribeAudio(visitId, current.id, blob, pendingDurationMs.value)
    if (updated.status === 'transcribing' || updated.status === 'extracting') {
      pollSession(visitId, current.id)
    }
  } catch (err) {
    uploadError.value = resolveScribeError(err, t('visitScribe.errors.requestFailed'))
  }
}

async function retryTranscription() {
  const visitId = targetVisitId.value
  const current = session.value
  if (!visitId || !current) return
  try {
    const updated = await retryScribeTranscription(visitId, current.id)
    if (updated.status === 'transcribing' || updated.status === 'extracting') {
      pollSession(visitId, current.id)
    }
  } catch (err) {
    $toast.error(resolveScribeError(err, t('visitScribe.errors.requestFailed')))
  }
}

async function recheckProcessing() {
  const visitId = targetVisitId.value
  const current = session.value
  if (!visitId || !current) return
  apiError.value = null
  try {
    const fresh = await getSession(visitId, current.id)
    if (fresh.status === 'transcribing' || fresh.status === 'extracting') {
      pollSession(visitId, fresh.id)
    }
  } catch (err) {
    $toast.error(resolveScribeError(err, t('visitScribe.errors.loadFailed')))
  }
}

async function saveTranscriptEdits(showToast = true) {
  const visitId = targetVisitId.value
  const current = session.value
  if (!visitId || !current) return null
  const text = transcriptInput.value.trim()
  if (!text) {
    $toast.error(t('visitScribe.transcript.emptyError'))
    return null
  }
  try {
    const updated = await saveScribeTranscript(visitId, current.id, text)
    syncedTranscript.value = updated.transcript ?? text
    transcriptInput.value = syncedTranscript.value
    if (showToast) $toast.success(t('visitScribe.toasts.transcriptSaved'))
    return updated
  } catch (err) {
    $toast.error(resolveScribeError(err, t('visitScribe.errors.requestFailed')))
    return null
  }
}

async function generateDraft() {
  const visitId = targetVisitId.value
  const current = session.value
  if (!visitId || !current) return
  const text = transcriptInput.value.trim()
  if (!text) {
    $toast.error(t('visitScribe.transcript.emptyError'))
    return
  }
  try {
    const override = transcriptChanged.value ? text : undefined
    const updated = await extractScribeDraft(visitId, current.id, override)
    if (override !== undefined) {
      syncedTranscript.value = updated.transcript ?? text
      transcriptInput.value = syncedTranscript.value
    }
    forceTranscript.value = false
    if (updated.status === 'transcribing' || updated.status === 'extracting') {
      pollSession(visitId, current.id)
    }
  } catch (err) {
    $toast.error(resolveScribeError(err, t('visitScribe.errors.requestFailed')))
  }
}

function backToTranscript() {
  confirmEditTranscript.value = false
  forceTranscript.value = true
}

async function onSaveDraft() {
  const visitId = targetVisitId.value
  const current = session.value
  const form = draftForm.value
  if (!visitId || !current || !form) return
  if (!validateDraftForSubmit(form)) {
    $toast.error(t('visitScribe.actions.validationDescription'))
    return
  }
  try {
    const updated = await saveScribeDraft(visitId, current.id, prepareDraftPayload(form))
    if (updated.draft) {
      draftForm.value = cloneDraft(updated.draft)
      hydrateVitalInputs(draftForm.value.vitals)
      if (selectedDiagnoses.value.length !== draftForm.value.diagnoses.length) {
        selectedDiagnoses.value = draftForm.value.diagnoses.map(
          (diagnosis, index) => selectedDiagnoses.value[index] ?? diagnosis.description.trim().length > 0,
        )
      }
    }
    dirty.value = false
    $toast.success(t('visitScribe.toasts.draftSaved'))
  } catch (err) {
    $toast.error(resolveScribeError(err, t('visitScribe.errors.requestFailed')))
  }
}

/** Only the checked diagnoses must have a description before approval. */
function validateSelectedDraft(form: ScribeDraft): boolean {
  for (let index = 0; index < form.diagnoses.length; index += 1) {
    if (!selectedDiagnoses.value[index]) continue
    if (!form.diagnoses[index].description.trim()) return false
  }
  return true
}

/** Keeps only the doctor-confirmed items in the payload sent for approval. */
function buildApprovalDraft(form: ScribeDraft): ScribeDraft {
  const payload = prepareDraftPayload(form)
  for (const key of SOAP_KEYS) {
    if (!selectedSoap[key]) payload.soap[key].text = ''
  }
  if (payload.vitals) {
    for (const key of VITAL_KEYS) {
      if (!selectedVitals[key]) payload.vitals[key] = null
    }
    const hasSelectedMeasurement = VITAL_KEYS.some((key) => payload.vitals?.[key] !== null)
    if (!hasSelectedMeasurement) payload.vitals = null
  }
  payload.diagnoses = payload.diagnoses.filter((_, index) => selectedDiagnoses.value[index])
  if (!selectedFollowUp.value || !payload.followUp?.nextVisitDate) {
    payload.followUp = null
  }
  return payload
}

async function onApprove() {
  const visitId = targetVisitId.value
  const current = session.value
  const form = draftForm.value
  if (!visitId || !current || !form) return
  if (!hasSelection.value) {
    $toast.error(t('visitScribe.actions.validationSelection'))
    return
  }
  if (!validateSelectedDraft(form)) {
    $toast.error(t('visitScribe.actions.validationDescription'))
    return
  }
  const payload: ScribeApprovePayload = {
    draft: buildApprovalDraft(form),
    applySoap: selectedSoapCount.value > 0,
    applyVitals: selectedVitalCount.value > 0,
    applyDiagnoses: selectedDiagnosisCount.value > 0,
    applyFollowUpDate: applyFollowUpDate.value,
    overwriteExistingFields: overwriteExisting.value,
  }
  try {
    const result = await approveScribeSession(visitId, current.id, payload)
    dirty.value = false
    $toast.success(
      result.alreadyApproved ? t('visitScribe.toasts.alreadyApproved') : t('visitScribe.toasts.approved'),
    )
    emit('approved', result.session)
  } catch (err) {
    $toast.error(resolveScribeError(err, t('visitScribe.errors.requestFailed')))
  }
}

async function discardSession() {
  const visitId = targetVisitId.value
  const current = session.value
  if (!visitId || !current) return
  try {
    await discardScribeSession(visitId, current.id)
    stopPolling()
    session.value = null
    activeSessionId.value = null
    resetSessionUi()
    consentRecording.value = false
    consentAi.value = false
    confirmDiscard.value = false
    $toast.info(t('visitScribe.toasts.discarded'))
  } catch (err) {
    confirmDiscard.value = false
    $toast.error(resolveScribeError(err, t('visitScribe.errors.requestFailed')))
  }
}

function closeDialog() {
  if (busy.value === 'upload' || busy.value === 'create' || busy.value === 'discard') return
  if (creatingVisit.value) return
  if (micState.value === 'requesting') return
  if (micState.value === 'recording') {
    stopRecording()
    return
  }
  stopPolling()
  confirmDiscard.value = false
  confirmEditTranscript.value = false
  isOpen.value = false
}

function onDialogModel(value: boolean) {
  if (value) return
  closeDialog()
}

/* ── Draft mutators ── */
function setSoapText(key: ScribeSoapKey, value: string | null) {
  const field = draftForm.value?.soap[key]
  if (!field) return
  const wasEmpty = field.text.trim().length === 0
  field.text = value ?? ''
  if (wasEmpty && field.text.trim().length > 0) selectedSoap[key] = true
  else if (field.text.trim().length === 0) selectedSoap[key] = false
  dirty.value = true
}

function setVital(key: ScribeVitalKey, value: string | null) {
  const vitals = draftForm.value?.vitals
  if (!vitals) return
  const raw = value ?? ''
  vitalInputs[key] = raw
  const previous = vitals[key]
  const parsed = parseLocalizedNumber(raw)
  vitals[key] = parsed
  if (parsed === null) selectedVitals[key] = false
  else if (previous === null) selectedVitals[key] = true
  dirty.value = true
}

function setVitalsNotes(value: string | null) {
  const vitals = draftForm.value?.vitals
  if (!vitals) return
  vitals.notes = value && value.length ? value : null
  dirty.value = true
}

function addVitals() {
  if (!draftForm.value) return
  draftForm.value.vitals = {
    bloodPressureSystolic: null,
    bloodPressureDiastolic: null,
    heartRate: null,
    respiratoryRate: null,
    temperatureCelsius: null,
    oxygenSaturation: null,
    weightKg: null,
    heightCm: null,
    painScore: null,
    notes: null,
    confidence: 'high',
    source: 'inferred',
  }
  hydrateVitalInputs(draftForm.value.vitals)
  for (const key of VITAL_KEYS) selectedVitals[key] = false
  dirty.value = true
}

function removeVitals() {
  if (!draftForm.value) return
  draftForm.value.vitals = null
  hydrateVitalInputs(null)
  for (const key of VITAL_KEYS) selectedVitals[key] = false
  dirty.value = true
}

function addDiagnosis() {
  if (!draftForm.value || draftForm.value.diagnoses.length >= 20) return
  draftForm.value.diagnoses.push({
    description: '',
    icdCode: null,
    icdTitle: null,
    icdTitleFa: null,
    clinicalStatus: 'suspected',
    notes: null,
    confidence: 'high',
    source: 'inferred',
  })
  selectedDiagnoses.value.push(true)
  dirty.value = true
}

function removeDiagnosis(index: number) {
  if (!draftForm.value) return
  draftForm.value.diagnoses.splice(index, 1)
  selectedDiagnoses.value.splice(index, 1)
  dirty.value = true
}

function setDiagnosisDescription(diagnosis: ScribeDiagnosisDraft, value: string | null) {
  diagnosis.description = value ?? ''
  dirty.value = true
}

function setDiagnosisStatus(diagnosis: ScribeDiagnosisDraft, value: ScribeDiagnosisStatus | null) {
  diagnosis.clinicalStatus = value ?? 'suspected'
  dirty.value = true
}

function setDiagnosisNotes(diagnosis: ScribeDiagnosisDraft, value: string | null) {
  diagnosis.notes = value && value.length ? value : null
  dirty.value = true
}

function addFollowUp() {
  if (!draftForm.value) return
  draftForm.value.followUp = {
    nextVisitDate: null,
    instructions: null,
    confidence: 'high',
    source: 'inferred',
  }
  selectedFollowUp.value = false
  dirty.value = true
}

function removeFollowUp() {
  if (!draftForm.value) return
  draftForm.value.followUp = null
  selectedFollowUp.value = false
  dirty.value = true
}

function setFollowUpInstructions(value: string | null) {
  const followUp = draftForm.value?.followUp
  if (!followUp) return
  followUp.instructions = value && value.length ? value : null
  dirty.value = true
}

/* ── ICD catalogue autocomplete ── */
function cancelIcdSearch() {
  icdToken += 1
  if (icdTimer) {
    clearTimeout(icdTimer)
    icdTimer = null
  }
  icdLoading.value = false
}

function onIcdSearch(query: string | null) {
  const q = (query ?? '').trim()
  icdToken += 1
  const token = icdToken
  if (icdTimer) {
    clearTimeout(icdTimer)
    icdTimer = null
  }
  if (!q) {
    icdResults.value = []
    icdLoading.value = false
    icdError.value = false
    return
  }
  icdLoading.value = true
  icdError.value = false
  icdTimer = setTimeout(async () => {
    try {
      const response = await apiFetch<{
        success?: boolean
        data?: Array<{ code: string; title: string; titleFa?: string | null }>
      }>(`/api/diagnoses/icd?q=${encodeURIComponent(q)}&limit=20`)
      if (token !== icdToken) return
      icdResults.value = (response?.data ?? [])
        .filter((item) => Boolean(item?.code && item?.title))
        .map((item) => ({ code: item.code, title: item.title, titleFa: item.titleFa ?? null }))
    } catch {
      if (token !== icdToken) return
      icdResults.value = []
      icdError.value = true
    } finally {
      if (token === icdToken) icdLoading.value = false
    }
  }, 300)
}

function icdItemsFor(diagnosis: ScribeDiagnosisDraft): IcdOption[] {
  const items = [...icdResults.value]
  if (diagnosis.icdCode && !items.some((item) => item.code === diagnosis.icdCode)) {
    items.unshift({
      code: diagnosis.icdCode,
      title: diagnosis.icdTitle || diagnosis.icdCode,
      titleFa: diagnosis.icdTitleFa ?? null,
    })
  }
  return items
}

function icdOptionLabel(item: unknown): string {
  if (typeof item === 'string') {
    const found = icdResults.value.find((option) => option.code === item)
    if (!found) return item
    return formatIcdOption(found)
  }
  if (item && typeof item === 'object') {
    return formatIcdOption(item as IcdOption)
  }
  return ''
}

function formatIcdOption(option: IcdOption): string {
  const title = locale.value === 'fa' ? option.titleFa || option.title : option.title
  return option.code ? `${option.code} — ${title}` : title
}

function onIcdPick(diagnosis: ScribeDiagnosisDraft, value: string | null | undefined) {
  const code = typeof value === 'string' && value.trim() ? value.trim().toUpperCase() : null
  diagnosis.icdCode = code
  const picked = code ? icdResults.value.find((item) => item.code.toUpperCase() === code) : undefined
  diagnosis.icdTitle = picked?.title ?? null
  diagnosis.icdTitleFa = picked?.titleFa ?? null
  dirty.value = true
}

/* ── Viewport & cleanup ── */
function updateIsMobile() {
  isMobile.value = mobileQuery?.matches ?? false
}

onMounted(() => {
  if (typeof window === 'undefined' || !window.matchMedia) return
  mobileQuery = window.matchMedia('(max-width: 640px)')
  updateIsMobile()
  mobileQuery.addEventListener('change', updateIsMobile)
})

onBeforeUnmount(() => {
  initializeToken += 1
  stopPolling()
  abortRecording()
  clearPendingRecording()
  cancelIcdSearch()
  if (mobileQuery) mobileQuery.removeEventListener('change', updateIsMobile)
})
</script>

<style scoped>
.sc-card {
  max-height: 92vh;
  border-radius: 1.25rem;
  overflow: hidden;
}

.sc-step-pill {
  display: inline-flex;
  align-items: center;
  padding: 0.2rem 0.625rem;
  border-radius: 9999px;
  font-size: 0.6875rem;
  font-weight: 600;
  background: color-mix(in srgb, var(--asa-accent) 12%, transparent);
  color: var(--asa-accent-deep);
  white-space: nowrap;
}

.dark .sc-step-pill {
  color: var(--asa-accent);
}

.sc-x {
  display: grid;
  place-items: center;
  width: 32px;
  height: 32px;
  flex-shrink: 0;
  border: none;
  border-radius: 9999px;
  background: transparent;
  color: var(--asa-label-2);
  cursor: pointer;
  transition: background-color 150ms var(--ease-default), color 150ms var(--ease-default);
}

.sc-x:hover {
  background: color-mix(in srgb, var(--asa-label) 8%, transparent);
  color: var(--asa-label);
}

.sc-x:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}

.sc-x--sm {
  width: 26px;
  height: 26px;
}

.sc-stack {
  display: flex;
  flex-direction: column;
  gap: 0.875rem;
}

.sc-hint {
  margin: 0;
  font-size: 0.75rem;
  line-height: 1.75;
  color: var(--asa-label-2);
}

.sc-hint-row {
  display: flex;
  align-items: flex-start;
  gap: 0.375rem;
  margin: 0;
  font-size: 0.75rem;
  line-height: 1.75;
  color: var(--asa-label-2);
}

.sc-hint-row .v-icon {
  margin-top: 2px;
  flex-shrink: 0;
  color: var(--asa-accent);
}

.sc-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 0.625rem;
  min-height: 220px;
  padding: 1.5rem 0.75rem;
  text-align: center;
}

.sc-state__title {
  margin: 0;
  font-size: 0.9375rem;
  font-weight: 700;
  color: var(--asa-label);
}

.sc-state__text {
  margin: 0;
  font-size: 0.8125rem;
  line-height: 1.75;
  color: var(--asa-label-2);
}

.sc-state__hint {
  max-width: 36ch;
}

.sc-alert {
  display: flex;
  align-items: flex-start;
  gap: 0.5rem;
  padding: 0.625rem 0.75rem;
  border-radius: 0.875rem;
  border: 1px solid transparent;
  font-size: 0.8125rem;
}

.sc-alert .v-icon {
  flex-shrink: 0;
  margin-top: 1px;
}

.sc-alert--rose {
  background: var(--asa-rose-soft);
  border-color: color-mix(in srgb, var(--asa-rose) 30%, transparent);
  color: var(--asa-rose);
}

.sc-alert--amber {
  background: var(--asa-amber-soft);
  border-color: color-mix(in srgb, var(--asa-amber) 30%, transparent);
  color: var(--asa-amber);
}

.sc-alert__title {
  margin: 0 0 0.125rem;
  font-size: 0.8125rem;
  font-weight: 700;
}

.sc-alert__text {
  margin: 0;
  font-size: 0.8125rem;
  line-height: 1.75;
  color: var(--asa-label);
}

.sc-consent-hero {
  display: flex;
  align-items: flex-start;
  gap: 0.75rem;
}

.sc-consent-hero__title {
  margin: 0 0 0.25rem;
  font-size: 0.9375rem;
  font-weight: 700;
  color: var(--asa-label);
}

.sc-panel {
  padding: 0.75rem 0.875rem;
  border: 1px solid var(--asa-sep);
  border-radius: 1rem;
  background: color-mix(in srgb, var(--asa-label) 4%, transparent);
}

.sc-panel__title {
  display: flex;
  align-items: center;
  gap: 0.375rem;
  margin: 0 0 0.25rem;
  font-size: 0.8125rem;
  font-weight: 700;
  color: var(--asa-label);
}

.sc-panel__title .v-icon {
  color: var(--asa-accent);
}

.sc-consent-checks,
.sc-checks {
  display: flex;
  flex-direction: column;
  gap: 0.125rem;
  padding: 0.375rem 0.5rem;
  border: 1px solid var(--asa-sep);
  border-radius: 0.875rem;
  background: color-mix(in srgb, var(--asa-label) 3%, transparent);
}

.sc-consent-checks :deep(.v-label),
.sc-checks :deep(.v-label) {
  font-size: 0.8125rem;
  line-height: 1.7;
  color: var(--asa-label);
  opacity: 1;
  white-space: normal;
}

.sc-divider-label {
  font-size: 0.6875rem;
  font-weight: 600;
  color: var(--asa-label-3);
  text-align: center;
}

.sc-record {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.5rem;
  padding: 1.25rem 0.75rem;
  border: 1px dashed color-mix(in srgb, var(--asa-accent) 34%, transparent);
  border-radius: 1rem;
  background: color-mix(in srgb, var(--asa-accent) 5%, transparent);
  text-align: center;
}

.sc-record__live {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.sc-record__dot {
  width: 10px;
  height: 10px;
  border-radius: 9999px;
  background: var(--asa-rose);
  animation: sc-pulse 1.4s ease-in-out infinite;
}

@keyframes sc-pulse {
  0%, 100% {
    box-shadow: 0 0 0 0 color-mix(in srgb, var(--asa-rose) 55%, transparent);
  }
  50% {
    box-shadow: 0 0 0 7px transparent;
  }
}

.sc-record__timer {
  font-size: 1.5rem;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
  color: var(--asa-label);
}

.sc-record__status {
  margin: 0;
  font-size: 0.8125rem;
  font-weight: 600;
  color: var(--asa-label);
}

.sc-mic {
  display: grid;
  place-items: center;
  width: 76px;
  height: 76px;
  border-radius: 9999px;
  border: 1px solid color-mix(in srgb, var(--asa-accent) 32%, transparent);
  background: color-mix(in srgb, var(--asa-accent) 13%, transparent);
  color: var(--asa-accent);
  cursor: pointer;
  transition: transform 150ms var(--ease-default), background-color 150ms var(--ease-default);
}

.sc-mic:hover:not(:disabled) {
  transform: scale(1.04);
  background: color-mix(in srgb, var(--asa-accent) 20%, transparent);
}

.sc-mic:disabled {
  opacity: 0.65;
  cursor: wait;
}

.sc-audio {
  width: 100%;
  margin-top: 0.375rem;
}

.sc-meta {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.375rem;
  margin-top: 0.375rem;
}

.sc-section {
  display: flex;
  flex-direction: column;
  gap: 0.625rem;
  padding-top: 1rem;
  border-top: 1px solid var(--asa-sep);
}

.sc-section__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 0.5rem;
}

.sc-section__title {
  display: flex;
  align-items: center;
  gap: 0.375rem;
  margin: 0;
  font-size: 0.875rem;
  font-weight: 700;
  color: var(--asa-label);
}

.sc-section__title .v-icon {
  color: var(--asa-accent);
}

.sc-label-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 0.5rem;
}

.sc-chips {
  display: inline-flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.375rem;
}

/* Per-item confirmation checkboxes */
.sc-pick {
  display: inline-flex;
  align-items: center;
  gap: 0.45rem;
  min-width: 0;
  cursor: pointer;
  user-select: none;
}

.sc-check {
  width: 1.05rem;
  height: 1.05rem;
  margin: 0;
  flex-shrink: 0;
  accent-color: var(--asa-accent, #5f8feb);
  cursor: pointer;
}

.sc-check:disabled {
  cursor: not-allowed;
  opacity: 0.45;
}

.sc-field-off {
  opacity: 0.5;
  transition: opacity 150ms var(--ease-default);
}

.sc-selection {
  display: flex;
  flex-direction: column;
  gap: 0.375rem;
  padding: 0.625rem 0.75rem;
  border: 1px solid color-mix(in srgb, var(--asa-accent) 26%, transparent);
  border-radius: 0.875rem;
  background: color-mix(in srgb, var(--asa-accent) 6%, transparent);
}

/* Visit picker (patient record mode) */
.sc-visit-list {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.sc-visit {
  display: flex;
  align-items: center;
  gap: 0.625rem;
  padding: 0.7rem 0.875rem;
  border: 1px solid var(--asa-sep);
  border-radius: 0.875rem;
  background: color-mix(in srgb, var(--asa-label) 3%, transparent);
  cursor: pointer;
  transition: border-color 150ms var(--ease-default), background-color 150ms var(--ease-default);
}

.sc-visit:hover {
  border-color: color-mix(in srgb, var(--asa-accent) 40%, transparent);
}

.sc-visit--on {
  border-color: color-mix(in srgb, var(--asa-accent) 55%, transparent);
  background: var(--asa-accent-soft);
}

.sc-visit__radio {
  width: 1rem;
  height: 1rem;
  margin: 0;
  flex-shrink: 0;
  accent-color: var(--asa-accent, #5f8feb);
  cursor: pointer;
}

.sc-visit__body {
  display: flex;
  flex: 1 1 auto;
  align-items: center;
  flex-wrap: wrap;
  gap: 0.375rem 0.5rem;
  min-width: 0;
}

.sc-visit__label {
  font-size: 0.8125rem;
  font-weight: 700;
  color: var(--asa-label);
}

.sc-visit__check {
  flex-shrink: 0;
  color: var(--asa-accent);
}

.sc-visit-create {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 0.375rem;
  padding-top: 0.5rem;
  border-top: 1px dashed var(--asa-sep);
}

.sc-textarea :deep(textarea) {
  line-height: 1.9;
  font-size: 0.875rem;
}

.sc-original {
  padding: 0.625rem 0.75rem;
  max-height: 220px;
  overflow: auto;
  border: 1px solid var(--asa-sep);
  border-radius: 0.75rem;
  background: color-mix(in srgb, var(--asa-label) 4%, transparent);
  font-size: 0.8125rem;
  line-height: 1.9;
  color: var(--asa-label-2);
  white-space: pre-wrap;
  word-break: break-word;
}

.sc-warning-list {
  display: flex;
  flex-direction: column;
  gap: 0.125rem;
  margin: 0.25rem 0 0;
  padding-inline-start: 1.1rem;
  list-style: disc;
  font-size: 0.75rem;
  line-height: 1.8;
  color: var(--asa-label);
}

.sc-inline-confirm {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  padding: 0.625rem 0.75rem;
  border: 1px solid color-mix(in srgb, var(--asa-amber) 30%, transparent);
  border-radius: 0.75rem;
  background: color-mix(in srgb, var(--asa-amber) 10%, transparent);
}

.sc-grid2 {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 0.75rem 1rem;
}

.sc-grid3 {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 0.75rem;
}

.sc-span2 {
  grid-column: span 2;
}

.sc-empty {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 0.5rem;
  padding: 0.625rem 0.75rem;
  border: 1px dashed var(--asa-sep);
  border-radius: 0.875rem;
  background: color-mix(in srgb, var(--asa-label) 2%, transparent);
}

.sc-dx {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  padding: 0.625rem 0.75rem;
  border: 1px solid var(--asa-sep);
  border-radius: 0.875rem;
  background: color-mix(in srgb, var(--asa-label) 3%, transparent);
}

.sc-dx__head {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.sc-dx__index {
  display: grid;
  place-items: center;
  width: 22px;
  height: 22px;
  flex-shrink: 0;
  border-radius: 9999px;
  background: color-mix(in srgb, var(--asa-accent) 14%, transparent);
  color: var(--asa-accent-deep);
  font-size: 0.6875rem;
  font-weight: 700;
}

.dark .sc-dx__index {
  color: var(--asa-accent);
}

.sc-done {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.375rem;
  padding: 0.5rem 0;
  text-align: center;
}

.sc-done__icon {
  display: grid;
  place-items: center;
  width: 64px;
  height: 64px;
  margin-bottom: 0.25rem;
  border-radius: 9999px;
  background: var(--asa-green-soft);
  color: var(--asa-green);
}

.sc-done__title {
  margin: 0;
  font-size: 1rem;
  font-weight: 700;
  color: var(--asa-label);
}

.sc-summary-row {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 0.5rem;
  padding: 0.375rem 0;
}

.sc-summary-row + .sc-summary-row {
  border-top: 1px dashed var(--asa-sep);
}

.sc-summary-row__label {
  min-width: 92px;
  font-size: 0.75rem;
  font-weight: 600;
  color: var(--asa-label-2);
}

.sc-foot {
  padding: 0.75rem 1.25rem;
  border-top: 1px solid var(--asa-sep);
}

.sc-foot__row {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 0.5rem;
  width: 100%;
}

.sc-discard-confirm {
  font-size: 0.75rem;
  font-weight: 600;
  color: var(--asa-rose);
}

/* Vuetify field theming (mirrors calendar.vue `.pf-field`) */
.pf-field :deep(.v-field) {
  background-color: color-mix(in srgb, var(--asa-label) 5%, transparent);
  border-radius: 0.875rem;
  box-shadow: none;
  color: var(--asa-label);
}

.pf-field :deep(.v-field--focused) {
  background-color: color-mix(in srgb, var(--asa-label) 8%, transparent);
  box-shadow: 0 0 0 4px color-mix(in srgb, var(--asa-accent) 18%, transparent);
}

.pf-field :deep(.v-field__overlay) {
  background: transparent;
}

.pf-field :deep(.v-field__input),
.pf-field :deep(.v-field__input::placeholder),
.pf-field :deep(.v-label),
.pf-field :deep(.v-select__selection) {
  color: var(--asa-label);
}

.pf-field :deep(.v-field__input::placeholder) {
  color: var(--asa-label-3);
}

.pf-field :deep(.v-icon) {
  color: var(--asa-label-2);
}

.pf-field :deep(.v-field--focused .v-icon) {
  color: var(--asa-accent);
}

.pf-field :deep(.vpd-input-group) {
  display: block;
}

.pf-field :deep(.vpd-input-group input) {
  width: 100%;
  height: 46px;
  padding: 0 0.875rem;
  border: none;
  border-radius: 0.875rem;
  background: color-mix(in srgb, var(--asa-label) 5%, transparent);
  color: var(--asa-label);
  font-size: 0.9375rem;
  font-weight: 500;
  outline: none;
  transition: background-color 150ms var(--ease-default), box-shadow 150ms var(--ease-default);
}

.pf-field :deep(.vpd-input-group input:focus) {
  background: color-mix(in srgb, var(--asa-label) 8%, transparent);
  box-shadow: 0 0 0 4px color-mix(in srgb, var(--asa-accent) 18%, transparent);
}

.pf-field :deep(.vpd-icon-btn) {
  display: none;
}

@media (max-width: 640px) {
  .sc-card {
    max-height: 100vh;
    border-radius: 0;
  }

  .sc-grid2,
  .sc-grid3 {
    grid-template-columns: minmax(0, 1fr);
  }

  .sc-span2 {
    grid-column: auto;
  }

  .sc-foot {
    padding: 0.625rem 0.875rem;
  }
}
</style>
