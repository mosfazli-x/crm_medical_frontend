<template>
  <div class="app-rise">
    <!-- Day navigator -->
    <section class="appt-dayframe app-card">
      <button type="button" class="app-iconbtn" aria-label="روز قبل" @click="stepDay(-1)">
        <Icon name="lucide:chevron-right" size="20" />
      </button>
      <div class="appt-dayframe__label">
        <span>{{ dayLabel }}</span>
        <button v-if="!isToday" type="button" class="app-pill app-pill--teal appt-today" @click="jumpToday">
          امروز
        </button>
      </div>
      <button type="button" class="app-iconbtn" aria-label="روز بعد" @click="stepDay(1)">
        <Icon name="lucide:chevron-left" size="20" />
      </button>
    </section>

    <!-- Counts -->
    <section class="app-grid-2 app-mt-16">
      <div class="app-stat">
        <span class="app-stat__label"><Icon name="lucide:calendar-check" size="15" /> ویزیت‌های این روز</span>
        <span class="app-stat__value">{{ pn(dayEvents.length) }}</span>
      </div>
      <div class="app-stat">
        <span class="app-stat__label"><Icon name="lucide:clock" size="15" /> ویزیت بعدی</span>
        <span class="app-stat__value">{{ nextVisitLabel }}</span>
      </div>
    </section>

    <!-- Refresh -->
    <div class="cal-toolbar app-mt-16">
      <span class="cal-toolbar__hint">نمای تقویم (فقط خواندن)</span>
      <button type="button" class="app-iconbtn" aria-label="به‌روزرسانی" :disabled="loading" @click="loadEvents">
        <Icon name="lucide:refresh-cw" size="17" :class="{ 'app-spin': loading }" />
      </button>
    </div>

    <!-- Loading -->
    <div v-if="loading" class="app-list app-mt-16" aria-busy="true">
      <div v-for="i in 4" :key="i" class="app-skel" style="height: 96px;" />
    </div>

    <!-- Error -->
    <div v-else-if="error" class="app-empty app-mt-16">
      <span class="app-empty__icon"><Icon name="lucide:triangle-alert" size="26" /></span>
      <p>دریافت تقویم ناموفق بود</p>
      <button type="button" class="app-btn app-btn--ghost" style="width: auto;" @click="loadEvents">
        <Icon name="lucide:refresh-cw" size="16" />
        تلاش دوباره
      </button>
    </div>

    <!-- Empty -->
    <AppEmpty v-else-if="!dayEvents.length" icon="lucide:calendar-x" text="ویزیتی برای این روز ثبت نشده است" />

    <!-- Agenda -->
    <div v-else class="app-list app-mt-16">
      <article v-for="ev in dayEvents" :key="ev.id" class="app-card cal-ev">
        <span class="cal-ev__bar" :style="{ background: ev.backgroundColor || 'var(--app-brand)' }" aria-hidden="true" />
        <div class="cal-ev__body">
          <div class="cal-ev__head">
            <span class="cal-ev__time">{{ timeOf(ev.start) }}</span>
            <span v-if="ev.extendedProps?.type" class="app-pill app-pill--teal">{{ ev.extendedProps.type }}</span>
          </div>
          <h3 class="cal-ev__title">{{ ev.title }}</h3>
          <p v-if="ev.extendedProps?.notes" class="cal-ev__notes">{{ ev.extendedProps.notes }}</p>
        </div>
        <NuxtLink
          v-if="ev.extendedProps?.patientId"
          :to="`/app/patients/${ev.extendedProps.patientId}`"
          class="app-iconbtn cal-ev__go"
          aria-label="پرونده بیمار"
        >
          <Icon name="lucide:chevron-left" size="18" />
        </NuxtLink>
      </article>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import moment from 'moment-jalaali'

definePageMeta({ layout: 'app', appTitle: 'تقویم', appSubtitle: 'نمای ویزیت‌ها (فقط خواندن)' })

interface VisitEvent {
  id: string
  title: string
  start: string
  end: string
  backgroundColor?: string
  extendedProps?: {
    patientId?: string | null
    notes?: string | null
    type?: string | null
  }
}

const { apiFetch } = useApi()
const { $toast } = useNuxtApp()
const { pn } = useLang()
const { formatJalaliLong } = useFormatting()

const events = ref<VisitEvent[]>([])
const loading = ref(false)
const error = ref(false)
const currentDate = ref(new Date())

const dayLabel = computed(() => formatJalaliLong(currentDate.value))
const isToday = computed(() => sameDay(currentDate.value, new Date()))

const dayEvents = computed(() =>
  events.value
    .filter((e) => sameDay(new Date(e.start), currentDate.value))
    .sort((a, b) => new Date(a.start).getTime() - new Date(b.start).getTime()),
)

const nextVisitLabel = computed(() => {
  const now = Date.now()
  const next = events.value
    .map((e) => new Date(e.start))
    .filter((d) => d.getTime() >= now)
    .sort((a, b) => a.getTime() - b.getTime())[0]
  if (!next) return '—'
  return `${pn(moment(next).format('jMM/jDD'))} · ${pn(moment(next).format('HH:mm'))}`
})

function sameDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  )
}

const timeOf = (iso: string) => pn(moment(new Date(iso)).format('HH:mm'))

function stepDay(offset: number) {
  const d = new Date(currentDate.value)
  d.setDate(d.getDate() + offset)
  currentDate.value = d
}

function jumpToday() {
  currentDate.value = new Date()
}

async function loadEvents() {
  loading.value = true
  error.value = false
  try {
    const res = await apiFetch<VisitEvent[]>('/api/visits')
    events.value = Array.isArray(res) ? res : []
  } catch {
    error.value = true
    $toast.error('دریافت تقویم ناموفق بود')
  } finally {
    loading.value = false
  }
}

onMounted(() => loadEvents())
</script>

<style scoped>
.appt-dayframe {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 10px 12px;
}

.appt-dayframe__label {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
  min-width: 0;
  text-align: center;
  font-size: 13.5px;
  font-weight: 700;
  color: var(--app-text);
}

.appt-today {
  padding: 2px 10px;
  font-size: 10.5px;
}

.cal-toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}

.cal-toolbar__hint {
  font-size: 12px;
  color: var(--app-muted);
}

.cal-ev {
  display: flex;
  align-items: stretch;
  gap: 0;
  overflow: hidden;
}

.cal-ev__bar {
  flex: 0 0 auto;
  width: 5px;
}

.cal-ev__body {
  flex: 1 1 auto;
  min-width: 0;
  padding: 14px 14px;
}

.cal-ev__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.cal-ev__time {
  font-size: 13px;
  font-weight: 800;
  color: var(--app-text-2);
  direction: ltr;
}

.cal-ev__title {
  margin: 6px 0 0;
  font-size: 14px;
  font-weight: 700;
  color: var(--app-text);
}

.cal-ev__notes {
  margin: 5px 0 0;
  font-size: 12px;
  line-height: 1.6;
  color: var(--app-muted);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.cal-ev__go {
  flex: 0 0 auto;
  margin: 14px 10px 14px 0;
}
</style>
