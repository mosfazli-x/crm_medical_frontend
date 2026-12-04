<template>
  <div class="app-stagger">
    <!-- ═══════════ Patient home ═══════════ -->
    <template v-if="isPatient">
      <section class="app-hero">
        <p class="app-hero__eyebrow">{{ todayLabel }}</p>
        <h1 class="app-hero__title">
          خوش آمدید{{ firstName ? `، ${firstName}` : '' }} 🌸
        </h1>
        <div class="app-hero__meta">
          <span class="app-hero__chip">
            <Icon name="lucide:heart-pulse" size="15" />
            بیمار
          </span>
        </div>
      </section>

      <div v-if="patientLoading" class="app-list app-mt-16">
        <div class="app-skel" style="height: 64px;" />
        <div class="app-skel" style="height: 140px;" />
      </div>

      <template v-else>
        <!-- Unread messages -->
        <NuxtLink
          v-if="patientData && patientData.messages.unread > 0"
          to="/app/patient/messaging"
          class="app-card app-pad pa-alert app-mt-16"
        >
          <span class="pa-alert__icon"><Icon name="lucide:bell" size="18" /></span>
          <span class="app-row__body">
            <span class="app-row__title">{{ pn(patientData.messages.unread) }} پیام خوانده‌نشده</span>
            <span class="app-row__sub">برای مشاهدهٔ پیام‌ها ضربه بزنید</span>
          </span>
          <Icon class="app-muted" name="lucide:chevron-left" size="18" />
        </NuxtLink>

        <!-- Stats -->
        <section class="app-grid-2 app-mt-16">
          <div class="app-stat">
            <span class="app-stat__label"><Icon name="lucide:calendar-check" size="14" /> نوبت‌های آینده</span>
            <span class="app-stat__value">{{ pn(appointments.length) }}</span>
          </div>
          <div class="app-stat">
            <span class="app-stat__label"><Icon name="lucide:message-circle" size="14" /> پیام‌ها</span>
            <span class="app-stat__value">{{ pn(patientData?.messages.total ?? 0) }}</span>
          </div>
        </section>

        <!-- Quick actions -->
        <div class="app-section app-mt-16"><h2>دسترسی سریع</h2></div>
        <section class="app-tiles">
          <AppFeatureTile to="/booking" title="رزرو نوبت" description="ثبت نوبت آنلاین" icon="lucide:calendar-plus" tint="green" />
          <AppFeatureTile to="/app/patient/messaging" title="پیام‌ها" description="گفتگو با کادر درمان" icon="lucide:message-circle" tint="indigo" />
          <AppFeatureTile to="/app/patient/appointments" title="نوبت‌های من" description="مشاهدهٔ نوبت‌ها" icon="lucide:calendar-days" tint="amber" />
          <AppFeatureTile to="/app/patient/profile" title="پروفایل" description="اطلاعات شخصی" icon="lucide:user-round" tint="rose" />
        </section>

        <!-- Upcoming appointments -->
        <div class="app-section app-mt-16"><h2>نوبت‌های پیش‌رو</h2></div>
        <div v-if="appointments.length" class="app-list app-mt-8">
          <div v-for="appt in appointments" :key="appt.id" class="app-card app-pad pa-appt">
            <div class="pa-appt__date">
              <span class="pa-appt__day">{{ formatJalaliDate(appt.date) }}</span>
              <span class="pa-appt__time">{{ appt.time ? appt.time.slice(0, 5) : '—' }}</span>
            </div>
            <span class="app-row__body">
              <span class="app-row__title">{{ appt.doctor_name || 'پزشک' }}</span>
              <span class="app-row__sub">{{ statusLabel(appt.status) }}</span>
            </span>
          </div>
        </div>
        <AppEmpty v-else icon="lucide:calendar-x" text="نوبتی برای نمایش نیست" />
      </template>
    </template>

    <!-- ═══════════ Staff home ═══════════ -->
    <template v-else>
      <section class="app-hero">
        <p class="app-hero__eyebrow">{{ todayLabel }}</p>
        <h1 class="app-hero__title">
          خوش آمدید{{ firstName ? `، ${firstName}` : '' }} 👋
        </h1>
        <div class="app-hero__meta">
          <span class="app-hero__chip">
            <Icon name="lucide:badge-check" size="15" />
            {{ roleLabel }}
          </span>
          <span class="app-hero__chip">
            <Icon name="lucide:smartphone" size="15" />
            نسخهٔ همراه
          </span>
        </div>
      </section>

      <div class="app-section">
        <h2>دسترسی سریع</h2>
      </div>

      <section class="app-tiles">
        <AppFeatureTile
          to="/app/patients"
          title="لیست بیماران"
          description="جستجو و مشاهدهٔ پرونده بیماران"
          icon="lucide:users"
          tint="green"
        />
        <AppFeatureTile
          to="/app/attendance"
          title="حضور و غیاب"
          description="ثبت ورود و خروج و گزارش حضور"
          icon="lucide:clock"
          tint="indigo"
        />
        <AppFeatureTile
          v-if="canViewWorksheet"
          to="/app/daily-reports"
          :title="t('dailyReports.sheet.title')"
          :description="t('dailyReports.sheet.pwaDescription')"
          icon="lucide:clipboard-list"
          tint="green"
        />
        <AppFeatureTile
          to="/app/finance"
          title="مالی"
          description="درآمد، هزینه و وضعیت صندوق"
          icon="lucide:wallet"
          tint="amber"
        />
        <AppFeatureTile
          to="/app/schedule"
          title="برنامه کاری"
          description="وظایف و برنامهٔ روزانهٔ کلینیک"
          icon="lucide:calendar-days"
          tint="rose"
        />
      </section>
    </template>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import { useClientReady } from '~/composables/useClientReady'

definePageMeta({ layout: 'app', appTitle: 'خانه' })

interface PatientAppointment {
  id: string
  doctor_name?: string
  date?: string
  time?: string
  status?: string
}
interface PatientDashboardData {
  patient: { first_name?: string }
  messages: { unread: number; total: number }
  appointments: PatientAppointment[]
}

const { user } = useAuth()
const { t } = useI18n()
const { pn } = useLang()
const { formatJalaliDate } = useFormatting()
const { apiFetch } = useApi()
const { $toast } = useNuxtApp()

const ready = useClientReady()
const homeUser = computed(() => ready.value ? user.value : null)
const isPatient = computed(() => homeUser.value?.role === 'patient')
const canViewWorksheet = computed(() => ['admin_doctor', 'doctor'].includes(homeUser.value?.role || ''))

const patientData = ref<PatientDashboardData | null>(null)
const patientLoading = ref(false)
const appointments = computed(() => patientData.value?.appointments ?? [])

const firstName = computed(() => {
  if (isPatient.value) return (patientData.value?.patient?.first_name || '').trim()
  return (homeUser.value?.fullName || '').trim().split(/\s+/)[0] || ''
})

const roleLabel = computed(() => {
  const map: Record<string, string> = {
    admin_doctor: 'مدیر کلینیک',
    doctor: 'پزشک',
    lab: 'آزمایشگاه',
    pharmacy: 'داروخانه',
    patient: 'بیمار',
    receptionist: 'پذیرش',
  }
  return map[homeUser.value?.role || ''] || 'کاربر'
})

const todayLabel = computed(() => {
  if (!ready.value) return ''
  return new Intl.DateTimeFormat('fa-IR', {
    calendar: 'persian',
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(new Date())
})

function statusLabel(status?: string): string {
  const map: Record<string, string> = {
    pending: 'در انتظار تایید',
    confirmed: 'تایید شده',
    rejected: 'رد شده',
    cancelled: 'لغو شده',
    completed: 'انجام شده',
  }
  return status ? (map[status] || status) : 'در انتظار تایید'
}

async function loadPatient() {
  if (!isPatient.value || patientData.value) return
  patientLoading.value = true
  try {
    const res = await apiFetch<{ success: boolean; data: PatientDashboardData }>('/api/dashboard')
    if (res?.success) patientData.value = res.data
  } catch {
    $toast.error('دریافت اطلاعات ناموفق بود')
  } finally {
    patientLoading.value = false
  }
}

watch(isPatient, (patient) => {
  if (patient) void loadPatient()
})
</script>

<style scoped>
.pa-alert {
  display: flex;
  align-items: center;
  gap: 12px;
}

.pa-alert__icon {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 40px;
  height: 40px;
  border-radius: 12px;
  background: var(--app-amber-soft);
  color: var(--app-amber);
}

.pa-appt {
  display: flex;
  align-items: center;
  gap: 14px;
}

.pa-appt__date {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 2px;
  min-width: 84px;
  padding: 8px 10px;
  border-radius: 12px;
  background: var(--app-brand-soft);
  color: var(--app-brand-deep);
}

.pa-appt__day {
  font-size: 11.5px;
  font-weight: 700;
}

.pa-appt__time {
  font-size: 15px;
  font-weight: 800;
  direction: ltr;
}
</style>
