<template>
  <div class="app-rise">
    <!-- Tool selector -->
    <div class="app-seg ct-tabs">
      <button
        v-for="tool in tools"
        :key="tool.key"
        type="button"
        class="app-seg__btn"
        :class="{ active: activeTool === tool.key }"
        @click="activeTool = tool.key"
      >
        <Icon :name="tool.icon" size="14" />
        {{ tool.label }}
      </button>
    </div>

    <!-- ───────── PCOS ───────── -->
    <template v-if="activeTool === 'pcos'">
      <section class="app-card app-pad ct-card">
        <p class="ct-hint">معیارهای Rotterdam — حداقل ۲ معیار از ۳ مورد لازم است.</p>

        <div class="ct-checks">
          <label class="ct-check"><input v-model="pcos.oligo_anovulation" type="checkbox"> الیگو/آنوولاسیون</label>
          <label class="ct-check"><input v-model="pcos.polycystic_ovaries_us" type="checkbox"> تخمدان پلی‌کیستیک در سونوگرافی</label>
          <label class="ct-check"><input v-model="pcos.hirsutism" type="checkbox"> هیرسوتیسم</label>
          <label class="ct-check"><input v-model="pcos.acne" type="checkbox"> آکنه</label>
          <label class="ct-check"><input v-model="pcos.alopecia" type="checkbox"> آلوپسی</label>
          <label class="ct-check"><input v-model="pcos.acanthosis_nigricans" type="checkbox"> آکانتوزیس نیگریکانس</label>
          <label class="ct-check"><input v-model="pcos.testosterone_elevated" type="checkbox"> تستوسترون بالا</label>
          <label class="ct-check"><input v-model="pcos.dheas_elevated" type="checkbox"> DHEAS بالا</label>
          <label class="ct-check"><input v-model="pcos.free_androgen_index_elevated" type="checkbox"> FAI بالا</label>
        </div>

        <div class="ct-grid">
          <AppField label="سن"><input v-model.number="pcos.age" class="ct-input" type="number" min="10" max="60"></AppField>
          <AppField label="BMI"><input v-model.number="pcos.bmi" class="ct-input" type="number" min="10" max="60" step="0.1"></AppField>
          <AppField label="طول سیکل (روز)"><input v-model.number="pcos.cycle_length_days" class="ct-input" type="number" min="1" max="180"></AppField>
          <AppField label="فولیکول هر تخمدان"><input v-model.number="pcos.follicle_count_per_ovary" class="ct-input" type="number" min="0" max="60"></AppField>
          <AppField label="حجم تخمدان (ml)"><input v-model.number="pcos.ovarian_volume_ml" class="ct-input" type="number" min="0" max="100" step="0.1"></AppField>
        </div>

        <p class="ct-group-label">رد سایر علل</p>
        <div class="ct-checks">
          <label class="ct-check"><input v-model="pcos.excluded_cah" type="checkbox"> CAH رد شد</label>
          <label class="ct-check"><input v-model="pcos.excluded_cushing" type="checkbox"> کوشینگ رد شد</label>
          <label class="ct-check"><input v-model="pcos.excluded_tumor" type="checkbox"> تومور رد شد</label>
        </div>

        <button type="button" class="app-btn app-btn--primary ct-submit" :disabled="loading" @click="assessPcos">
          <Icon v-if="loading" name="lucide:loader-2" size="16" class="app-spin" />
          ارزیابی PCOS
        </button>

        <div v-if="pcosResult" class="ct-result" :class="pcosResult.diagnosed ? 'ct-result--danger' : 'ct-result--success'">
          <div class="ct-result__head">
            <span class="ct-result__badge">{{ pcosResult.diagnosed ? 'تشخیص مثبت' : 'رد شد' }}</span>
            <span class="ct-result__meta">{{ pn(pcosResult.criteriaMet) }} / {{ pn(pcosResult.criteriaRequired) }} معیار</span>
          </div>
          <ul class="ct-criteria">
            <li v-for="c in pcosResult.criteria" :key="c.key" :class="c.met ? 'is-met' : ''">
              <Icon :name="c.met ? 'lucide:check-circle' : 'lucide:circle'" size="15" />
              <span>{{ c.label }}</span>
            </li>
          </ul>
          <p v-if="pcosResult.recommendation" class="ct-result__text">{{ pcosResult.recommendation }}</p>
        </div>
      </section>
    </template>

    <!-- ───────── Menopause ───────── -->
    <template v-else-if="activeTool === 'menopause'">
      <section class="app-card app-pad ct-card">
        <AppField label="سن"><input v-model.number="menopause.age" class="ct-input" type="number" min="20" max="90"></AppField>

        <div class="ct-grid">
          <AppField v-for="s in menopauseSymptoms" :key="s.key" :label="s.label">
            <select v-model.number="menopause[s.key]" class="ct-select">
              <option :value="0">بدون</option>
              <option :value="1">خفیف</option>
              <option :value="2">متوسط</option>
              <option :value="3">شدید</option>
            </select>
          </AppField>
        </div>

        <button type="button" class="app-btn app-btn--primary ct-submit" :disabled="loading" @click="assessMenopause">
          <Icon v-if="loading" name="lucide:loader-2" size="16" class="app-spin" />
          محاسبه امتیاز
        </button>

        <div v-if="menopauseResult" class="ct-result" :class="toneClass(menopauseLevel)">
          <div class="ct-result__head">
            <span class="ct-result__badge">امتیاز {{ pn(menopauseResult.score) }}</span>
            <span class="ct-result__meta">{{ menopauseResult.severity }}</span>
          </div>
          <p class="ct-result__text">{{ menopauseResult.interpretation }}</p>
        </div>
      </section>
    </template>

    <!-- ───────── Bishop ───────── -->
    <template v-else-if="activeTool === 'bishop'">
      <section class="app-card app-pad ct-card">
        <div class="ct-grid">
          <AppField label="اتساع (0-5)"><input v-model.number="bishop.dilation" class="ct-input" type="number" min="0" max="5"></AppField>
          <AppField label="محو شدن (0-3)"><input v-model.number="bishop.effacement" class="ct-input" type="number" min="0" max="3"></AppField>
          <AppField label="استیشن (-3 تا 3)"><input v-model.number="bishop.station" class="ct-input" type="number" min="-3" max="3"></AppField>
          <AppField label="قوام">
            <select v-model="bishop.consistency" class="ct-select">
              <option value="firm">سفت</option>
              <option value="medium">متوسط</option>
              <option value="soft">نرم</option>
            </select>
          </AppField>
          <AppField label="موقعیت">
            <select v-model="bishop.position" class="ct-select">
              <option value="posterior">خلفی</option>
              <option value="mid">میانی</option>
              <option value="anterior">قدامی</option>
            </select>
          </AppField>
        </div>

        <button type="button" class="app-btn app-btn--primary ct-submit" :disabled="loading" @click="assessBishop">
          <Icon v-if="loading" name="lucide:loader-2" size="16" class="app-spin" />
          محاسبه امتیاز بیشاپ
        </button>

        <div v-if="bishopResult" class="ct-result" :class="toneClass(bishopLevel)">
          <div class="ct-result__head">
            <span class="ct-result__badge">امتیاز {{ pn(bishopResult.score) }}</span>
          </div>
          <p class="ct-result__text">{{ bishopResult.interpretation }}</p>
        </div>
      </section>
    </template>

    <!-- ───────── Breast cancer risk ───────── -->
    <template v-else-if="activeTool === 'breast'">
      <section class="app-card app-pad ct-card">
        <div class="ct-grid">
          <AppField label="سن"><input v-model.number="breastCancer.age" class="ct-input" type="number" min="20" max="90"></AppField>
          <AppField label="سن منارک"><input v-model.number="breastCancer.menarche_age" class="ct-input" type="number" min="8" max="20"></AppField>
          <AppField label="سن اولین زایمان">
            <input
              v-model.number="breastCancer.first_live_birth_age"
              class="ct-input"
              type="number"
              min="10"
              max="60"
              :disabled="breastCancer.noLiveBirth"
            >
          </AppField>
          <AppField label="BRCA">
            <select v-model="brcaValue" class="ct-select">
              <option :value="'unknown'">نامشخص</option>
              <option :value="'positive'">مثبت</option>
              <option :value="'negative'">منفی</option>
            </select>
          </AppField>
        </div>

        <div class="ct-checks">
          <label class="ct-check"><input v-model="breastCancer.noLiveBirth" type="checkbox"> بدون زایمان</label>
          <label class="ct-check"><input v-model="breastCancer.family_history_breast_cancer" type="checkbox"> سابقه خانوادگی سرطان سینه</label>
          <label class="ct-check"><input v-model="breastCancer.previous_biopsy" type="checkbox"> بیوپسی قبلی</label>
        </div>

        <button type="button" class="app-btn app-btn--primary ct-submit" :disabled="loading" @click="assessBreastCancer">
          <Icon v-if="loading" name="lucide:loader-2" size="16" class="app-spin" />
          ارزیابی ریسک
        </button>

        <div v-if="breastCancerResult" class="ct-result" :class="toneClass(breastCancerResult.level)">
          <div class="ct-result__head">
            <span class="ct-result__badge">{{ breastCancerResult.risk }}</span>
          </div>
          <p class="ct-result__text">{{ breastCancerResult.interpretation }}</p>
          <p v-if="breastCancerResult.detail" class="ct-result__sub">{{ breastCancerResult.detail }}</p>
        </div>
      </section>
    </template>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed } from 'vue'

definePageMeta({ layout: 'app', appTitle: 'ابزارهای بالینی', appSubtitle: 'ارزیابی‌های کمک‌تشخیصی' })

type ToolKey = 'pcos' | 'menopause' | 'bishop' | 'breast'
type Level = 'success' | 'warning' | 'danger'

interface CriterionDetail { met?: boolean; description?: string }
interface PcosApi {
  criteria_met?: number
  criteria_required?: number
  recommendation?: string
  details?: Record<string, CriterionDetail | undefined>
}
interface MenopauseApi { total_score?: number; severity?: string; interpretation?: string }
interface BishopApi { total_score?: number; interpretation?: string; detail?: string }
interface BreastApi { risk?: string; risk_level?: string; interpretation?: string; detail?: string }

const { apiFetch } = useApi()
const { $toast } = useNuxtApp()
const { pn } = useLang()

const tools = [
  { key: 'pcos' as ToolKey, label: 'PCOS', icon: 'lucide:activity' },
  { key: 'menopause' as ToolKey, label: 'یائسگی', icon: 'lucide:thermometer' },
  { key: 'bishop' as ToolKey, label: 'بیشاپ', icon: 'lucide:baby' },
  { key: 'breast' as ToolKey, label: 'ریسک سینه', icon: 'lucide:heart-pulse' },
]
const activeTool = ref<ToolKey>('pcos')
const loading = ref(false)

const toneClass = (level: Level) =>
  level === 'danger' ? 'ct-result--danger' : level === 'warning' ? 'ct-result--warning' : 'ct-result--success'

// ── PCOS ──────────────────────────────────────────────
const pcos = reactive({
  oligo_anovulation: false,
  polycystic_ovaries_us: false,
  age: 28,
  bmi: 25,
  cycle_length_days: 35,
  hirsutism: false,
  acne: false,
  alopecia: false,
  acanthosis_nigricans: false,
  testosterone_elevated: false,
  dheas_elevated: false,
  free_androgen_index_elevated: false,
  follicle_count_per_ovary: 10,
  ovarian_volume_ml: 8,
  excluded_cah: false,
  excluded_cushing: false,
  excluded_tumor: false,
})

interface PcosResult {
  diagnosed: boolean
  criteriaMet: number
  criteriaRequired: number
  criteria: { key: string; label: string; met: boolean }[]
  recommendation: string
}
const pcosResult = ref<PcosResult | null>(null)

async function assessPcos() {
  loading.value = true
  pcosResult.value = null
  try {
    const res = await apiFetch<{ success: boolean; data: PcosApi }>(
      '/api/clinical/assess/pcos-rotterdam',
      {
        method: 'POST',
        body: {
          ...pcos,
          clinical_hyperandrogenism: pcos.hirsutism || pcos.acne || pcos.alopecia || pcos.acanthosis_nigricans,
          biochemical_hyperandrogenism: pcos.testosterone_elevated || pcos.dheas_elevated || pcos.free_androgen_index_elevated,
        },
      },
    )
    if (!res.success) {
      $toast.error('ارزیابی ناموفق بود')
      return
    }
    const d = res.data
    const met = d.criteria_met ?? 0
    const req = d.criteria_required ?? 2
    pcosResult.value = {
      diagnosed: met >= req,
      criteriaMet: met,
      criteriaRequired: req,
      criteria: [
        { key: 'c1', label: 'الیگو/آنوولاسیون', met: d.details?.criterion_1_oligo_anovulation?.met ?? pcos.oligo_anovulation },
        { key: 'c2', label: 'هیپرآندروژنیسم', met: d.details?.criterion_2_hyperandrogenism?.met ?? false },
        { key: 'c3', label: 'تخمدان پلی‌کیستیک', met: d.details?.criterion_3_polycystic_ovaries?.met ?? pcos.polycystic_ovaries_us },
      ],
      recommendation: d.recommendation || '',
    }
  } catch {
    $toast.error('خطا در ارتباط با سرور')
  } finally {
    loading.value = false
  }
}

// ── Menopause ─────────────────────────────────────────
type MenopauseKey = 'hot_flashes' | 'night_sweats' | 'mood_swings' | 'vaginal_dryness' | 'sleep_disturbance'
const menopauseSymptoms: { key: MenopauseKey; label: string }[] = [
  { key: 'hot_flashes', label: 'گرگرفتگی' },
  { key: 'night_sweats', label: 'عرق شبانه' },
  { key: 'mood_swings', label: 'نوسانات خلقی' },
  { key: 'vaginal_dryness', label: 'خشکی واژن' },
  { key: 'sleep_disturbance', label: 'اختلال خواب' },
]
const menopause = reactive<Record<MenopauseKey, number> & { age: number }>({
  age: 50,
  hot_flashes: 1,
  night_sweats: 1,
  mood_swings: 1,
  vaginal_dryness: 0,
  sleep_disturbance: 1,
})
const menopauseResult = ref<{ score: number; severity: string; interpretation: string } | null>(null)

const menopauseLevel = computed<Level>(() => {
  const s = menopauseResult.value?.score ?? 0
  return s <= 5 ? 'success' : s <= 10 ? 'warning' : 'danger'
})

function localMenopauseSeverity(score: number) {
  if (score <= 5) return 'خفیف'
  if (score <= 10) return 'متوسط'
  if (score <= 15) return 'شدید'
  return 'بسیار شدید'
}

async function assessMenopause() {
  loading.value = true
  menopauseResult.value = null
  const localScore = menopause.hot_flashes + menopause.night_sweats + menopause.mood_swings + menopause.vaginal_dryness + menopause.sleep_disturbance
  try {
    const res = await apiFetch<{ success: boolean; data: MenopauseApi }>(
      '/api/clinical/assess/menopause-score',
      { method: 'POST', body: { ...menopause } },
    )
    const d = res?.data ?? {}
    const score = d.total_score ?? localScore
    const severity = d.severity || localMenopauseSeverity(score)
    menopauseResult.value = { score, severity, interpretation: d.interpretation || `وضعیت ${severity}` }
  } catch {
    menopauseResult.value = {
      score: localScore,
      severity: localMenopauseSeverity(localScore),
      interpretation: `وضعیت ${localMenopauseSeverity(localScore)}`,
    }
  } finally {
    loading.value = false
  }
}

// ── Bishop ────────────────────────────────────────────
const bishop = reactive({ dilation: 0, effacement: 0, station: -3, consistency: 'medium', position: 'mid' })
const bishopResult = ref<{ score: number; interpretation: string } | null>(null)
const bishopLevel = computed<Level>(() => {
  const s = bishopResult.value?.score ?? 0
  return s <= 4 ? 'danger' : s <= 8 ? 'warning' : 'success'
})

async function assessBishop() {
  loading.value = true
  bishopResult.value = null
  try {
    const res = await apiFetch<{ success: boolean; data: BishopApi }>(
      '/api/clinical/assess/bishop-score',
      { method: 'POST', body: { ...bishop } },
    )
    if (!res.success) {
      $toast.error('ارزیابی ناموفق بود')
      return
    }
    const d = res.data
    const score = d.total_score ?? 0
    const interpretation = d.interpretation
      || (score <= 4 ? 'دهانه رحم آماده نیست' : score <= 8 ? 'نسبتاً آماده' : 'آماده برای القا')
    bishopResult.value = { score, interpretation }
  } catch {
    $toast.error('خطا در ارتباط با سرور')
  } finally {
    loading.value = false
  }
}

// ── Breast cancer risk ────────────────────────────────
const breastCancer = reactive({
  age: 40,
  menarche_age: 13,
  first_live_birth_age: null as number | null,
  noLiveBirth: false,
  family_history_breast_cancer: false,
  previous_biopsy: false,
})
const brcaValue = ref<'unknown' | 'positive' | 'negative'>('unknown')

const breastCancerResult = ref<{ risk: string; interpretation: string; detail: string; level: Level } | null>(null)

async function assessBreastCancer() {
  loading.value = true
  breastCancerResult.value = null
  try {
    const res = await apiFetch<{ success: boolean; data: BreastApi }>(
      '/api/clinical/assess/breast-cancer-risk',
      {
        method: 'POST',
        body: {
          age: breastCancer.age,
          menarche_age: breastCancer.menarche_age,
          first_live_birth_age: breastCancer.noLiveBirth ? null : breastCancer.first_live_birth_age,
          family_history_breast_cancer: breastCancer.family_history_breast_cancer,
          previous_biopsy: breastCancer.previous_biopsy,
          brca_mutation: brcaValue.value === 'unknown' ? null : brcaValue.value === 'positive',
        },
      },
    )
    if (!res.success) {
      $toast.error('ارزیابی ناموفق بود')
      return
    }
    const d = res.data
    const risk = d.risk || d.risk_level || '—'
    const norm = String(risk).toLowerCase()
    const level: Level = norm.includes('high') || norm.includes('بالا')
      ? 'danger'
      : norm.includes('moderate') || norm.includes('متوسط')
        ? 'warning'
        : 'success'
    breastCancerResult.value = { risk, interpretation: d.interpretation || '', detail: d.detail || '', level }
  } catch {
    $toast.error('خطا در ارتباط با سرور')
  } finally {
    loading.value = false
  }
}
</script>

<style scoped>
.ct-tabs {
  display: flex;
  width: 100%;
}

.ct-tabs .app-seg__btn {
  flex: 0 0 auto;
  display: inline-flex;
  align-items: center;
  gap: 5px;
}

.ct-card {
  margin-top: 16px;
}

.ct-hint {
  margin: 0 0 14px;
  font-size: 12px;
  color: var(--app-muted);
  line-height: 1.6;
}

.ct-group-label {
  margin: 16px 0 8px;
  font-size: 12px;
  font-weight: 700;
  color: var(--app-text-2);
}

.ct-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
  margin-top: 12px;
}

.ct-checks {
  display: flex;
  flex-direction: column;
  gap: 10px;
  margin-top: 12px;
}

.ct-check {
  display: flex;
  align-items: center;
  gap: 9px;
  font-size: 13.5px;
  color: var(--app-text);
  cursor: pointer;
}

.ct-check input {
  width: 18px;
  height: 18px;
  accent-color: var(--app-brand);
}

.ct-input,
.ct-select {
  width: 100%;
  padding: 11px 12px;
  border-radius: 12px;
  border: 1px solid var(--app-border);
  background: var(--app-surface);
  color: var(--app-text);
  font-family: inherit;
  font-size: 14px;
  outline: none;
}

.ct-input:focus,
.ct-select:focus {
  border-color: var(--app-brand);
  box-shadow: 0 0 0 3px var(--app-brand-soft);
}

.ct-input:disabled {
  opacity: 0.5;
}

.ct-submit {
  margin-top: 18px;
}

.ct-result {
  margin-top: 16px;
  padding: 14px;
  border-radius: 14px;
  border: 1px solid var(--app-border);
}

.ct-result--success { background: var(--app-green-soft); }
.ct-result--warning { background: var(--app-amber-soft); }
.ct-result--danger { background: var(--app-rose-soft); }

.ct-result__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.ct-result__badge {
  font-size: 14px;
  font-weight: 800;
  color: var(--app-text);
}

.ct-result__meta {
  font-size: 12px;
  font-weight: 700;
  color: var(--app-text-2);
}

.ct-criteria {
  list-style: none;
  margin: 12px 0 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 7px;
}

.ct-criteria li {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 13px;
  color: var(--app-text-2);
}

.ct-criteria li.is-met {
  color: var(--app-text);
  font-weight: 700;
}

.ct-result__text {
  margin: 12px 0 0;
  font-size: 13px;
  line-height: 1.7;
  color: var(--app-text);
}

.ct-result__sub {
  margin: 6px 0 0;
  font-size: 12px;
  line-height: 1.6;
  color: var(--app-text-2);
}
</style>
