<template>
  <div class="app-rise">
    <NuxtLink to="/booking" class="app-btn app-btn--primary">
      <Icon name="lucide:calendar-plus" size="17" /> رزرو نوبت جدید
    </NuxtLink>

    <div v-if="loading" class="app-list app-mt-16" aria-busy="true">
      <div v-for="i in 4" :key="i" class="app-skel" style="height: 84px;" />
    </div>

    <div v-else-if="error" class="app-empty app-mt-16">
      <span class="app-empty__icon"><Icon name="lucide:triangle-alert" size="26" /></span>
      <p>دریافت نوبت‌ها ناموفق بود</p>
      <button type="button" class="app-btn app-btn--ghost" style="width: auto;" @click="load">
        <Icon name="lucide:refresh-cw" size="16" /> تلاش دوباره
      </button>
    </div>

    <AppEmpty v-else-if="!appointments.length" icon="lucide:calendar-x" text="نوبتی ثبت نشده است" />

    <div v-else class="app-list app-mt-16">
      <div v-for="appt in appointments" :key="appt.id" class="app-card app-pad papt">
        <div class="papt__date">
          <span class="papt__day">{{ formatJalaliDate(appt.date) }}</span>
          <span class="papt__time">{{ appt.time ? appt.time.slice(0, 5) : '—' }}</span>
        </div>
        <div class="papt__body">
          <span class="papt__doctor">{{ appt.doctor_name || 'پزشک' }}</span>
          <span class="app-pill" :class="statusPill(appt.status)">{{ statusLabel(appt.status) }}</span>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'

definePageMeta({ layout: 'app', appTitle: 'نوبت‌های من', appSubtitle: 'نوبت‌های پیش‌رو' })

interface PatientAppointment {
  id: string
  doctor_name?: string
  date?: string
  time?: string
  status?: string
}

const { apiFetch } = useApi()
const { $toast } = useNuxtApp()
const { formatJalaliDate } = useFormatting()

const appointments = ref<PatientAppointment[]>([])
const loading = ref(false)
const error = ref(false)

const STATUS: Record<string, { label: string; pill: string }> = {
  pending: { label: 'در انتظار تایید', pill: 'app-pill--amber' },
  confirmed: { label: 'تایید شده', pill: 'app-pill--green' },
  rejected: { label: 'رد شده', pill: 'app-pill--rose' },
  cancelled: { label: 'لغو شده', pill: 'app-pill--rose' },
  completed: { label: 'انجام شده', pill: 'app-pill--teal' },
}
const statusLabel = (s?: string) => (s ? STATUS[s]?.label || s : 'در انتظار تایید')
const statusPill = (s?: string) => (s ? STATUS[s]?.pill : 'app-pill--amber') || 'app-pill--amber'

async function load() {
  loading.value = true
  error.value = false
  try {
    const res = await apiFetch<{ success: boolean; data: { appointments: PatientAppointment[] } }>('/api/dashboard')
    appointments.value = res?.success ? (res.data.appointments || []) : []
  } catch {
    error.value = true
    $toast.error('دریافت نوبت‌ها ناموفق بود')
  } finally {
    loading.value = false
  }
}

onMounted(() => load())
</script>

<style scoped>
.papt {
  display: flex;
  align-items: center;
  gap: 14px;
}

.papt__date {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 2px;
  min-width: 88px;
  padding: 10px;
  border-radius: 12px;
  background: var(--app-brand-soft);
  color: var(--app-brand-deep);
}

.papt__day {
  font-size: 11.5px;
  font-weight: 700;
}

.papt__time {
  font-size: 15px;
  font-weight: 800;
  direction: ltr;
}

.papt__body {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 6px;
  min-width: 0;
}

.papt__doctor {
  font-size: 14.5px;
  font-weight: 700;
  color: var(--app-text);
}
</style>
