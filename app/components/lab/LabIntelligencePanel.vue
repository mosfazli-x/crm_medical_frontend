<template>
  <section
    class="!mt-5 !overflow-hidden !rounded-2xl !border !border-zinc-200/80 !bg-white !shadow-sm"
    dir="rtl"
  >
    <header
      class="!flex !flex-wrap !items-center !justify-between !gap-3 !border-b !border-zinc-100 !px-5 !py-4"
    >
      <div class="!flex !items-start !gap-3">
        <div
          class="!flex !h-9 !w-9 !flex-none !items-center !justify-center !rounded-xl !bg-zinc-900 !text-white"
        >
          <Microscope class="!h-4 !w-4" />
        </div>
        <div>
          <h3 class="!flex !flex-wrap !items-center !gap-2 !text-xs !font-bold !text-zinc-900">
            <span>{{ t('labIntelligence.title') }}</span>
            <span
              v-if="analysis"
              class="!rounded-full !border !px-2 !py-0.5 !text-[9px] !font-semibold"
              :class="reviewStatusClass(analysis.status)"
            >
              {{ reviewStatusLabel(analysis.status) }}
            </span>
          </h3>
          <p class="!mt-1 !text-[10px] !leading-relaxed !text-zinc-400">
            {{ t('labIntelligence.subtitle') }}
          </p>
        </div>
      </div>

      <div class="!flex !items-center !gap-2">
        <button
          v-if="analysis"
          class="!inline-flex !items-center !gap-1.5 !rounded-xl !border !border-zinc-200 !bg-white !px-3 !py-2 !text-[10px] !font-semibold !text-zinc-600 !transition-colors hover:!bg-zinc-50 disabled:!opacity-50"
          :disabled="loading || analyzing || reviewing || editMode || dismissMode"
          @click="loadLatest"
        >
          <Repeat class="!h-3.5 !w-3.5" />
          {{ t('labIntelligence.refresh') }}
        </button>
        <button
          class="!inline-flex !items-center !justify-center !gap-1.5 !rounded-xl !bg-zinc-900 !px-3.5 !py-2 !text-[10px] !font-semibold !text-white !shadow-sm !transition-colors hover:!bg-zinc-800 disabled:!opacity-50"
          :disabled="analyzing || loading || reviewing || editMode || dismissMode"
          @click="analyze"
        >
          <v-progress-circular
            v-if="analyzing"
            indeterminate
            size="12"
            width="2"
            color="white"
          />
          <Activity v-else class="!h-3.5 !w-3.5" />
          {{ analysis ? t('labIntelligence.reanalyze') : t('labIntelligence.analyze') }}
        </button>
      </div>
    </header>

    <div class="!space-y-5 !bg-zinc-50/20 !p-5">
      <div v-if="loading" class="!flex !items-center !justify-center !gap-2 !py-10 !text-[11px] !text-zinc-500">
        <v-progress-circular indeterminate color="#18181b" size="18" width="2" />
        {{ t('labIntelligence.loading') }}
      </div>

      <div
        v-else-if="loadError && !analysis"
        class="!rounded-2xl !border !border-amber-200 !bg-amber-50/50 !p-4 !text-[11px] !text-amber-800"
      >
        {{ t('labIntelligence.loadError') }}
      </div>

      <div
        v-else-if="!analysis"
        class="!flex !flex-col !items-center !justify-center !rounded-2xl !border !border-dashed !border-zinc-200 !bg-white !px-6 !py-10 !text-center"
      >
        <div
          class="!mb-3 !flex !h-12 !w-12 !items-center !justify-center !rounded-2xl !border !border-zinc-100 !bg-zinc-50"
        >
          <ShieldCheck class="!h-5 !w-5 !text-zinc-700" />
        </div>
        <h4 class="!text-xs !font-bold !text-zinc-900">{{ t('labIntelligence.emptyTitle') }}</h4>
        <p class="!mt-1.5 !max-w-xl !text-[11px] !leading-relaxed !text-zinc-500">
          {{ t('labIntelligence.emptyDesc') }}
        </p>
        <button
          class="!mt-4 !inline-flex !items-center !justify-center !gap-1.5 !rounded-xl !bg-zinc-900 !px-4 !py-2.5 !text-[11px] !font-semibold !text-white !shadow-sm !transition-colors hover:!bg-zinc-800 disabled:!opacity-50"
          :disabled="analyzing"
          @click="analyze"
        >
          <v-progress-circular v-if="analyzing" indeterminate size="12" width="2" color="white" />
          <Activity v-else class="!h-3.5 !w-3.5" />
          {{ analyzing ? t('labIntelligence.analyzing') : t('labIntelligence.analyze') }}
        </button>
      </div>

      <template v-else>
        <!-- AI / generation status -->
        <div
          class="!flex !flex-wrap !items-center !justify-between !gap-2 !rounded-xl !border !border-zinc-200/70 !bg-white !px-4 !py-3"
        >
          <div class="!flex !flex-wrap !items-center !gap-2">
            <span
              class="!inline-flex !items-center !gap-1.5 !rounded-full !border !px-2.5 !py-1 !text-[9px] !font-semibold"
              :class="aiStatusClass(analysis.ai.status)"
            >
              <span class="!h-1.5 !w-1.5 !rounded-full !bg-current" />
              {{ aiStatusLabel(analysis.ai.status) }}
            </span>
            <span
              v-if="analysis.ai.status === 'ok' && analysis.ai.provider"
              class="!font-mono !text-[9px] !text-zinc-400"
            >
              {{ analysis.ai.provider }} · {{ analysis.ai.model }}
            </span>
            <span class="!text-[9px] !text-zinc-400">
              {{ t('labIntelligence.generatedAt') }}:
              {{ formatDateTime(analysis.generatedAt) }}
            </span>
          </div>
          <p v-if="analysis.ai.error" class="!text-[9px] !text-amber-600">
            {{ t('labIntelligence.aiError') }}: {{ analysis.ai.error }}
          </p>
        </div>

        <div
          v-if="isStale"
          class="!flex !flex-wrap !items-center !justify-between !gap-3 !rounded-xl !border !border-amber-200 !bg-amber-50/60 !px-4 !py-3"
        >
          <div>
            <p class="!text-[10px] !font-bold !text-amber-900">
              {{ t('labIntelligence.staleTitle') }}
            </p>
            <p class="!mt-0.5 !text-[10px] !leading-relaxed !text-amber-800">
              {{ t('labIntelligence.staleDesc') }}
            </p>
          </div>
          <button
            class="!inline-flex !items-center !justify-center !gap-1.5 !rounded-xl !bg-amber-900 !px-3.5 !py-2 !text-[10px] !font-semibold !text-white !shadow-sm !transition-colors hover:!bg-amber-800 disabled:!opacity-50"
            :disabled="analyzing || editMode || dismissMode"
            @click="analyze"
          >
            <v-progress-circular v-if="analyzing" indeterminate size="12" width="2" color="white" />
            <Repeat v-else class="!h-3.5 !w-3.5" />
            {{ t('labIntelligence.reanalyze') }}
          </button>
        </div>

        <p
          v-if="analysis.ai.status !== 'ok'"
          class="!rounded-xl !border !border-amber-200 !bg-amber-50/50 !px-4 !py-2.5 !text-[10px] !leading-relaxed !text-amber-800"
        >
          {{ t('labIntelligence.aiFallbackNote') }}
        </p>

        <!-- Summary metrics -->
        <div class="!grid !gap-3 sm:!grid-cols-2 lg:!grid-cols-4">
          <div
            v-for="card in summaryCards"
            :key="card.key"
            class="!rounded-xl !border !border-zinc-200/70 !bg-white !px-4 !py-3"
          >
            <p class="!text-[10px] !font-medium !text-zinc-400">{{ card.label }}</p>
            <p class="!mt-1 !font-mono !text-lg !font-bold" :class="card.className">
              {{ card.value }}
            </p>
          </div>
        </div>

        <!-- Critical alerts -->
        <div
          v-if="analysis.deterministic.alerts.length > 0"
          class="!rounded-2xl !border !border-rose-200 !bg-rose-50/40 !p-4"
        >
          <div class="!flex !items-center !justify-between !gap-2">
            <h4 class="!flex !items-center !gap-2 !text-xs !font-bold !text-rose-900">
              <ShieldCheck class="!h-4 !w-4" />
              {{ t('labIntelligence.alerts.title') }}
            </h4>
            <span
              class="!rounded-full !bg-rose-600 !px-2 !py-0.5 !text-[9px] !font-bold !text-white"
            >
              {{ analysis.deterministic.alerts.length }}
            </span>
          </div>
          <div class="!mt-3 !space-y-2">
            <div
              v-for="alert in analysis.deterministic.alerts"
              :key="alert.id"
              class="!rounded-xl !border !border-rose-100 !bg-white !p-3"
            >
              <div class="!flex !flex-wrap !items-center !justify-between !gap-2">
                <p class="!text-[11px] !font-bold !text-rose-900">
                  {{ alert.nameFa }}
                  <span class="!font-mono !text-[10px] !font-semibold !text-rose-600">
                    {{ alert.value }} {{ alert.unit || '' }}
                  </span>
                </p>
                <span
                  class="!rounded-full !border !border-rose-100 !bg-rose-50 !px-2 !py-0.5 !text-[9px] !font-semibold !text-rose-600"
                >
                  {{
                    alert.detectedBy === 'threshold'
                      ? t('labIntelligence.alerts.threshold')
                      : t('labIntelligence.alerts.manual')
                  }}
                </span>
              </div>
              <p class="!mt-1 !text-[10px] !leading-relaxed !text-rose-700">{{ alert.message }}</p>
              <p class="!mt-1 !text-[9px] !text-rose-500">
                {{
                  alert.acknowledgedAt
                    ? t('labIntelligence.alerts.acknowledged')
                    : t('labIntelligence.alerts.requiresAck')
                }}
              </p>
            </div>
          </div>
        </div>

        <!-- Panels -->
        <div class="!space-y-3">
          <div
            v-for="panel in analysis.deterministic.panels"
            :key="panel.key"
            class="!overflow-hidden !rounded-2xl !border !border-zinc-200/80 !bg-white"
          >
            <div
              class="!flex !flex-wrap !items-center !justify-between !gap-2 !border-b !border-zinc-100 !bg-zinc-50/50 !px-4 !py-3"
            >
              <h4 class="!text-[11px] !font-bold !text-zinc-900">
                {{ panelLabel(panel.key) }}
              </h4>
              <div class="!flex !flex-wrap !items-center !gap-1.5">
                <span
                  v-if="panel.abnormalCount > 0"
                  class="!rounded-full !bg-rose-50 !px-2 !py-0.5 !text-[9px] !font-semibold !text-rose-600"
                >
                  {{ t('labIntelligence.result.abnormalCount', { count: panel.abnormalCount }) }}
                </span>
                <span
                  v-if="panel.criticalCount > 0"
                  class="!rounded-full !bg-rose-600 !px-2 !py-0.5 !text-[9px] !font-semibold !text-white"
                >
                  {{ t('labIntelligence.result.criticalCount', { count: panel.criticalCount }) }}
                </span>
              </div>
            </div>

            <div class="!divide-y !divide-zinc-100">
              <div
                v-for="result in panel.results"
                :key="result.resultId"
                class="!px-4 !py-3"
              >
                <div class="!flex !flex-wrap !items-start !justify-between !gap-2">
                  <div class="!min-w-0">
                    <p class="!text-[11px] !font-bold !text-zinc-900">
                      {{ result.nameFa }}
                      <span
                        v-if="result.displayName !== result.nameFa"
                        class="!text-[9px] !font-normal !text-zinc-400"
                      >
                        {{ result.displayName }}
                      </span>
                    </p>
                    <p class="!mt-0.5 !text-[10px] !leading-relaxed !text-zinc-500">
                      <span class="!font-mono !font-bold" :class="statusValueClass(result.status)">
                        {{ result.displayValue }} {{ result.unit || '' }}
                      </span>
                      ·
                      {{ t('labIntelligence.result.reference') }}:
                      {{ result.referenceRange.label }}
                      <span
                        v-if="result.referenceRange.sourceType === 'catalogue_pregnancy'"
                        class="!text-emerald-600"
                      >
                        · {{ t('labIntelligence.result.pregnancyRange') }}
                      </span>
                    </p>
                  </div>
                  <span
                    class="!flex-none !rounded-full !border !px-2.5 !py-1 !text-[9px] !font-semibold"
                    :class="statusClass(result.status)"
                  >
                    {{ statusLabel(result.status) }}
                  </span>
                </div>

                <p
                  v-if="result.status === 'unknown'"
                  class="!mt-1.5 !text-[9px] !leading-relaxed !text-amber-600"
                >
                  {{ t('labIntelligence.result.unknownNote') }}
                </p>
                <p v-if="result.rangeNote" class="!mt-1 !text-[9px] !leading-relaxed !text-zinc-400">
                  {{ result.rangeNote }}
                </p>
                <p
                  v-if="result.critical && result.criticalSource"
                  class="!mt-1 !text-[9px] !leading-relaxed !text-rose-500"
                >
                  {{ result.criticalSource }}
                </p>

                <div
                  v-if="result.trend && result.trend.pointCount > 1"
                  class="!mt-2 !flex !flex-wrap !items-center !gap-2"
                >
                  <svg viewBox="0 0 120 32" class="!h-8 !w-24 !flex-none">
                    <polyline
                      :points="sparklinePoints(result.trend)"
                      fill="none"
                      stroke="#18181b"
                      stroke-width="1.5"
                      stroke-linecap="round"
                      stroke-linejoin="round"
                    />
                    <circle
                      v-for="(point, index) in result.trend.points"
                      :key="point.resultId"
                      :cx="sparkX(index, result.trend.points.length)"
                      :cy="sparkY(point.value, result.trend.points)"
                      r="2"
                      :fill="point.status === 'normal' ? '#18181b' : '#e11d48'"
                    />
                  </svg>
                  <span class="!text-[9px] !leading-relaxed !text-zinc-500">
                    {{ trendSummary(result.trend) }}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- Report -->
        <div class="!space-y-4 !rounded-2xl !border !border-zinc-200/80 !bg-white !p-4">
          <div class="!flex !items-center !justify-between !gap-2">
            <h4 class="!flex !items-center !gap-2 !text-xs !font-bold !text-zinc-900">
              <LineChart class="!h-4 !w-4" />
              {{ t('labIntelligence.report.title') }}
            </h4>
            <span
              v-if="!editMode"
              class="!text-[9px] !text-zinc-400"
            >
              {{ reviewStatusLabel(analysis.status) }}
            </span>
          </div>

          <template v-if="!editMode">
            <div class="!rounded-xl !border !border-zinc-100 !bg-zinc-50/60 !p-3">
              <p class="!mb-1.5 !text-[10px] !font-bold !text-zinc-500">
                {{ t('labIntelligence.report.clinicalSummary') }}
              </p>
              <p class="!whitespace-pre-line !text-[11px] !leading-6 !text-zinc-700">
                {{ analysis.report.clinicalSummary }}
              </p>
            </div>

            <div v-if="analysis.report.panelInterpretations.length > 0" class="!space-y-3">
              <p class="!text-[10px] !font-bold !text-zinc-500">
                {{ t('labIntelligence.report.panelInterpretations') }}
              </p>
              <div
                v-for="panelReport in analysis.report.panelInterpretations"
                :key="panelReport.panelKey"
                class="!rounded-xl !border !border-zinc-100 !p-3"
              >
                <p class="!text-[11px] !font-bold !text-zinc-900">
                  {{ panelLabel(panelReport.panelKey) }}
                </p>
                <p class="!mt-1 !whitespace-pre-line !text-[10px] !leading-relaxed !text-zinc-600">
                  {{ panelReport.interpretation }}
                </p>
                <div v-if="panelReport.keyFindings.length" class="!mt-2">
                  <p class="!text-[9px] !font-semibold !text-zinc-400">
                    {{ t('labIntelligence.report.keyFindings') }}
                  </p>
                  <ul class="!mt-1 !list-disc !space-y-1 !pr-4 !text-[10px] !leading-relaxed !text-zinc-600">
                    <li v-for="(finding, index) in panelReport.keyFindings" :key="index">
                      {{ finding }}
                    </li>
                  </ul>
                </div>
                <div v-if="panelReport.followUpConsiderations.length" class="!mt-2">
                  <p class="!text-[9px] !font-semibold !text-zinc-400">
                    {{ t('labIntelligence.report.followUp') }}
                  </p>
                  <ul class="!mt-1 !list-disc !space-y-1 !pr-4 !text-[10px] !leading-relaxed !text-zinc-600">
                    <li v-for="(item, index) in panelReport.followUpConsiderations" :key="index">
                      {{ item }}
                    </li>
                  </ul>
                </div>
              </div>
            </div>

            <div v-if="analysis.report.crossPanelConsiderations.length > 0">
              <p class="!mb-1.5 !text-[10px] !font-bold !text-zinc-500">
                {{ t('labIntelligence.report.crossPanel') }}
              </p>
              <ul class="!list-disc !space-y-1 !pr-4 !text-[10px] !leading-relaxed !text-zinc-600">
                <li v-for="(item, index) in analysis.report.crossPanelConsiderations" :key="index">
                  {{ item }}
                </li>
              </ul>
            </div>

            <div class="!rounded-xl !border !border-emerald-100 !bg-emerald-50/40 !p-3">
              <p class="!mb-1.5 !text-[10px] !font-bold !text-emerald-700">
                {{ t('labIntelligence.report.patientExplanation') }}
              </p>
              <p class="!whitespace-pre-line !text-[11px] !leading-6 !text-zinc-700">
                {{ analysis.report.patientExplanation }}
              </p>
            </div>

            <div class="!grid !gap-3 md:!grid-cols-2">
              <div>
                <p class="!mb-1.5 !text-[10px] !font-bold !text-zinc-500">
                  {{ t('labIntelligence.report.limitations') }}
                </p>
                <ul
                  v-if="analysis.report.limitations.length"
                  class="!list-disc !space-y-1 !pr-4 !text-[10px] !leading-relaxed !text-zinc-500"
                >
                  <li v-for="(item, index) in analysis.report.limitations" :key="index">
                    {{ item }}
                  </li>
                </ul>
                <p v-else class="!text-[10px] !text-zinc-400">
                  {{ t('labIntelligence.report.emptyList') }}
                </p>
              </div>
              <div>
                <p class="!mb-1.5 !text-[10px] !font-bold !text-zinc-500">
                  {{ t('labIntelligence.report.warnings') }}
                </p>
                <ul
                  v-if="analysis.report.warnings.length"
                  class="!list-disc !space-y-1 !pr-4 !text-[10px] !leading-relaxed !text-amber-700"
                >
                  <li v-for="(item, index) in analysis.report.warnings" :key="index">
                    {{ item }}
                  </li>
                </ul>
                <p v-else class="!text-[10px] !text-zinc-400">
                  {{ t('labIntelligence.report.emptyList') }}
                </p>
              </div>
            </div>

            <div v-if="analysis.doctorNote" class="!rounded-xl !border !border-zinc-200 !bg-zinc-50/60 !p-3">
              <p class="!mb-1 !text-[10px] !font-bold !text-zinc-500">
                {{ t('labIntelligence.review.doctorNote') }}
              </p>
              <p class="!whitespace-pre-line !text-[11px] !leading-relaxed !text-zinc-700">
                {{ analysis.doctorNote }}
              </p>
            </div>
          </template>

          <template v-else>
            <p class="!rounded-xl !bg-zinc-50 !px-3 !py-2 !text-[10px] !leading-relaxed !text-zinc-500">
              {{ t('labIntelligence.review.editHint') }}
            </p>

            <div>
              <label class="!mb-1 !block !text-[10px] !font-bold !text-zinc-500">
                {{ t('labIntelligence.report.clinicalSummary') }}
              </label>
              <textarea
                v-model="editForm.clinicalSummary"
                rows="4"
                class="!w-full !rounded-xl !border !border-zinc-200 !bg-white !px-3 !py-2 !text-[11px] !leading-6 !text-zinc-700 !outline-none focus:!border-zinc-900"
              />
            </div>

            <div class="!space-y-3">
              <div
                v-for="panelForm in editForm.panels"
                :key="panelForm.panelKey"
                class="!rounded-xl !border !border-zinc-100 !p-3"
              >
                <p class="!mb-2 !text-[11px] !font-bold !text-zinc-900">
                  {{ panelLabel(panelForm.panelKey) }}
                </p>
                <textarea
                  v-model="panelForm.interpretation"
                  rows="3"
                  class="!w-full !rounded-xl !border !border-zinc-200 !bg-white !px-3 !py-2 !text-[10px] !leading-6 !text-zinc-700 !outline-none focus:!border-zinc-900"
                />
                <div class="!mt-2 !grid !gap-2 md:!grid-cols-2">
                  <div>
                    <label class="!mb-1 !block !text-[9px] !font-semibold !text-zinc-400">
                      {{ t('labIntelligence.report.keyFindings') }}
                    </label>
                    <textarea
                      v-model="panelForm.keyFindings"
                      rows="3"
                      class="!w-full !rounded-xl !border !border-zinc-200 !bg-white !px-3 !py-2 !text-[10px] !leading-5 !text-zinc-700 !outline-none focus:!border-zinc-900"
                    />
                  </div>
                  <div>
                    <label class="!mb-1 !block !text-[9px] !font-semibold !text-zinc-400">
                      {{ t('labIntelligence.report.followUp') }}
                    </label>
                    <textarea
                      v-model="panelForm.followUpConsiderations"
                      rows="3"
                      class="!w-full !rounded-xl !border !border-zinc-200 !bg-white !px-3 !py-2 !text-[10px] !leading-5 !text-zinc-700 !outline-none focus:!border-zinc-900"
                    />
                  </div>
                </div>
              </div>
            </div>

            <div class="!grid !gap-3 md:!grid-cols-2">
              <div>
                <label class="!mb-1 !block !text-[10px] !font-bold !text-zinc-500">
                  {{ t('labIntelligence.report.crossPanel') }}
                </label>
                <textarea
                  v-model="editForm.crossPanel"
                  rows="3"
                  class="!w-full !rounded-xl !border !border-zinc-200 !bg-white !px-3 !py-2 !text-[10px] !leading-5 !text-zinc-700 !outline-none focus:!border-zinc-900"
                />
              </div>
              <div>
                <label class="!mb-1 !block !text-[10px] !font-bold !text-zinc-500">
                  {{ t('labIntelligence.report.limitations') }}
                </label>
                <textarea
                  v-model="editForm.limitations"
                  rows="3"
                  class="!w-full !rounded-xl !border !border-zinc-200 !bg-white !px-3 !py-2 !text-[10px] !leading-5 !text-zinc-700 !outline-none focus:!border-zinc-900"
                />
              </div>
            </div>

            <div>
              <label class="!mb-1 !block !text-[10px] !font-bold !text-zinc-500">
                {{ t('labIntelligence.report.warnings') }}
              </label>
              <textarea
                v-model="editForm.warnings"
                rows="2"
                class="!w-full !rounded-xl !border !border-zinc-200 !bg-white !px-3 !py-2 !text-[10px] !leading-5 !text-zinc-700 !outline-none focus:!border-zinc-900"
              />
            </div>

            <div>
              <label class="!mb-1 !block !text-[10px] !font-bold !text-zinc-500">
                {{ t('labIntelligence.report.patientExplanation') }}
              </label>
              <textarea
                v-model="editForm.patientExplanation"
                rows="4"
                class="!w-full !rounded-xl !border !border-zinc-200 !bg-white !px-3 !py-2 !text-[11px] !leading-6 !text-zinc-700 !outline-none focus:!border-zinc-900"
              />
            </div>

            <div>
              <label class="!mb-1 !block !text-[10px] !font-bold !text-zinc-500">
                {{ t('labIntelligence.review.doctorNote') }}
              </label>
              <textarea
                v-model="editForm.doctorNote"
                rows="3"
                :placeholder="t('labIntelligence.review.doctorNotePlaceholder')"
                class="!w-full !rounded-xl !border !border-zinc-200 !bg-white !px-3 !py-2 !text-[11px] !leading-6 !text-zinc-700 !outline-none focus:!border-zinc-900"
              />
            </div>
          </template>
        </div>

        <!-- Clinician review -->
        <div class="!rounded-2xl !border !border-zinc-200/80 !bg-white !p-4">
          <div class="!flex !flex-wrap !items-center !justify-between !gap-2">
            <h4 class="!text-xs !font-bold !text-zinc-900">{{ t('labIntelligence.review.title') }}</h4>
            <span
              v-if="analysis.reviewedAt && analysis.status !== 'pending_review'"
              class="!text-[9px] !text-zinc-400"
            >
              {{ t('labIntelligence.review.editedBy') }}: {{ formatDateTime(analysis.reviewedAt) }}
            </span>
          </div>

          <p
            v-if="analysis.status === 'approved'"
            class="!mt-3 !rounded-xl !border !border-emerald-100 !bg-emerald-50/50 !px-3 !py-2 !text-[10px] !leading-relaxed !text-emerald-700"
          >
            {{ t('labIntelligence.review.approvedNote') }}
          </p>

          <p
            v-if="analysis.status === 'dismissed' && analysis.dismissalReason"
            class="!mt-3 !rounded-xl !border !border-rose-100 !bg-rose-50/50 !px-3 !py-2 !text-[10px] !leading-relaxed !text-rose-700"
          >
            {{ t('labIntelligence.review.dismissedReason') }}: {{ analysis.dismissalReason }}
          </p>

          <div
            v-if="!editMode && !dismissMode && analysis.status !== 'approved'"
            class="!mt-3 !flex !flex-wrap !items-center !gap-2"
          >
            <button
              class="!inline-flex !items-center !gap-1.5 !rounded-xl !bg-emerald-600 !px-3.5 !py-2 !text-[10px] !font-semibold !text-white !shadow-sm !transition-colors hover:!bg-emerald-700 disabled:!opacity-50"
              :disabled="reviewing"
              @click="submitReview('approved')"
            >
              <v-progress-circular v-if="reviewing" indeterminate size="11" width="2" color="white" />
              <CheckCircle v-else class="!h-3.5 !w-3.5" />
              {{ t('labIntelligence.review.approve') }}
            </button>
            <button
              class="!inline-flex !items-center !gap-1.5 !rounded-xl !border !border-zinc-200 !bg-white !px-3.5 !py-2 !text-[10px] !font-semibold !text-zinc-700 !transition-colors hover:!bg-zinc-50 disabled:!opacity-50"
              :disabled="reviewing"
              @click="startEdit"
            >
              <Pencil class="!h-3.5 !w-3.5" />
              {{ t('labIntelligence.review.edit') }}
            </button>
            <button
              v-if="analysis.status !== 'dismissed'"
              class="!inline-flex !items-center !gap-1.5 !rounded-xl !border !border-rose-200 !bg-white !px-3.5 !py-2 !text-[10px] !font-semibold !text-rose-600 !transition-colors hover:!bg-rose-50 disabled:!opacity-50"
              :disabled="reviewing"
              @click="startDismiss"
            >
              <X class="!h-3.5 !w-3.5" />
              {{ t('labIntelligence.review.dismiss') }}
            </button>
          </div>

          <div v-if="editMode" class="!mt-3 !flex !flex-wrap !items-center !gap-2">
            <button
              class="!inline-flex !items-center !gap-1.5 !rounded-xl !bg-zinc-900 !px-3.5 !py-2 !text-[10px] !font-semibold !text-white !shadow-sm !transition-colors hover:!bg-zinc-800 disabled:!opacity-50"
              :disabled="reviewing"
              @click="submitReview('edited')"
            >
              <CheckCircle class="!h-3.5 !w-3.5" />
              {{ t('labIntelligence.review.saveEdit') }}
            </button>
            <button
              class="!inline-flex !items-center !gap-1.5 !rounded-xl !bg-emerald-600 !px-3.5 !py-2 !text-[10px] !font-semibold !text-white !shadow-sm !transition-colors hover:!bg-emerald-700 disabled:!opacity-50"
              :disabled="reviewing"
              @click="submitReview('approved')"
            >
              <CheckCircle class="!h-3.5 !w-3.5" />
              {{ t('labIntelligence.review.approve') }}
            </button>
            <button
              class="!inline-flex !items-center !gap-1.5 !rounded-xl !border !border-zinc-200 !bg-white !px-3.5 !py-2 !text-[10px] !font-semibold !text-zinc-600 !transition-colors hover:!bg-zinc-50 disabled:!opacity-50"
              :disabled="reviewing"
              @click="cancelEdit"
            >
              {{ t('labIntelligence.review.cancel') }}
            </button>
          </div>

          <div v-if="dismissMode" class="!mt-3 !space-y-2">
            <p class="!text-[10px] !leading-relaxed !text-zinc-500">
              {{ t('labIntelligence.review.dismissHint') }}
            </p>
            <textarea
              v-model="dismissReason"
              rows="2"
              :placeholder="t('labIntelligence.review.dismissReasonPlaceholder')"
              class="!w-full !rounded-xl !border !border-rose-200 !bg-white !px-3 !py-2 !text-[11px] !leading-6 !text-zinc-700 !outline-none focus:!border-rose-500"
            />
            <div class="!flex !flex-wrap !items-center !gap-2">
              <button
                class="!inline-flex !items-center !gap-1.5 !rounded-xl !bg-rose-600 !px-3.5 !py-2 !text-[10px] !font-semibold !text-white !shadow-sm !transition-colors hover:!bg-rose-700 disabled:!opacity-50"
                :disabled="reviewing"
                @click="submitReview('dismissed')"
              >
                <v-progress-circular v-if="reviewing" indeterminate size="11" width="2" color="white" />
                <CloseCircle v-else class="!h-3.5 !w-3.5" />
                {{ t('labIntelligence.review.confirmDismiss') }}
              </button>
              <button
                class="!inline-flex !items-center !gap-1.5 !rounded-xl !border !border-zinc-200 !bg-white !px-3.5 !py-2 !text-[10px] !font-semibold !text-zinc-600 !transition-colors hover:!bg-zinc-50 disabled:!opacity-50"
                :disabled="reviewing"
                @click="cancelDismiss"
              >
                {{ t('labIntelligence.review.cancel') }}
              </button>
            </div>
          </div>
        </div>
      </template>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue'
import Activity from '~/components/icons/Activity.vue'
import CheckCircle from '~/components/icons/CheckCircle.vue'
import CloseCircle from '~/components/icons/CloseCircle.vue'
import LineChart from '~/components/icons/LineChart.vue'
import Microscope from '~/components/icons/Microscope.vue'
import Pencil from '~/components/icons/Pencil.vue'
import Repeat from '~/components/icons/Repeat.vue'
import ShieldCheck from '~/components/icons/ShieldCheck.vue'
import X from '~/components/icons/X.vue'

const props = defineProps<{ patientId: string; resultIds?: string[]; resultsLoading?: boolean }>()

const { t } = useI18n()
const { apiFetch } = useApi()
const { $toast } = useNuxtApp()

type LabStatus = 'normal' | 'low' | 'high' | 'abnormal' | 'unknown'
type PanelKey = 'cbc' | 'iron' | 'glycemic' | 'thyroid' | 'urinalysis' | 'pregnancy' | 'other'
type ReviewStatus = 'pending_review' | 'edited' | 'approved' | 'dismissed'
type AiStatus = 'ok' | 'disabled' | 'unavailable' | 'failed' | 'not_needed'

interface RefRange {
  low: number | null
  high: number | null
  highExclusive: boolean
  unit: string | null
  label: string
  source: string
  sourceType: string
}

interface TrendPoint {
  resultId: string
  date: string
  value: number
  displayValue: string
  status: LabStatus
}

interface TrendSummary {
  direction: 'up' | 'down' | 'stable' | 'unknown'
  previousValue: number | null
  previousDate: string | null
  delta: number | null
  percentChange: number | null
  crossedReference: boolean
  pointCount: number
  points: TrendPoint[]
}

interface EvaluatedResult {
  resultId: string
  testKey: string
  nameFa: string
  displayName: string
  panel: PanelKey
  performedDate: string
  displayValue: string
  unit: string | null
  status: LabStatus
  abnormal: boolean
  critical: boolean
  criticalSource: string | null
  referenceRange: RefRange
  reportedRange: RefRange | null
  rangeNote: string | null
  trend: TrendSummary | null
}

interface PanelSummary {
  key: PanelKey
  label: string
  results: EvaluatedResult[]
  abnormalCount: number
  criticalCount: number
}

interface CriticalAlert {
  id: string
  resultId: string
  nameFa: string
  value: string
  unit: string | null
  kind: 'low' | 'high' | 'manual'
  source: string
  message: string
  detectedBy: 'threshold' | 'manual_flag'
  requiresAcknowledgment: boolean
  acknowledgedAt: string | null
}

interface PanelInterpretation {
  panelKey: PanelKey
  interpretation: string
  keyFindings: string[]
  followUpConsiderations: string[]
}

interface Report {
  clinicalSummary: string
  panelInterpretations: PanelInterpretation[]
  crossPanelConsiderations: string[]
  patientExplanation: string
  limitations: string[]
  warnings: string[]
}

interface Analysis {
  id: string
  patientId: string
  resultIds: string[]
  context: {
    pregnancyStatus: 'pregnant' | 'not_pregnant' | 'unknown'
    gestationalAgeWeeks: number | null
    gestationalAgeDays: number | null
    trimester: number | null
    referenceDate: string
  }
  deterministic: {
    panels: PanelSummary[]
    results: EvaluatedResult[]
    alerts: CriticalAlert[]
    warnings: { code: string; message: string }[]
    summary: {
      totalResults: number
      evaluatedResults: number
      normal: number
      low: number
      high: number
      abnormal: number
      unknown: number
      critical: number
      trendsAvailable: number
    }
    generatedAt: string
  }
  ai: {
    status: AiStatus
    provider: string | null
    model: string | null
    promptVersion: string
    error: string | null
  }
  report: Report
  doctorNote: string | null
  status: ReviewStatus
  reviewedAt: string | null
  approvedAt: string | null
  dismissalReason: string | null
  generatedAt: string
  createdAt: string
  updatedAt: string
}

interface ApiResponse<T> {
  success: boolean
  data?: T
  error?: string
  message?: string
}

const analysis = ref<Analysis | null>(null)
const loading = ref(false)
const loadError = ref(false)
const analyzing = ref(false)
const reviewing = ref(false)
const editMode = ref(false)
const dismissMode = ref(false)
const dismissReason = ref('')

const editForm = reactive({
  clinicalSummary: '',
  patientExplanation: '',
  doctorNote: '',
  crossPanel: '',
  limitations: '',
  warnings: '',
  panels: [] as {
    panelKey: PanelKey
    interpretation: string
    keyFindings: string
    followUpConsiderations: string
  }[],
})

const isStale = computed(() => {
  if (!analysis.value || !props.resultIds || props.resultsLoading) return false
  const analysed = [...analysis.value.resultIds].sort()
  const current = [...props.resultIds].sort()
  if (analysed.length !== current.length) return true
  return analysed.some((id, index) => id !== current[index])
})

const summaryCards = computed(() => {
  const summary = analysis.value?.deterministic.summary
  if (!summary) return []
  return [
    {
      key: 'total',
      label: t('labIntelligence.summary.total'),
      value: summary.totalResults,
      className: '!text-zinc-900',
    },
    {
      key: 'abnormal',
      label: t('labIntelligence.summary.abnormal'),
      value: summary.low + summary.high + summary.abnormal,
      className: '!text-rose-600',
    },
    {
      key: 'critical',
      label: t('labIntelligence.summary.critical'),
      value: summary.critical,
      className: summary.critical > 0 ? '!text-rose-700' : '!text-zinc-900',
    },
    {
      key: 'trends',
      label: t('labIntelligence.summary.trends'),
      value: summary.trendsAvailable,
      className: '!text-zinc-900',
    },
  ]
})

function panelLabel(key: PanelKey): string {
  return t(`labIntelligence.panels.${key}`)
}

function statusLabel(status: LabStatus): string {
  return t(`labIntelligence.status.${status}`)
}

function statusClass(status: LabStatus): string {
  if (status === 'normal') return '!border-emerald-100 !bg-emerald-50 !text-emerald-700'
  if (status === 'unknown') return '!border-zinc-200 !bg-zinc-50 !text-zinc-500'
  return '!border-rose-100 !bg-rose-50 !text-rose-600'
}

function statusValueClass(status: LabStatus): string {
  if (status === 'normal') return '!text-emerald-700'
  if (status === 'unknown') return '!text-zinc-700'
  return '!text-rose-600'
}

function reviewStatusLabel(status: ReviewStatus): string {
  return t(`labIntelligence.reviewStatus.${status}`)
}

function reviewStatusClass(status: ReviewStatus): string {
  if (status === 'approved') return '!border-emerald-200 !bg-emerald-50 !text-emerald-700'
  if (status === 'dismissed') return '!border-rose-200 !bg-rose-50 !text-rose-600'
  if (status === 'edited') return '!border-amber-200 !bg-amber-50 !text-amber-700'
  return '!border-zinc-200 !bg-zinc-50 !text-zinc-500'
}

function aiStatusLabel(status: AiStatus): string {
  return t(`labIntelligence.aiStatus.${status}`)
}

function aiStatusClass(status: AiStatus): string {
  if (status === 'ok') return '!border-emerald-200 !bg-emerald-50 !text-emerald-700'
  if (status === 'failed') return '!border-amber-200 !bg-amber-50 !text-amber-700'
  return '!border-zinc-200 !bg-zinc-50 !text-zinc-600'
}

function formatDateTime(value: string | null | undefined): string {
  if (!value) return '—'
  const date = new Date(value)
  if (!Number.isFinite(date.getTime())) return '—'
  try {
    return new Intl.DateTimeFormat('fa-IR', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(date)
  } catch {
    return '—'
  }
}

function formatNumber(value: number): string {
  if (!Number.isFinite(value)) return '—'
  return String(Math.round(value * 100) / 100)
}

function trendSummary(trend: TrendSummary): string {
  const direction = t(`labIntelligence.trend.${trend.direction}`)
  const delta = trend.delta !== null
    ? `${trend.delta > 0 ? '+' : ''}${formatNumber(trend.delta)}`
    : null
  const percent = trend.percentChange !== null
    ? ` (${trend.percentChange > 0 ? '+' : ''}${formatNumber(trend.percentChange)}٪)`
    : ''
  const parts = [`${direction}${delta ? `: ${delta}${percent}` : ''}`]
  if (trend.crossedReference) parts.push(t('labIntelligence.trend.crossed'))
  return parts.join(' · ')
}

function sparkX(index: number, count: number): number {
  if (count <= 1) return 60
  return 4 + (index / (count - 1)) * 112
}

function sparkY(value: number, points: TrendPoint[]): number {
  const values = points.map((point) => point.value)
  const min = Math.min(...values)
  const max = Math.max(...values)
  if (max === min) return 16
  const padding = (max - min) * 0.15
  const yMin = min - padding
  const yMax = max + padding
  return 28 - ((value - yMin) / (yMax - yMin)) * 24
}

function sparklinePoints(trend: TrendSummary): string {
  return trend.points
    .map((point, index) => `${sparkX(index, trend.points.length)},${sparkY(point.value, trend.points)}`)
    .join(' ')
}

function splitLines(value: string): string[] {
  const seen = new Set<string>()
  return value
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => {
      if (!line || seen.has(line)) return false
      seen.add(line)
      return true
    })
}

function startEdit() {
  if (!analysis.value || analysis.value.status === 'approved') return
  dismissMode.value = false
  const report = analysis.value.report
  editForm.clinicalSummary = report.clinicalSummary
  editForm.patientExplanation = report.patientExplanation
  editForm.doctorNote = analysis.value.doctorNote || ''
  editForm.crossPanel = report.crossPanelConsiderations.join('\n')
  editForm.limitations = report.limitations.join('\n')
  editForm.warnings = report.warnings.join('\n')
  editForm.panels = report.panelInterpretations.map((panel) => ({
    panelKey: panel.panelKey,
    interpretation: panel.interpretation,
    keyFindings: panel.keyFindings.join('\n'),
    followUpConsiderations: panel.followUpConsiderations.join('\n'),
  }))
  editMode.value = true
}

function cancelEdit() {
  editMode.value = false
}

function startDismiss() {
  dismissMode.value = true
  dismissReason.value = ''
}

function cancelDismiss() {
  dismissMode.value = false
  dismissReason.value = ''
}

function buildEditedReport(): Report {
  return {
    clinicalSummary: editForm.clinicalSummary.trim(),
    panelInterpretations: editForm.panels.map((panel) => ({
      panelKey: panel.panelKey,
      interpretation: panel.interpretation.trim(),
      keyFindings: splitLines(panel.keyFindings),
      followUpConsiderations: splitLines(panel.followUpConsiderations),
    })),
    crossPanelConsiderations: splitLines(editForm.crossPanel),
    patientExplanation: editForm.patientExplanation.trim(),
    limitations: splitLines(editForm.limitations),
    warnings: splitLines(editForm.warnings),
  }
}

let loadSequence = 0

async function loadLatest() {
  if (!props.patientId) return
  const patientId = props.patientId
  const sequence = ++loadSequence
  loading.value = true
  loadError.value = false
  try {
    const res = await apiFetch<ApiResponse<Analysis | null>>(
      `/api/lab-intelligence/patient/${patientId}/latest`,
    )
    if (sequence !== loadSequence || props.patientId !== patientId) return
    if (res.success) {
      analysis.value = res.data || null
    } else {
      loadError.value = true
    }
  } catch {
    if (sequence === loadSequence && props.patientId === patientId) loadError.value = true
  } finally {
    if (sequence === loadSequence) loading.value = false
  }
}

async function analyze() {
  if (!props.patientId || analyzing.value) return
  const patientId = props.patientId
  analyzing.value = true
  try {
    const res = await apiFetch<ApiResponse<Analysis>>('/api/lab-intelligence/analyze', {
      method: 'POST',
      body: {
        patientId,
        forceRefresh: true,
      },
    })
    if (props.patientId !== patientId) return
    if (res.success && res.data) {
      analysis.value = res.data
      editMode.value = false
      dismissMode.value = false
      $toast.success(t('labIntelligence.analysisReady'))
    } else {
      $toast.error(res.error || t('labIntelligence.analyzeError'))
    }
  } catch (err: unknown) {
    if (props.patientId !== patientId) return
    const error = err as { data?: { error?: string } }
    $toast.error(error.data?.error || t('labIntelligence.analyzeError'))
  } finally {
    analyzing.value = false
  }
}

async function submitReview(status: 'edited' | 'approved' | 'dismissed') {
  if (!analysis.value || reviewing.value) return
  if (status === 'dismissed' && !dismissReason.value.trim()) {
    $toast.error(t('labIntelligence.review.dismissReason'))
    return
  }
  if (status === 'edited') {
    const report = buildEditedReport()
    if (!report.clinicalSummary || !report.patientExplanation) {
      $toast.error(t('labIntelligence.reviewError'))
      return
    }
  }

  const body: Record<string, unknown> = { status }
  if (status === 'dismissed') {
    body.dismissalReason = dismissReason.value.trim()
  }
  if (status === 'edited' || (status === 'approved' && editMode.value)) {
    body.report = buildEditedReport()
    body.doctorNote = editForm.doctorNote
  }

  reviewing.value = true
  try {
    const res = await apiFetch<ApiResponse<Analysis>>(
      `/api/lab-intelligence/${analysis.value.id}/review`,
      { method: 'POST', body },
    )
    if (res.success && res.data) {
      analysis.value = res.data
      editMode.value = false
      dismissMode.value = false
      dismissReason.value = ''
      const message =
        status === 'approved'
          ? t('labIntelligence.approved')
          : status === 'dismissed'
            ? t('labIntelligence.dismissed')
            : t('labIntelligence.reviewSaved')
      $toast.success(message)
    } else {
      $toast.error(res.error || t('labIntelligence.reviewError'))
    }
  } catch (err: unknown) {
    const error = err as { data?: { error?: string } }
    $toast.error(error.data?.error || t('labIntelligence.reviewError'))
  } finally {
    reviewing.value = false
  }
}

watch(
  () => props.patientId,
  (newId, oldId) => {
    if (newId === oldId) return
    analysis.value = null
    loadError.value = false
    editMode.value = false
    dismissMode.value = false
    dismissReason.value = ''
    if (newId) void loadLatest()
  },
  { immediate: true },
)

defineExpose({ refresh: loadLatest })
</script>
