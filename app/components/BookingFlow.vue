<template>
  <div class="bk" :dir="dir" :lang="lang">
    <!-- Soft ambient wash behind the sheet -->
    <div class="bk-wash" aria-hidden="true" />

    <!-- ── Top bar ───────────────────────────────────────────── -->
    <header class="bk-bar">
      <button type="button" class="bk-bar__back" @click="goBack">
        <svg viewBox="0 0 24 24" width="17" height="17" aria-hidden="true">
          <path
            d="M15 5 8 12l7 7"
            fill="none"
            stroke="currentColor"
            stroke-width="1.9"
            stroke-linecap="round"
            stroke-linejoin="round"
          />
        </svg>
        <span>{{ t('booking.back') }}</span>
      </button>

      <NuxtLink to="/" class="bk-bar__brand">
        <span class="bk-bar__mono">{{ monogram }}</span>
        <span class="bk-bar__name">{{ t('booking.clinicName') }}</span>
      </NuxtLink>

      <button type="button" class="bk-bar__lang" :aria-label="t('booking.switchLanguage')" @click="toggleLang">
        {{ otherLangLabel }}
      </button>
    </header>

    <main class="bk-main">
      <!-- ══════════ Success ══════════ -->
      <section v-if="done" class="bk-done" aria-live="polite">
        <span class="bk-done__ring">
          <svg viewBox="0 0 52 52" width="46" height="46" aria-hidden="true">
            <path
              class="bk-done__check"
              d="M14 27.5 22 35.5 38 18.5"
              fill="none"
              stroke="currentColor"
              stroke-width="3.4"
              stroke-linecap="round"
              stroke-linejoin="round"
            />
          </svg>
        </span>

        <h1 class="bk-done__title">{{ t('booking.doneTitle') }}</h1>
        <p class="bk-done__lead">{{ t('booking.doneLead') }}</p>

        <dl class="bk-receipt">
          <div class="bk-receipt__row">
            <dt>{{ t('booking.summary.doctor') }}</dt>
            <dd>{{ doctorName || '—' }}</dd>
          </div>
          <div class="bk-receipt__row">
            <dt>{{ t('booking.summary.visitType') }}</dt>
            <dd>{{ visitType?.name || '—' }}</dd>
          </div>
          <div class="bk-receipt__row">
            <dt>{{ t('booking.summary.date') }}</dt>
            <dd>{{ selectedDayLabel || '—' }}</dd>
          </div>
          <div class="bk-receipt__row">
            <dt>{{ t('booking.summary.time') }}</dt>
            <dd class="bk-num">{{ timeRange(selectedSlot) }}</dd>
          </div>
        </dl>

        <div class="bk-done__actions">
          <button type="button" class="bk-btn bk-btn--primary" @click="reset">
            {{ t('booking.bookAnother') }}
          </button>
          <button type="button" class="bk-btn bk-btn--quiet" @click="goHome">
            {{ t('booking.backHome') }}
          </button>
        </div>
      </section>

      <!-- ══════════ Booking flow ══════════ -->
      <div v-else class="bk-sheet">
        <!-- Progress -->
        <div
          class="bk-progress"
          role="progressbar"
          :aria-label="t('booking.progressLabel')"
          :aria-valuemin="1"
          :aria-valuemax="totalSteps"
          :aria-valuenow="stepIndex + 1"
          :aria-valuetext="t('booking.stepLabel', { current: pn(stepIndex + 1), total: pn(totalSteps) })"
        >
          <span
            v-for="n in totalSteps"
            :key="n"
            class="bk-progress__seg"
            :class="{ 'is-on': n <= stepIndex + 1 }"
          />
        </div>

        <!-- Headline -->
        <header class="bk-head">
          <Transition name="bk-fade" mode="out-in">
            <div :key="step">
              <h1 class="bk-title">{{ heading }}</h1>
              <p class="bk-lead">{{ lead }}</p>
            </div>
          </Transition>
        </header>

        <p class="bk-sr" aria-live="polite">
          {{ t('booking.stepLabel', { current: pn(stepIndex + 1), total: pn(totalSteps) }) }}
        </p>

        <!-- Panel -->
        <Transition name="bk-swap" mode="out-in" @after-enter="focusPanel">
          <section :key="step" ref="panelEl" class="bk-panel" tabindex="-1">

            <!-- ─── Service ─────────────────────────────────── -->
            <template v-if="step === 'service'">
              <div v-if="servicesLoading" class="bk-stack" aria-busy="true">
                <div v-for="n in 4" :key="n" class="bk-skel" />
              </div>

              <div v-else-if="servicesError" class="bk-empty">
                <p class="bk-empty__title">{{ t('booking.loadFailed') }}</p>
                <p class="bk-empty__lead">{{ servicesError }}</p>
                <button type="button" class="bk-btn bk-btn--quiet" @click="fetchServices">
                  {{ t('booking.retry') }}
                </button>
              </div>

              <div v-else-if="!bookableServices.length" class="bk-empty">
                <p class="bk-empty__title">{{ t('booking.noServices') }}</p>
                <p class="bk-empty__lead">{{ t('booking.noServicesLead') }}</p>
              </div>

              <ul v-else class="bk-stack">
                <li v-for="group in bookableServices" :key="group.name">
                  <button type="button" class="bk-row" @click="pickService(group)">
                    <span class="bk-row__body">
                      <span class="bk-row__title">{{ group.name }}</span>
                      <span class="bk-row__meta">
                        {{ doctorCountLabel(group.doctors.length) }}
                        <template v-if="priceRange(group.doctors)">
                          · {{ priceRange(group.doctors) }}
                        </template>
                      </span>
                    </span>
                    <span class="bk-row__chevron" aria-hidden="true">
                      <svg viewBox="0 0 24 24" width="18" height="18">
                        <path
                          d="M9 5l7 7-7 7"
                          fill="none"
                          stroke="currentColor"
                          stroke-width="1.9"
                          stroke-linecap="round"
                          stroke-linejoin="round"
                        />
                      </svg>
                    </span>
                  </button>
                </li>
              </ul>
            </template>

            <!-- ─── Doctor ──────────────────────────────────── -->
            <template v-else-if="step === 'doctor'">
              <ul class="bk-stack">
                <li v-for="doc in serviceDoctors" :key="doc.doctorId + doc.visitTypeId">
                  <button type="button" class="bk-row bk-row--person" @click="pickDoctor(doc)">
                    <span
                      class="bk-avatar"
                      :style="{ background: doc.color || undefined, color: doc.onColor }"
                      aria-hidden="true"
                    >{{ initials(doc.doctorName) }}</span>
                    <span class="bk-row__body">
                      <span class="bk-row__title">{{ doc.doctorName }}</span>
                      <span class="bk-row__meta">
                        {{ metaFor(doc.doctorId)?.specialty || doc.name }}
                        · {{ durationLabel(doc.durationMinutes) }}
                      </span>
                    </span>
                    <span class="bk-row__chevron" aria-hidden="true">
                      <svg viewBox="0 0 24 24" width="18" height="18">
                        <path
                          d="M9 5l7 7-7 7"
                          fill="none"
                          stroke="currentColor"
                          stroke-width="1.9"
                          stroke-linecap="round"
                          stroke-linejoin="round"
                        />
                      </svg>
                    </span>
                  </button>
                </li>
              </ul>
            </template>

            <!-- ─── Date & time ─────────────────────────────── -->
            <template v-else-if="step === 'time'">
              <!-- Visit type (only when the doctor offers more than one) -->
              <div v-if="visitTypes.length > 1" class="bk-block">
                <p class="bk-label">{{ t('booking.selectVisitType') }}</p>
                <div class="bk-chips">
                  <button
                    v-for="vt in visitTypes"
                    :key="vt.id"
                    type="button"
                    class="bk-chip"
                    :class="{ 'is-on': visitTypeId === vt.id }"
                    :aria-pressed="visitTypeId === vt.id"
                    @click="visitTypeId = vt.id"
                  >
                    {{ vt.name }}
                  </button>
                </div>
              </div>

              <!-- Date strip -->
              <div class="bk-block">
                <p class="bk-label">{{ t('booking.dateLabel') }}</p>

                <div class="bk-days" role="group" :aria-label="t('booking.dateLabel')">
                  <button
                    v-for="day in dayCells"
                    :key="day.gregorian"
                    type="button"
                    class="bk-day"
                    :class="{ 'is-on': selectedDay === day.gregorian, 'is-off': day.known && !day.hasSlots }"
                    :disabled="day.known && !day.hasSlots"
                    :aria-pressed="selectedDay === day.gregorian"
                    :aria-label="day.longLabel"
                    @click="selectDay(day.gregorian)"
                  >
                    <span class="bk-day__week">{{ day.shortLabel }}</span>
                    <span class="bk-day__num bk-num">{{ pn(day.dayNumber) }}</span>
                    <span v-if="day.hasSlots" class="bk-day__dot" aria-hidden="true" />
                  </button>
                </div>

                <button
                  v-if="!availabilityLoading"
                  type="button"
                  class="bk-more"
                  @click="extendWindow"
                >
                  {{ t('booking.moreDates') }}
                </button>
              </div>

              <!-- Time grid -->
              <div class="bk-block">
                <p class="bk-label">
                  {{ t('booking.timeLabel') }}
                  <span v-if="selectedDayLabel" class="bk-label__aside">· {{ selectedDayLabel }}</span>
                </p>

                <div v-if="!availabilityLoaded || slotsLoading" class="bk-stack" aria-busy="true">
                  <div class="bk-skel bk-skel--short" />
                  <div class="bk-skel bk-skel--short" />
                </div>

                <div v-else-if="!availableDayCount" class="bk-empty bk-empty--inline">
                  <p class="bk-empty__title">{{ t('booking.availabilityEmpty') }}</p>
                  <p class="bk-empty__lead">{{ t('booking.availabilityEmptyDesc') }}</p>
                </div>

                <div v-else-if="slotsError" class="bk-empty bk-empty--inline">
                  <p class="bk-empty__lead">{{ slotsError }}</p>
                  <button type="button" class="bk-btn bk-btn--quiet" @click="fetchSlots">
                    {{ t('booking.retry') }}
                  </button>
                </div>

                <div v-else-if="!slotGroups.length" class="bk-empty bk-empty--inline">
                  <p class="bk-empty__title">{{ t('booking.noTimesTitle') }}</p>
                  <p class="bk-empty__lead">{{ t('booking.noTimesDesc') }}</p>
                </div>

                <div v-else class="bk-times">
                  <div v-for="group in slotGroups" :key="group.key" class="bk-timegroup">
                    <p class="bk-timegroup__label">{{ group.label }}</p>
                    <div class="bk-chips">
                      <button
                        v-for="slot in group.slots"
                        :key="slot.startTime"
                        type="button"
                        class="bk-chip bk-chip--time bk-num"
                        :class="{ 'is-on': selectedSlot?.startTime === slot.startTime }"
                        :aria-pressed="selectedSlot?.startTime === slot.startTime"
                        @click="selectSlot(slot)"
                      >
                        {{ pn(slot.startTime) }}
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </template>

            <!-- ─── Details ─────────────────────────────────── -->
            <template v-else>
              <div class="bk-summary">
                <p class="bk-summary__label">{{ t('booking.summaryHeading') }}</p>
                <dl class="bk-summary__grid">
                  <div>
                    <dt>{{ t('booking.summary.doctor') }}</dt>
                    <dd>{{ doctorName || '—' }}</dd>
                  </div>
                  <div>
                    <dt>{{ t('booking.summary.visitType') }}</dt>
                    <dd>{{ visitType?.name || '—' }}</dd>
                  </div>
                  <div>
                    <dt>{{ t('booking.summary.date') }}</dt>
                    <dd>{{ selectedDayLabel || '—' }}</dd>
                  </div>
                  <div>
                    <dt>{{ t('booking.summary.time') }}</dt>
                    <dd class="bk-num">{{ timeRange(selectedSlot) }}</dd>
                  </div>
                </dl>
                <button type="button" class="bk-summary__edit" @click="goTo('time')">
                  {{ t('booking.editSelection') }}
                </button>
              </div>

              <div class="bk-fields">
                <label class="bk-field">
                  <span class="bk-field__label">{{ t('booking.firstName') }}</span>
                  <input
                    v-model="form.firstName"
                    class="bk-field__input"
                    :class="{ 'is-err': errors.firstName }"
                    type="text"
                    autocomplete="given-name"
                    :placeholder="t('booking.firstNamePlaceholder')"
                    :aria-invalid="!!errors.firstName"
                    @blur="touch('firstName')"
                  >
                  <span v-if="errors.firstName" class="bk-field__err">{{ errors.firstName }}</span>
                </label>

                <label class="bk-field">
                  <span class="bk-field__label">{{ t('booking.lastName') }}</span>
                  <input
                    v-model="form.lastName"
                    class="bk-field__input"
                    :class="{ 'is-err': errors.lastName }"
                    type="text"
                    autocomplete="family-name"
                    :placeholder="t('booking.lastNamePlaceholder')"
                    :aria-invalid="!!errors.lastName"
                    @blur="touch('lastName')"
                  >
                  <span v-if="errors.lastName" class="bk-field__err">{{ errors.lastName }}</span>
                </label>

                <label class="bk-field">
                  <span class="bk-field__label">{{ t('booking.nationalId') }}</span>
                  <input
                    :value="form.nationalId"
                    class="bk-field__input bk-num"
                    :class="{ 'is-err': errors.nationalId }"
                    type="text"
                    inputmode="numeric"
                    autocomplete="off"
                    maxlength="10"
                    dir="ltr"
                    :placeholder="t('booking.nationalIdPlaceholder')"
                    :aria-invalid="!!errors.nationalId"
                    @input="onNationalIdInput"
                    @blur="touch('nationalId')"
                  >
                  <span v-if="errors.nationalId" class="bk-field__err">{{ errors.nationalId }}</span>
                </label>

                <label class="bk-field">
                  <span class="bk-field__label">{{ t('booking.phone') }}</span>
                  <input
                    :value="form.phone"
                    class="bk-field__input bk-num"
                    :class="{ 'is-err': errors.phone }"
                    type="tel"
                    inputmode="tel"
                    autocomplete="tel"
                    maxlength="20"
                    dir="ltr"
                    :placeholder="t('booking.phonePlaceholder')"
                    :aria-invalid="!!errors.phone"
                    @input="onPhoneInput"
                    @blur="touch('phone')"
                  >
                  <span v-if="errors.phone" class="bk-field__err">{{ errors.phone }}</span>
                </label>
              </div>
            </template>
          </section>
        </Transition>

        <!-- Action -->
        <footer v-if="step === 'details'" class="bk-actions">
          <button
            type="button"
            class="bk-btn bk-btn--primary bk-btn--wide"
            :disabled="submitting"
            @click="submit"
          >
            <span v-if="!submitting">{{ t('booking.confirmBooking') }}</span>
            <span v-else class="bk-btn__busy">
              <span class="bk-spinner" aria-hidden="true" />
              {{ t('booking.submitting') }}
            </span>
          </button>
          <p class="bk-disclaimer">{{ t('booking.disclaimer') }}</p>
        </footer>
      </div>
    </main>
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, onMounted, reactive, ref, watch } from 'vue'
import moment from 'moment-jalaali'
import { useLang } from '~/composables/useLang'
import { useFormatting } from '~/composables/useFormatting'

/* ════════════════════════════════════════════════════════════
   Setup
   ════════════════════════════════════════════════════════════ */

const props = defineProps<{
  initialDoctorId?: string
  initialVisitTypeId?: string
}>()

const { t, locale } = useI18n()
const router = useRouter()
const { apiFetch } = useApi()
const { $toast } = useNuxtApp()
const { pn, lang, toggleLang } = useLang()
const { formatPrice } = useFormatting()

const dir = computed(() => (lang.value === 'fa' ? 'rtl' : 'ltr'))
/** Compact ISO-style switch label; the full wording lives in the aria-label. */
const otherLangLabel = computed(() => (lang.value === 'fa' ? 'EN' : 'FA'))
const monogram = computed(() => (t('booking.clinicName') || 'H').trim().charAt(0).toUpperCase())

const doctorLocked = computed(() => Boolean(props.initialDoctorId))

/* ════════════════════════════════════════════════════════════
   Types
   ════════════════════════════════════════════════════════════ */

type StepKey = 'service' | 'doctor' | 'time' | 'details'

interface ServiceDoctor {
  doctorId: string
  doctorName: string
  visitTypeId: string
  name: string
  description: string | null
  durationMinutes: number
  price: string | null
  color: string | null
  onColor: string
}

interface ServiceGroup {
  name: string
  doctors: ServiceDoctor[]
}

interface DoctorMeta {
  id: string
  fullName: string | null
  specialty: string | null
}

interface VisitType {
  id: string
  name: string
  durationMinutes: number
  price: string | number | null
}

interface Slot {
  startTime: string
  endTime: string
}

interface DayCell {
  gregorian: string
  dayNumber: number
  shortLabel: string
  longLabel: string
  hasSlots: boolean
  known: boolean
}

interface ApiServiceDoctor {
  doctorId: string
  doctorName: string
  visitTypeId: string
  name: string
  description?: string | null
  duration_minutes?: number
  durationMinutes?: number
  price?: string | number | null
  color?: string | null
}

interface ApiServiceGroup {
  name: string
  doctors?: ApiServiceDoctor[]
}

interface ApiDoctor {
  id: string
  fullName: string | null
  specialty?: string | null
}

interface ApiVisitType {
  id: string
  name: string
  description?: string | null
  duration_minutes?: number
  durationMinutes?: number
  price?: string | number | null
  is_active?: boolean
  isActive?: boolean
}

interface Envelope<T> {
  success: boolean
  data?: T
}

/* ════════════════════════════════════════════════════════════
   Step machine
   ════════════════════════════════════════════════════════════ */

const step = ref<StepKey>(doctorLocked.value ? 'time' : 'service')

/** The doctor chooser disappears when the chosen service has one doctor. */
const visibleSteps = computed<StepKey[]>(() => {
  if (doctorLocked.value) return ['time', 'details']
  const base: StepKey[] = ['service', 'doctor', 'time', 'details']
  const single = selectedService.value && selectedService.value.doctors.length === 1
  return single ? base.filter((s) => s !== 'doctor') : base
})

const stepIndex = computed(() => Math.max(0, visibleSteps.value.indexOf(step.value)))
const totalSteps = computed(() => visibleSteps.value.length)

const canOpen: Record<StepKey, () => boolean> = {
  service: () => true,
  doctor: () => Boolean(selectedService.value),
  time: () => Boolean(activeDoctorId.value),
  details: () => Boolean(selectedSlot.value && activeDoctorId.value && visitTypeId.value),
}

function goTo(key: StepKey) {
  if (visibleSteps.value.includes(key) && canOpen[key]()) step.value = key
}

function next() {
  const list = visibleSteps.value
  const index = list.indexOf(step.value)
  const target = index >= 0 ? list[index + 1] : undefined
  if (target) step.value = target
}

function goBack() {
  const list = visibleSteps.value
  const index = list.indexOf(step.value)
  if (index > 0) {
    step.value = list[index - 1]!
    return
  }
  goHome()
}

function goHome() {
  if (typeof window !== 'undefined' && window.history.length > 1) router.back()
  else navigateTo('/')
}

const heading = computed(() => {
  switch (step.value) {
    case 'service': return t('booking.chooseServiceTitle')
    case 'doctor': return t('booking.chooseDoctorTitle')
    case 'time': return t('booking.chooseTimeTitle')
    default: return t('booking.detailsTitle')
  }
})

const lead = computed(() => {
  switch (step.value) {
    case 'service': return t('booking.chooseServiceLead')
    case 'doctor': return t('booking.chooseDoctorLead')
    case 'time': return t('booking.chooseTimeLead')
    default: return t('booking.detailsLead')
  }
})

/* ════════════════════════════════════════════════════════════
   Selection state
   ════════════════════════════════════════════════════════════ */

const services = ref<ServiceGroup[]>([])
const servicesLoading = ref(true)
const servicesError = ref('')
const selectedService = ref<ServiceGroup | null>(null)
const selectedDoctor = ref<ServiceDoctor | null>(null)
const doctorMeta = ref<Record<string, DoctorMeta>>({})
const lockedDoctorName = ref('')

const visitTypes = ref<VisitType[]>([])
const visitTypeId = ref('')

const selectedDay = ref('')
const slots = ref<Slot[]>([])
const selectedSlot = ref<Slot | null>(null)
const slotsLoading = ref(false)
const slotsError = ref('')

const availability = reactive(new Map<string, boolean>())
const availabilityLoading = ref(false)
/** False until the first availability pass finishes, so SSR and the client agree. */
const availabilityLoaded = ref(false)
const windowCount = ref(14)

const submitting = ref(false)
const done = ref(false)
const panelEl = ref<HTMLElement | null>(null)

const form = ref({ firstName: '', lastName: '', nationalId: '', phone: '' })

/* ════════════════════════════════════════════════════════════
   Derived
   ════════════════════════════════════════════════════════════ */

const bookableServices = computed(() => services.value.filter((group) => group.doctors.length > 0))
const serviceDoctors = computed(() => selectedService.value?.doctors ?? [])

const activeDoctorId = computed(
  () => selectedDoctor.value?.doctorId ?? props.initialDoctorId ?? '',
)

const doctorName = computed(
  () => selectedDoctor.value?.doctorName || lockedDoctorName.value || '',
)

const visitType = computed(
  () => visitTypes.value.find((vt) => vt.id === visitTypeId.value) ?? null,
)

const selectedDayDate = computed(() =>
  selectedDay.value ? new Date(`${selectedDay.value}T00:00:00`) : null,
)

/**
 * The clinic runs on the Jalali calendar, so the long label must be Jalali in
 * both locales. ICU's own ordering for `fa-IR` puts the year first, which reads
 * unnaturally, so the parts are composed explicitly.
 */
const JALALI_MONTHS = {
  fa: [
    'فروردین', 'اردیبهشت', 'خرداد', 'تیر', 'مرداد', 'شهریور',
    'مهر', 'آبان', 'آذر', 'دی', 'بهمن', 'اسفند',
  ],
  en: [
    'Farvardin', 'Ordibehesht', 'Khordad', 'Tir', 'Mordad', 'Shahrivar',
    'Mehr', 'Aban', 'Azar', 'Dey', 'Bahman', 'Esfand',
  ],
}

function formatLongDate(date: Date, withYear: boolean): string {
  const jalali = moment(date)
  const isFa = lang.value === 'fa'
  const weekday = new Intl.DateTimeFormat(isFa ? 'fa-IR' : 'en-US', { weekday: 'long' }).format(date)
  const month = JALALI_MONTHS[isFa ? 'fa' : 'en'][jalali.jMonth()]!
  const day = jalali.jDate()
  const year = jalali.jYear()

  if (isFa) {
    return withYear
      ? `${weekday} ${pn(day)} ${month} ${pn(year)}`
      : `${weekday} ${pn(day)} ${month}`
  }

  return withYear ? `${weekday}, ${month} ${day}, ${year}` : `${weekday}, ${month} ${day}`
}

const selectedDayLabel = computed(() =>
  selectedDayDate.value ? formatLongDate(selectedDayDate.value, true) : '',
)

const availableDayCount = computed(
  () => dayCells.value.filter((day) => day.hasSlots).length,
)

const slotGroups = computed(() => {
  const buckets: Record<'morning' | 'afternoon' | 'evening', Slot[]> = {
    morning: [],
    afternoon: [],
    evening: [],
  }
  for (const slot of slots.value) {
    const hour = Number(slot.startTime.slice(0, 2))
    if (hour < 12) buckets.morning.push(slot)
    else if (hour < 17) buckets.afternoon.push(slot)
    else buckets.evening.push(slot)
  }

  return [
    { key: 'morning', label: t('booking.morning'), slots: buckets.morning },
    { key: 'afternoon', label: t('booking.afternoon'), slots: buckets.afternoon },
    { key: 'evening', label: t('booking.evening'), slots: buckets.evening },
  ].filter((group) => group.slots.length > 0)
})

/* ─── Day strip ─── */

const dayFormatter = computed(
  () => new Intl.DateTimeFormat(locale.value === 'fa' ? 'fa-IR' : 'en-US', { weekday: 'short' }),
)

const dayCells = computed<DayCell[]>(() => {
  const today = startOfToday()
  const cells: DayCell[] = []

  for (let offset = 0; offset < windowCount.value; offset += 1) {
    const date = new Date(today)
    date.setDate(date.getDate() + offset)
    const gregorian = toDateStr(date)
    const known = availability.has(gregorian)
    const hasSlots = availability.get(gregorian) === true

    let shortLabel = dayFormatter.value.format(date)
    if (offset === 0) shortLabel = t('booking.today')
    else if (offset === 1) shortLabel = t('booking.tomorrow')

    cells.push({
      gregorian,
      dayNumber: moment(date).jDate(),
      shortLabel,
      longLabel: formatLongDate(date, false),
      hasSlots,
      known,
    })
  }

  return cells
})

/* ════════════════════════════════════════════════════════════
   Formatting helpers
   ════════════════════════════════════════════════════════════ */

function startOfToday(): Date {
  const date = new Date()
  date.setHours(0, 0, 0, 0)
  return date
}

function toDateStr(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${date.getFullYear()}-${month}-${day}`
}

function initials(name: string): string {
  const parts = (name || '').trim().split(/\s+/).filter(Boolean)
  if (parts.length >= 2) return (parts[0]![0]! + parts[1]![0]!).toUpperCase()
  return (name || 'DR').slice(0, 2).toUpperCase()
}

/** Persian and Arabic keyboards emit non-ASCII digits; the API only accepts ASCII. */
function toAsciiDigits(value: string): string {
  return value
    .replace(/[\u06F0-\u06F9]/g, (digit) => String(digit.charCodeAt(0) - 0x06f0))
    .replace(/[\u0660-\u0669]/g, (digit) => String(digit.charCodeAt(0) - 0x0660))
}

function durationLabel(minutes: number): string {
  return t('booking.durationShort', { count: pn(minutes) })
}

function doctorCountLabel(count: number): string {
  return count === 1
    ? t('booking.serviceDoctorOne')
    : t('booking.serviceDoctors', { count: pn(count) })
}

function priceRange(doctors: ServiceDoctor[]): string {
  const prices = doctors
    .map((doc) => Number(doc.price))
    .filter((value) => Number.isFinite(value) && value > 0)
  if (!prices.length) return ''
  const lowest = Math.min(...prices)
  return t('booking.feeFrom', { price: formatPrice(lowest) })
}

function timeRange(slot: Slot | null): string {
  if (!slot) return '—'
  return `${pn(slot.startTime)} ${t('booking.timeTo')} ${pn(slot.endTime)}`
}

function metaFor(doctorId: string): DoctorMeta | undefined {
  return doctorMeta.value[doctorId]
}

/** Doctors carry their own brand colour; pick readable initials ink from it. */
function readableInkOn(hex: string | null): string {
  if (!hex) return '#ffffff'
  const raw = hex.replace('#', '')
  const full = raw.length === 3 ? raw.split('').map((c) => c + c).join('') : raw.slice(0, 6)
  if (full.length !== 6) return '#ffffff'

  const channel = (offset: number) => {
    const value = parseInt(full.slice(offset, offset + 2), 16) / 255
    return value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4
  }
  const luminance = 0.2126 * channel(0) + 0.7152 * channel(2) + 0.0722 * channel(4)
  return luminance > 0.42 ? '#1d1d1f' : '#ffffff'
}

function normalizeColor(color: string | null | undefined): string | null {
  return color && /^#(?:[0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i.test(color) ? color : null
}

function extractError(err: unknown, fallbackKey: string): string {
  const data = (err as { data?: { error?: string; message?: string } })?.data
  return data?.error || data?.message || t(fallbackKey)
}

async function pool<T>(items: T[], limit: number, worker: (item: T) => Promise<void>) {
  let cursor = 0
  const size = Math.max(1, Math.min(limit, items.length))
  await Promise.all(
    Array.from({ length: size }, async () => {
      while (cursor < items.length) {
        const item = items[cursor++]
        if (item !== undefined) await worker(item)
      }
    }),
  )
}

/* ════════════════════════════════════════════════════════════
   Validation
   ════════════════════════════════════════════════════════════ */

type FieldKey = 'firstName' | 'lastName' | 'nationalId' | 'phone'

const errors = ref<Record<FieldKey, string>>({
  firstName: '',
  lastName: '',
  nationalId: '',
  phone: '',
})

const touched = ref<Record<FieldKey, boolean>>({
  firstName: false,
  lastName: false,
  nationalId: false,
  phone: false,
})

const nationalIdDigits = computed(() => toAsciiDigits(form.value.nationalId).replace(/\D/g, ''))
const phoneDigits = computed(() => toAsciiDigits(form.value.phone).replace(/\D/g, ''))

function validateField(field: FieldKey): string {
  switch (field) {
    case 'firstName':
      return form.value.firstName.trim() ? '' : t('booking.firstNameRequired')
    case 'lastName':
      return form.value.lastName.trim() ? '' : t('booking.lastNameRequired')
    case 'nationalId':
      if (!nationalIdDigits.value) return t('booking.nationalIdRequired')
      if (nationalIdDigits.value.length !== 10) return t('booking.nationalIdLength')
      return ''
    case 'phone': {
      if (!phoneDigits.value) return t('booking.phoneRequired')
      const local = phoneDigits.value.replace(/^0098/, '').replace(/^98/, '')
      return /^09\d{9}$/.test(local) ? '' : t('booking.phoneInvalid')
    }
  }
}

function touch(field: FieldKey) {
  touched.value[field] = true
  errors.value[field] = validateField(field)
}

function validateAll(): boolean {
  let valid = true
  for (const field of Object.keys(errors.value) as FieldKey[]) {
    touched.value[field] = true
    const message = validateField(field)
    errors.value[field] = message
    if (message) valid = false
  }
  return valid
}

function onNationalIdInput(event: Event) {
  const raw = (event.target as HTMLInputElement).value
  form.value.nationalId = toAsciiDigits(raw).replace(/\D/g, '').slice(0, 10)
  if (touched.value.nationalId) errors.value.nationalId = validateField('nationalId')
}

function onPhoneInput(event: Event) {
  const raw = (event.target as HTMLInputElement).value
  form.value.phone = toAsciiDigits(raw).replace(/[^\d+]/g, '').slice(0, 20)
  if (touched.value.phone) errors.value.phone = validateField('phone')
}

/* ════════════════════════════════════════════════════════════
   Data loading
   ════════════════════════════════════════════════════════════ */

async function fetchServices() {
  servicesLoading.value = true
  servicesError.value = ''
  try {
    const res = await apiFetch<Envelope<ApiServiceGroup[]>>('/api/booking/services')
    services.value = (res?.data ?? []).map((group) => ({
      name: group.name,
      doctors: (group.doctors ?? []).map((doc) => {
        const color = normalizeColor(doc.color)
        return {
          doctorId: doc.doctorId,
          doctorName: doc.doctorName,
          visitTypeId: doc.visitTypeId,
          name: doc.name,
          description: doc.description ?? null,
          durationMinutes: doc.duration_minutes || doc.durationMinutes || 30,
          price: doc.price === undefined || doc.price === null ? null : String(doc.price),
          color,
          onColor: readableInkOn(color),
        }
      }),
    }))
  } catch (err) {
    servicesError.value = extractError(err, 'booking.fetchServicesError')
  } finally {
    servicesLoading.value = false
  }
}

/** Specialty is decorative; a failure must never block booking. */
async function fetchDoctorMeta() {
  try {
    const res = await apiFetch<Envelope<ApiDoctor[]>>('/api/booking/doctors')
    const map: Record<string, DoctorMeta> = {}
    for (const doctor of res?.data ?? []) {
      map[doctor.id] = {
        id: doctor.id,
        fullName: doctor.fullName,
        specialty: doctor.specialty ?? null,
      }
    }
    doctorMeta.value = map

    if (doctorLocked.value && props.initialDoctorId) {
      lockedDoctorName.value = map[props.initialDoctorId]?.fullName ?? ''
    }
  } catch {
    /* decorative only */
  }
}

async function loadVisitTypes(doctorId: string) {
  try {
    const res = await apiFetch<Envelope<ApiVisitType[]>>(`/api/visit-types/${doctorId}`)
    visitTypes.value = (res?.data ?? [])
      .filter((vt) => (vt.is_active ?? vt.isActive ?? true) === true)
      .map((vt) => ({
        id: vt.id,
        name: vt.name,
        durationMinutes: vt.duration_minutes || vt.durationMinutes || 30,
        price: vt.price ?? null,
      }))

    const preferred = props.initialVisitTypeId
      ? visitTypes.value.find((vt) => vt.id === props.initialVisitTypeId)
      : undefined
    visitTypeId.value = preferred?.id ?? visitTypes.value[0]?.id ?? ''
  } catch {
    visitTypes.value = []
    visitTypeId.value = ''
  }
}

/** Fetches availability for the visible window, a few days at a time. */
async function loadAvailability() {
  const doctorId = activeDoctorId.value
  if (!doctorId) return

  const pending = dayCells.value.filter((day) => !availability.has(day.gregorian))
  if (!pending.length) {
    availabilityLoaded.value = true
    autoSelectDay()
    return
  }

  availabilityLoading.value = true
  await pool(pending, 6, async (day) => {
    try {
      const res = await apiFetch<{ success: boolean; data?: Slot[] }>(
        `/api/booking/slots/${doctorId}?date=${day.gregorian}`,
      )
      availability.set(day.gregorian, Boolean(res?.success && (res.data?.length ?? 0) > 0))
    } catch {
      availability.set(day.gregorian, false)
    }
  })
  availabilityLoading.value = false
  availabilityLoaded.value = true

  autoSelectDay()
}

/** Opens the first bookable day so the time grid is never blank on arrival. */
function autoSelectDay() {
  if (selectedDay.value && availability.get(selectedDay.value) !== false) return
  const firstOpen = dayCells.value.find((day) => day.hasSlots)
  if (firstOpen) selectDay(firstOpen.gregorian)
}

let slotsToken = 0

async function fetchSlots() {
  const doctorId = activeDoctorId.value
  if (!doctorId || !selectedDay.value) return

  const token = ++slotsToken
  slotsLoading.value = true
  slotsError.value = ''

  try {
    const res = await apiFetch<{ success: boolean; data?: Slot[] }>(
      `/api/booking/slots/${doctorId}?date=${selectedDay.value}`,
    )
    if (token !== slotsToken) return
    slots.value = res?.success ? (res.data ?? []) : []
    availability.set(selectedDay.value, slots.value.length > 0)
  } catch (err) {
    if (token !== slotsToken) return
    slots.value = []
    slotsError.value = extractError(err, 'booking.fetchSlotsError')
  } finally {
    if (token === slotsToken) slotsLoading.value = false
  }
}

/* ════════════════════════════════════════════════════════════
   Interactions
   ════════════════════════════════════════════════════════════ */

function pickService(group: ServiceGroup) {
  selectedService.value = group
  selectedDoctor.value = null
  selectedSlot.value = null

  const [onlyDoctor] = group.doctors
  if (group.doctors.length === 1 && onlyDoctor) {
    adoptDoctor(onlyDoctor)
    step.value = 'time'
    return
  }

  step.value = 'doctor'
}

function pickDoctor(doc: ServiceDoctor) {
  adoptDoctor(doc)
  step.value = 'time'
}

/**
 * Locks in the doctor plus the visit type that doctor performs. Changing
 * doctor invalidates every availability fact we already fetched.
 */
function adoptDoctor(doc: ServiceDoctor) {
  const changed = selectedDoctor.value?.doctorId !== doc.doctorId

  selectedDoctor.value = doc
  visitTypes.value = [
    {
      id: doc.visitTypeId,
      name: doc.name,
      durationMinutes: doc.durationMinutes,
      price: doc.price,
    },
  ]
  visitTypeId.value = doc.visitTypeId

  if (changed) {
    selectedSlot.value = null
    selectedDay.value = ''
    slots.value = []
    availability.clear()
    availabilityLoaded.value = false
    windowCount.value = 14
  }
}

function selectDay(gregorian: string) {
  if (selectedDay.value === gregorian) return
  selectedDay.value = gregorian
  selectedSlot.value = null
}

function selectSlot(slot: Slot) {
  selectedSlot.value = slot
  next()
}

function extendWindow() {
  windowCount.value += 14
  void loadAvailability()
}

/* ════════════════════════════════════════════════════════════
   Submit
   ════════════════════════════════════════════════════════════ */

async function submit() {
  if (submitting.value) return
  if (!validateAll()) {
    await nextTick()
    document.querySelector<HTMLElement>('.bk-field__input.is-err')?.focus()
    return
  }

  const doctorId = activeDoctorId.value
  const slot = selectedSlot.value
  const typeId = visitTypeId.value
  if (!doctorId || !slot || !typeId || !selectedDay.value) return

  submitting.value = true
  try {
    const res = await apiFetch<{ success?: boolean }>('/api/booking/appointments', {
      method: 'POST',
      body: {
        doctorId,
        appointmentDate: selectedDay.value,
        startTime: slot.startTime,
        endTime: slot.endTime,
        visitTypeId: typeId,
        patientFirstName: form.value.firstName.trim(),
        patientLastName: form.value.lastName.trim(),
        patientNationalId: nationalIdDigits.value,
        patientPhone: phoneDigits.value,
      },
    })

    if (res && res.success === false) throw new Error('booking-failed')

    done.value = true
    $toast.success(t('booking.bookingSuccessDetail'))
    await nextTick()
    window.scrollTo({ top: 0, behavior: 'smooth' })
  } catch (err) {
    const conflict = /already booked|ConflictError/i.test(
      (err as { data?: { error?: string } })?.data?.error ?? '',
    )
    $toast.error(conflict ? t('booking.slotTaken') : extractError(err, 'booking.bookingError'))

    if (conflict) {
      selectedSlot.value = null
      availability.delete(selectedDay.value)
      void fetchSlots()
    }
  } finally {
    submitting.value = false
  }
}

function reset() {
  done.value = false
  selectedSlot.value = null
  selectedDoctor.value = null
  selectedService.value = null
  visitTypes.value = []
  visitTypeId.value = ''
  slots.value = []
  selectedDay.value = ''
  availability.clear()
  availabilityLoaded.value = false
  windowCount.value = 14

  form.value = { firstName: '', lastName: '', nationalId: '', phone: '' }
  touched.value = { firstName: false, lastName: false, nationalId: false, phone: false }
  errors.value = { firstName: '', lastName: '', nationalId: '', phone: '' }

  step.value = doctorLocked.value ? 'time' : 'service'

  if (doctorLocked.value && props.initialDoctorId) {
    void loadVisitTypes(props.initialDoctorId)
    void loadAvailability()
  } else {
    void fetchServices()
  }
}

/* ════════════════════════════════════════════════════════════
   Watchers & boot
   ════════════════════════════════════════════════════════════ */

watch(selectedDay, () => {
  void fetchSlots()
})

watch(step, async (value) => {
  if (value === 'time') {
    if (!visitTypes.value.length && activeDoctorId.value) {
      await loadVisitTypes(activeDoctorId.value)
    }
    void loadAvailability()
  }
})

/** Moves screen-reader focus to the freshly mounted panel after the swap. */
function focusPanel() {
  panelEl.value?.focus({ preventScroll: true })
}

watch(activeDoctorId, (doctorId, previous) => {
  if (!doctorId || doctorId === previous) return
  selectedSlot.value = null
  selectedDay.value = ''
  slots.value = []
  availability.clear()
  availabilityLoaded.value = false
  windowCount.value = 14
})

onMounted(() => {
  void fetchDoctorMeta()

  if (doctorLocked.value && props.initialDoctorId) {
    void loadVisitTypes(props.initialDoctorId)
    void loadAvailability()
  } else {
    void fetchServices()
  }
})
</script>

<style scoped>
/* ════════════════════════════════════════════════════════════
   Tokens — Apple system palette, light & dark
   ════════════════════════════════════════════════════════════ */

.bk {
  --bk-bg: #f5f5f7;
  --bk-surface: #ffffff;
  --bk-surface-2: #fafafa;
  --bk-text: #1d1d1f;
  --bk-text-2: #6e6e73;
  --bk-text-3: #86868b;
  --bk-line: rgba(0, 0, 0, 0.09);
  --bk-line-strong: rgba(0, 0, 0, 0.16);
  --bk-accent: #0071e3;
  --bk-accent-ink: #ffffff;
  --bk-accent-soft: rgba(0, 113, 227, 0.09);
  --bk-track: rgba(0, 0, 0, 0.08);
  --bk-danger: #d70015;
  --bk-radius: 20px;
  --bk-ease: cubic-bezier(0.32, 0.72, 0, 1);

  min-height: 100dvh;
  background: var(--bk-bg);
  color: var(--bk-text);
  font-family: var(--font-sans);
  position: relative;
  isolation: isolate;
  padding-bottom: 4rem;
}

:global(.dark) .bk {
  --bk-bg: #000000;
  --bk-surface: #1c1c1e;
  --bk-surface-2: #232325;
  --bk-text: #f5f5f7;
  --bk-text-2: #98989d;
  --bk-text-3: #8e8e93;
  --bk-line: rgba(255, 255, 255, 0.11);
  --bk-line-strong: rgba(255, 255, 255, 0.22);
  --bk-accent: #0a84ff;
  --bk-accent-ink: #ffffff;
  --bk-accent-soft: rgba(10, 132, 255, 0.16);
  --bk-track: rgba(255, 255, 255, 0.13);
  --bk-danger: #ff453a;
}

.bk-wash {
  position: absolute;
  inset: 0 0 auto;
  height: 420px;
  z-index: -1;
  background:
    radial-gradient(60% 100% at 50% 0%, var(--bk-accent-soft) 0%, transparent 72%);
  pointer-events: none;
}

.bk-sr {
  position: absolute;
  width: 1px;
  height: 1px;
  margin: -1px;
  padding: 0;
  overflow: hidden;
  clip: rect(0 0 0 0);
  white-space: nowrap;
  border: 0;
}

/* ════════════════════════════════════════════════════════════
   Top bar
   ════════════════════════════════════════════════════════════ */

.bk-bar {
  position: sticky;
  top: 0;
  z-index: 20;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  height: 56px;
  padding: 0 clamp(16px, 4vw, 32px);
  background: color-mix(in srgb, var(--bk-bg) 78%, transparent);
  backdrop-filter: saturate(180%) blur(20px);
  -webkit-backdrop-filter: saturate(180%) blur(20px);
  border-bottom: 1px solid var(--bk-line);
}

.bk-bar__back,
.bk-bar__lang {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  height: 34px;
  padding: 0 10px;
  border: 0;
  border-radius: 999px;
  background: transparent;
  color: var(--bk-text-2);
  font-family: inherit;
  font-size: 13.5px;
  font-weight: 500;
  cursor: pointer;
  transition: color 0.18s var(--bk-ease), background 0.18s var(--bk-ease);
}

.bk-bar__back:hover,
.bk-bar__lang:hover {
  color: var(--bk-text);
  background: var(--bk-line);
}

.bk-bar__back svg {
  transform: scaleX(var(--bk-flip, 1));
}

[dir='rtl'] .bk-bar__back svg {
  --bk-flip: -1;
}

.bk-bar__brand {
  display: inline-flex;
  align-items: center;
  gap: 9px;
  min-width: 0;
  text-decoration: none;
  color: inherit;
}

.bk-bar__mono {
  display: grid;
  place-items: center;
  width: 26px;
  height: 26px;
  border-radius: 8px;
  background: var(--bk-text);
  color: var(--bk-bg);
  font-size: 13px;
  font-weight: 700;
  line-height: 1;
}

.bk-bar__name {
  font-size: 14px;
  font-weight: 600;
  letter-spacing: -0.01em;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.bk-bar__lang {
  min-width: 46px;
  justify-content: center;
  font-size: 12.5px;
  font-weight: 600;
  letter-spacing: 0.02em;
}

/* ════════════════════════════════════════════════════════════
   Layout
   ════════════════════════════════════════════════════════════ */

.bk-main {
  width: 100%;
  max-width: 720px;
  margin-inline: auto;
  padding: clamp(28px, 6vw, 64px) clamp(18px, 4vw, 28px) 0;
}

.bk-sheet,
.bk-done {
  display: flex;
  flex-direction: column;
  gap: clamp(22px, 3.6vw, 34px);
}

/* ════════════════════════════════════════════════════════════
   Progress
   ════════════════════════════════════════════════════════════ */

.bk-progress {
  display: flex;
  gap: 6px;
  width: 100%;
}

.bk-progress__seg {
  flex: 1 1 0;
  height: 3px;
  border-radius: 999px;
  background: var(--bk-track);
  transition: background 0.42s var(--bk-ease);
}

.bk-progress__seg.is-on {
  background: var(--bk-accent);
}

/* ════════════════════════════════════════════════════════════
   Headline
   ════════════════════════════════════════════════════════════ */

.bk-head {
  min-height: 96px;
}

.bk-title {
  margin: 0;
  font-size: clamp(28px, 5.4vw, 42px);
  font-weight: 640;
  line-height: 1.08;
  letter-spacing: -0.028em;
  text-wrap: balance;
}

.bk-lead {
  margin: 10px 0 0;
  max-width: 44ch;
  font-size: clamp(15px, 1.6vw, 17px);
  line-height: 1.5;
  color: var(--bk-text-2);
  text-wrap: pretty;
}

/* ════════════════════════════════════════════════════════════
   Panel & rows
   ════════════════════════════════════════════════════════════ */

.bk-panel {
  outline: none;
}

.bk-stack {
  display: flex;
  flex-direction: column;
  gap: 10px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.bk-row {
  display: flex;
  align-items: center;
  gap: 14px;
  width: 100%;
  min-height: 74px;
  padding: 16px 18px;
  border: 1px solid var(--bk-line);
  border-radius: var(--bk-radius);
  background: var(--bk-surface);
  color: inherit;
  font-family: inherit;
  text-align: start;
  cursor: pointer;
  transition:
    border-color 0.2s var(--bk-ease),
    transform 0.2s var(--bk-ease),
    box-shadow 0.2s var(--bk-ease);
}

.bk-row:hover {
  border-color: var(--bk-line-strong);
  transform: translateY(-1px);
  box-shadow: 0 8px 22px -16px rgba(0, 0, 0, 0.35);
}

.bk-row:active {
  transform: scale(0.993);
}

.bk-row__body {
  display: flex;
  flex-direction: column;
  gap: 3px;
  flex: 1 1 auto;
  min-width: 0;
}

.bk-row__title {
  font-size: 16px;
  font-weight: 590;
  letter-spacing: -0.012em;
  line-height: 1.3;
}

.bk-row__meta {
  font-size: 13px;
  color: var(--bk-text-2);
  line-height: 1.4;
}

.bk-row__chevron {
  flex: 0 0 auto;
  display: grid;
  place-items: center;
  color: var(--bk-text-3);
}

[dir='rtl'] .bk-row__chevron svg {
  transform: scaleX(-1);
}

.bk-avatar {
  flex: 0 0 auto;
  display: grid;
  place-items: center;
  width: 42px;
  height: 42px;
  border-radius: 50%;
  background: var(--bk-surface-2);
  border: 1px solid var(--bk-line);
  font-size: 13px;
  font-weight: 700;
  letter-spacing: 0.01em;
}

/* ════════════════════════════════════════════════════════════
   Blocks, labels, chips
   ════════════════════════════════════════════════════════════ */

.bk-block {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.bk-block + .bk-block {
  margin-top: 26px;
}

.bk-label {
  display: flex;
  align-items: baseline;
  gap: 6px;
  margin: 0;
  font-size: 12px;
  font-weight: 620;
  letter-spacing: 0.05em;
  text-transform: uppercase;
  color: var(--bk-text-3);
}

.bk-label__aside {
  font-size: 12px;
  font-weight: 500;
  letter-spacing: 0;
  text-transform: none;
  color: var(--bk-text-2);
}

/* Persian is a connected script: tracking and uppercasing only hurt it. */
[dir='rtl'] .bk-label,
[dir='rtl'] .bk-summary__label {
  letter-spacing: 0;
  text-transform: none;
  font-size: 12.5px;
}

.bk-chips {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.bk-chip {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-height: 40px;
  padding: 0 16px;
  border: 1px solid var(--bk-line);
  border-radius: 12px;
  background: var(--bk-surface);
  color: var(--bk-text);
  font-family: inherit;
  font-size: 14px;
  font-weight: 550;
  cursor: pointer;
  transition:
    background 0.18s var(--bk-ease),
    border-color 0.18s var(--bk-ease),
    color 0.18s var(--bk-ease),
    transform 0.14s var(--bk-ease);
}

.bk-chip:hover {
  border-color: var(--bk-line-strong);
}

.bk-chip:active {
  transform: scale(0.97);
}

.bk-chip.is-on {
  background: var(--bk-accent);
  border-color: var(--bk-accent);
  color: var(--bk-accent-ink);
}

.bk-chip--time {
  min-width: 92px;
  justify-content: center;
  font-variant-numeric: tabular-nums;
}

/* ════════════════════════════════════════════════════════════
   Date strip
   ════════════════════════════════════════════════════════════ */

.bk-days {
  display: flex;
  gap: 8px;
  overflow-x: auto;
  padding-block: 2px 6px;
  scroll-snap-type: x proximity;
  scrollbar-width: none;
}

.bk-days::-webkit-scrollbar {
  display: none;
}

.bk-day {
  flex: 0 0 auto;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 3px;
  width: 68px;
  height: 80px;
  border: 1px solid var(--bk-line);
  border-radius: 18px;
  background: var(--bk-surface);
  color: var(--bk-text);
  font-family: inherit;
  cursor: pointer;
  scroll-snap-align: start;
  transition:
    background 0.18s var(--bk-ease),
    border-color 0.18s var(--bk-ease),
    color 0.18s var(--bk-ease),
    opacity 0.18s var(--bk-ease),
    transform 0.14s var(--bk-ease);
}

.bk-day:hover:not(:disabled) {
  border-color: var(--bk-line-strong);
}

.bk-day:active:not(:disabled) {
  transform: scale(0.96);
}

.bk-day__week {
  font-size: 10.5px;
  font-weight: 560;
  letter-spacing: 0.01em;
  color: var(--bk-text-3);
  max-width: 64px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.bk-day__num {
  font-size: 19px;
  font-weight: 620;
  letter-spacing: -0.02em;
  line-height: 1.1;
}

.bk-day__dot {
  width: 4px;
  height: 4px;
  border-radius: 50%;
  background: var(--bk-accent);
  opacity: 0.55;
}

.bk-day.is-off {
  opacity: 0.34;
  cursor: not-allowed;
}

.bk-day.is-on {
  background: var(--bk-accent);
  border-color: var(--bk-accent);
  color: var(--bk-accent-ink);
}

.bk-day.is-on .bk-day__week {
  color: var(--bk-accent-ink);
  opacity: 0.82;
}

.bk-day.is-on .bk-day__dot {
  background: var(--bk-accent-ink);
  opacity: 0.9;
}

.bk-more {
  align-self: flex-start;
  padding: 6px 0;
  border: 0;
  background: transparent;
  color: var(--bk-accent);
  font-family: inherit;
  font-size: 13.5px;
  font-weight: 560;
  cursor: pointer;
}

.bk-more:hover {
  text-decoration: underline;
  text-underline-offset: 3px;
}

/* ════════════════════════════════════════════════════════════
   Times
   ════════════════════════════════════════════════════════════ */

.bk-times {
  display: flex;
  flex-direction: column;
  gap: 18px;
}

.bk-timegroup__label {
  margin: 0 0 9px;
  font-size: 12.5px;
  font-weight: 560;
  color: var(--bk-text-2);
}

/* ════════════════════════════════════════════════════════════
   Summary card
   ════════════════════════════════════════════════════════════ */

.bk-summary {
  position: relative;
  padding: 18px 20px;
  border: 1px solid var(--bk-line);
  border-radius: var(--bk-radius);
  background: var(--bk-surface-2);
}

.bk-summary__label {
  margin: 0 0 14px;
  font-size: 12px;
  font-weight: 620;
  letter-spacing: 0.05em;
  text-transform: uppercase;
  color: var(--bk-text-3);
}

.bk-summary__grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 14px 20px;
  margin: 0;
}

.bk-summary__grid dt {
  margin: 0 0 2px;
  font-size: 12px;
  color: var(--bk-text-3);
}

.bk-summary__grid dd {
  margin: 0;
  font-size: 14.5px;
  font-weight: 560;
  letter-spacing: -0.008em;
  line-height: 1.35;
}

.bk-summary__edit {
  position: absolute;
  inset-inline-end: 16px;
  top: 14px;
  padding: 4px 8px;
  border: 0;
  border-radius: 8px;
  background: transparent;
  color: var(--bk-accent);
  font-family: inherit;
  font-size: 13px;
  font-weight: 560;
  cursor: pointer;
}

.bk-summary__edit:hover {
  background: var(--bk-accent-soft);
}

/* ════════════════════════════════════════════════════════════
   Fields
   ════════════════════════════════════════════════════════════ */

.bk-fields {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 16px;
  margin-top: 22px;
}

.bk-field {
  display: flex;
  flex-direction: column;
  gap: 7px;
  min-width: 0;
}

.bk-field__label {
  font-size: 12.5px;
  font-weight: 560;
  color: var(--bk-text-2);
}

.bk-field__input {
  width: 100%;
  height: 52px;
  padding: 0 16px;
  border: 1px solid var(--bk-line);
  border-radius: 14px;
  background: var(--bk-surface);
  color: var(--bk-text);
  font-family: inherit;
  font-size: 16px;
  outline: none;
  transition:
    border-color 0.18s var(--bk-ease),
    box-shadow 0.18s var(--bk-ease);
}

.bk-field__input::placeholder {
  color: var(--bk-text-3);
}

.bk-field__input:focus {
  border-color: var(--bk-accent);
  box-shadow: 0 0 0 3.5px var(--bk-accent-soft);
}

.bk-field__input.is-err {
  border-color: var(--bk-danger);
}

.bk-field__input.is-err:focus {
  box-shadow: 0 0 0 3.5px color-mix(in srgb, var(--bk-danger) 14%, transparent);
}

.bk-field__err {
  font-size: 12px;
  font-weight: 520;
  color: var(--bk-danger);
}

/* ════════════════════════════════════════════════════════════
   Actions
   ════════════════════════════════════════════════════════════ */

.bk-actions {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 14px;
  margin-top: 6px;
  padding-top: 22px;
  border-top: 1px solid var(--bk-line);
}

.bk-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  min-height: 50px;
  padding: 0 26px;
  border: 1px solid transparent;
  border-radius: 999px;
  font-family: inherit;
  font-size: 15.5px;
  font-weight: 590;
  letter-spacing: -0.01em;
  cursor: pointer;
  transition:
    background 0.18s var(--bk-ease),
    border-color 0.18s var(--bk-ease),
    color 0.18s var(--bk-ease),
    transform 0.14s var(--bk-ease),
    opacity 0.18s var(--bk-ease);
}

.bk-btn:active:not(:disabled) {
  transform: scale(0.978);
}

.bk-btn--primary {
  background: var(--bk-accent);
  color: var(--bk-accent-ink);
}

.bk-btn--primary:hover:not(:disabled) {
  background: color-mix(in srgb, var(--bk-accent) 88%, #ffffff);
}

.bk-btn--quiet {
  background: transparent;
  border-color: var(--bk-line);
  color: var(--bk-text);
}

.bk-btn--quiet:hover:not(:disabled) {
  background: var(--bk-line);
}

.bk-btn--wide {
  width: 100%;
  max-width: 340px;
}

.bk-btn:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}

.bk-btn__busy {
  display: inline-flex;
  align-items: center;
  gap: 9px;
}

.bk-spinner {
  width: 15px;
  height: 15px;
  border: 2px solid color-mix(in srgb, currentColor 30%, transparent);
  border-top-color: currentColor;
  border-radius: 50%;
  animation: bk-spin 0.7s linear infinite;
}

@keyframes bk-spin {
  to {
    transform: rotate(360deg);
  }
}

.bk-disclaimer {
  margin: 0;
  max-width: 48ch;
  font-size: 12px;
  line-height: 1.55;
  text-align: center;
  color: var(--bk-text-3);
}

/* ════════════════════════════════════════════════════════════
   Empty & skeleton
   ════════════════════════════════════════════════════════════ */

.bk-empty {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 8px;
  padding: 30px 24px;
  border: 1px solid var(--bk-line);
  border-radius: var(--bk-radius);
  background: var(--bk-surface);
}

.bk-empty--inline {
  padding: 20px;
}

.bk-empty__title {
  margin: 0;
  font-size: 16px;
  font-weight: 590;
  letter-spacing: -0.01em;
}

.bk-empty__lead {
  margin: 0;
  font-size: 13.5px;
  line-height: 1.55;
  color: var(--bk-text-2);
}

.bk-empty .bk-btn {
  margin-top: 6px;
  min-height: 42px;
  padding: 0 18px;
  font-size: 14px;
}

.bk-skel {
  height: 74px;
  border-radius: var(--bk-radius);
  background: linear-gradient(
    100deg,
    var(--bk-surface) 30%,
    var(--bk-surface-2) 48%,
    var(--bk-surface) 66%
  );
  background-size: 240% 100%;
  animation: bk-shimmer 1.5s ease-in-out infinite;
}

.bk-skel--short {
  height: 44px;
}

@keyframes bk-shimmer {
  from {
    background-position: 140% 0;
  }
  to {
    background-position: -40% 0;
  }
}

/* ════════════════════════════════════════════════════════════
   Success
   ════════════════════════════════════════════════════════════ */

.bk-done {
  align-items: center;
  text-align: center;
  padding-top: clamp(20px, 6vw, 56px);
}

.bk-done__ring {
  display: grid;
  place-items: center;
  width: 84px;
  height: 84px;
  border-radius: 50%;
  background: var(--bk-accent-soft);
  color: var(--bk-accent);
}

.bk-done__check {
  stroke-dasharray: 40;
  stroke-dashoffset: 40;
  animation: bk-draw 0.55s var(--bk-ease) 0.12s forwards;
}

@keyframes bk-draw {
  to {
    stroke-dashoffset: 0;
  }
}

.bk-done__title {
  margin: 0;
  font-size: clamp(28px, 5vw, 40px);
  font-weight: 640;
  line-height: 1.1;
  letter-spacing: -0.028em;
}

.bk-done__lead {
  margin: 0;
  max-width: 42ch;
  font-size: 15.5px;
  line-height: 1.55;
  color: var(--bk-text-2);
}

.bk-receipt {
  width: 100%;
  margin: 0;
  padding: 6px 20px;
  border: 1px solid var(--bk-line);
  border-radius: var(--bk-radius);
  background: var(--bk-surface);
  text-align: start;
}

.bk-receipt__row {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 16px;
  padding: 14px 0;
  border-bottom: 1px solid var(--bk-line);
}

.bk-receipt__row:last-child {
  border-bottom: 0;
}

.bk-receipt__row dt {
  font-size: 13px;
  color: var(--bk-text-2);
}

.bk-receipt__row dd {
  margin: 0;
  font-size: 14.5px;
  font-weight: 560;
  text-align: end;
}

.bk-done__actions {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;
  width: 100%;
}

/* ════════════════════════════════════════════════════════════
   Numerals
   ════════════════════════════════════════════════════════════ */

.bk-num {
  font-variant-numeric: tabular-nums;
}

/* ════════════════════════════════════════════════════════════
   Transitions
   ════════════════════════════════════════════════════════════ */

.bk-fade-enter-active,
.bk-fade-leave-active {
  transition: opacity 0.22s var(--bk-ease);
}

.bk-fade-enter-from,
.bk-fade-leave-to {
  opacity: 0;
}

.bk-swap-enter-active {
  transition:
    opacity 0.28s var(--bk-ease),
    transform 0.28s var(--bk-ease);
}

.bk-swap-leave-active {
  transition:
    opacity 0.14s var(--bk-ease),
    transform 0.14s var(--bk-ease);
}

.bk-swap-enter-from {
  opacity: 0;
  transform: translateY(10px);
}

.bk-swap-leave-to {
  opacity: 0;
  transform: translateY(-6px);
}

/* ════════════════════════════════════════════════════════════
   Responsive
   ════════════════════════════════════════════════════════════ */

@media (max-width: 560px) {
  .bk-main {
    padding-bottom: 0;
  }

  .bk-fields,
  .bk-summary__grid {
    grid-template-columns: 1fr;
  }

  .bk-day {
    width: 62px;
    height: 74px;
  }

  .bk-actions {
    position: sticky;
    bottom: 0;
    z-index: 10;
    margin-inline: calc(-1 * clamp(18px, 4vw, 28px));
    padding: 14px clamp(18px, 4vw, 28px) calc(16px + env(safe-area-inset-bottom));
    background: color-mix(in srgb, var(--bk-bg) 86%, transparent);
    backdrop-filter: saturate(180%) blur(20px);
    -webkit-backdrop-filter: saturate(180%) blur(20px);
    border-top: 1px solid var(--bk-line);
  }

  .bk-btn--wide {
    max-width: none;
  }

  .bk-bar__name {
    display: none;
  }
}

@media (prefers-reduced-motion: reduce) {
  .bk-done__check {
    stroke-dashoffset: 0;
    animation: none;
  }

  .bk-spinner {
    animation: none;
  }

  .bk-skel {
    animation: none;
  }
}
</style>
