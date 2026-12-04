<template>
  <div class="app-rise">
    <!-- Loading -->
    <div v-if="loading" class="app-list" aria-busy="true">
      <div v-for="i in 4" :key="i" class="app-skel" style="height: 90px;" />
    </div>

    <div v-else-if="loadFailed" class="app-empty">
      <span class="app-empty__icon"><Icon name="lucide:triangle-alert" size="26" /></span>
      <p>دریافت تنظیمات ناموفق بود</p>
      <button type="button" class="app-btn app-btn--ghost" style="width: auto;" @click="fetchAll">
        <Icon name="lucide:refresh-cw" size="16" /> تلاش دوباره
      </button>
    </div>

    <template v-else>
      <!-- SMS -->
      <section class="app-card app-pad st-card">
        <div class="st-head">
          <span class="st-head__title"><Icon name="lucide:message-square" size="17" /> پیامک</span>
          <label class="st-switch">
            <input type="checkbox" :checked="smsEnabled" :disabled="savingMaster" @change="onMasterChange">
            <span class="st-switch__track" />
          </label>
        </div>
        <div class="st-stats">
          <div class="st-stat"><span>باقی‌مانده</span><b>{{ pn(smsStats.remaining) }}</b></div>
          <div class="st-stat"><span>ارسال‌شده</span><b>{{ pn(smsStats.sent) }}</b></div>
          <div class="st-stat"><span>کل</span><b>{{ pn(smsStats.total) }}</b></div>
        </div>
        <p class="st-hint">{{ smsEnabled ? 'ارسال پیامک فعال است.' : 'ارسال پیامک غیرفعال است.' }}</p>
      </section>

      <!-- Follow-up window -->
      <section class="app-card app-pad st-card app-mt-16">
        <div class="st-head">
          <span class="st-head__title"><Icon name="lucide:bell" size="17" /> یادآوری پیگیری</span>
        </div>
        <p class="st-hint">چند روز قبل از نوبت بعدی، یادآوری ارسال شود.</p>
        <div class="st-inline">
          <input v-model.number="followupDays" class="st-input" type="number" min="0" max="90">
          <button type="button" class="app-btn app-btn--primary st-save" :disabled="savingFollowup" @click="saveFollowup">
            <Icon v-if="savingFollowup" name="lucide:loader-2" size="15" class="app-spin" /> ذخیره
          </button>
        </div>
      </section>

      <!-- Notification events -->
      <div class="app-section app-mt-16"><h2>اعلان‌ها</h2></div>
      <div v-if="!events.length" class="app-empty"><p>رویدادی برای پیکربندی نیست.</p></div>
      <div v-else class="app-list app-mt-8">
        <div v-for="ev in events" :key="ev.key" class="app-card app-pad st-ev">
          <div class="st-ev__body">
            <span class="st-ev__label">{{ ev.label }}</span>
            <span class="st-ev__desc">{{ ev.description }}</span>
          </div>
          <div class="st-ev__toggles">
            <label v-if="ev.channels.includes('sms')" class="st-chip" :class="{ 'st-chip--on': ev.sms }">
              <input type="checkbox" :checked="ev.sms" @change="onEventChange(ev, 'sms', $event)">
              پیامک
            </label>
            <label v-if="ev.channels.includes('telegram')" class="st-chip" :class="{ 'st-chip--on': ev.telegram }">
              <input type="checkbox" :checked="ev.telegram" @change="onEventChange(ev, 'telegram', $event)">
              تلگرام
            </label>
          </div>
        </div>
      </div>
    </template>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'

definePageMeta({ layout: 'app', appTitle: 'تنظیمات', appSubtitle: 'پیکربندی کلینیک' })

type Channel = 'sms' | 'telegram'
interface RawEvent {
  key: string
  label: string
  description: string
  channels: Channel[]
  sms: boolean
  telegram: boolean
}

const { apiFetch } = useApi()
const { $toast } = useNuxtApp()
const { pn } = useLang()

const loading = ref(false)
const loadFailed = ref(false)
const savingMaster = ref(false)
const savingFollowup = ref(false)

const smsStats = ref({ remaining: 0, sent: 0, total: 0 })
const smsEnabled = ref(false)
const followupDays = ref(3)
const events = ref<RawEvent[]>([])

async function fetchAll() {
  loading.value = true
  loadFailed.value = false
  try {
    const [statsRes, enabledRes, notifRes, followupRes] = await Promise.all([
      apiFetch<{ success: boolean; data: { remaining: number; sent: number; total: number } }>('/api/settings/sms-stats'),
      apiFetch<{ success: boolean; data: { value: string } }>('/api/settings/sms_enabled'),
      apiFetch<{ success: boolean; data: RawEvent[] }>('/api/settings/notifications/all'),
      apiFetch<{ success: boolean; data: { value: string } | null }>('/api/settings/followup_reminder_days'),
    ])
    if (!statsRes?.success || !enabledRes?.success) {
      loadFailed.value = true
      return
    }
    smsStats.value = statsRes.data ?? { remaining: 0, sent: 0, total: 0 }
    smsEnabled.value = enabledRes.data?.value === 'true'
    events.value = notifRes?.success && Array.isArray(notifRes.data) ? notifRes.data : []
    if (followupRes?.success && followupRes.data?.value != null) {
      const n = Number(followupRes.data.value)
      if (Number.isFinite(n) && n >= 0) followupDays.value = n
    }
  } catch {
    loadFailed.value = true
  } finally {
    loading.value = false
  }
}

async function toggleMaster(val: boolean) {
  const previous = smsEnabled.value
  smsEnabled.value = val
  savingMaster.value = true
  try {
    await apiFetch('/api/settings/sms_enabled', {
      method: 'PUT',
      body: { value: String(val), description: 'وضعیت ارسال پیامک' },
    })
    $toast.success(val ? 'پیامک فعال شد' : 'پیامک غیرفعال شد')
  } catch {
    smsEnabled.value = previous
    $toast.error('ذخیره ناموفق بود')
  } finally {
    savingMaster.value = false
  }
}

async function saveFollowup() {
  const next = Number(followupDays.value)
  if (!Number.isFinite(next) || next < 0 || next > 90) {
    $toast.error('عدد بین ۰ تا ۹۰ وارد کنید')
    return
  }
  savingFollowup.value = true
  try {
    await apiFetch('/api/settings/followup_reminder_days', {
      method: 'PUT',
      body: { value: String(next), description: 'پنجرهٔ یادآوری پیگیری (روز)' },
    })
    $toast.success('ذخیره شد')
  } catch {
    $toast.error('ذخیره ناموفق بود')
  } finally {
    savingFollowup.value = false
  }
}

async function toggleEvent(ev: RawEvent, channel: Channel, val: boolean) {
  const previous = ev[channel]
  ev[channel] = val
  try {
    await apiFetch(`/api/settings/notifications/${ev.key}`, {
      method: 'PUT',
      body: { channel, enabled: val },
    })
  } catch {
    ev[channel] = previous
    $toast.error('ذخیره ناموفق بود')
  }
}

function onMasterChange(e: Event) {
  void toggleMaster((e.target as HTMLInputElement).checked)
}

function onEventChange(ev: RawEvent, channel: Channel, e: Event) {
  void toggleEvent(ev, channel, (e.target as HTMLInputElement).checked)
}

onMounted(() => fetchAll())
</script>

<style scoped>
.st-card {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.st-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}

.st-head__title {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  font-size: 14.5px;
  font-weight: 800;
  color: var(--app-text);
}

.st-stats {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 8px;
}

.st-stat {
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding: 10px;
  border-radius: 12px;
  background: var(--app-surface-2);
}

.st-stat span {
  font-size: 11px;
  color: var(--app-muted);
}

.st-stat b {
  font-size: 16px;
  font-weight: 800;
  color: var(--app-text);
}

.st-hint {
  margin: 0;
  font-size: 12px;
  color: var(--app-muted);
}

.st-inline {
  display: flex;
  gap: 10px;
}

.st-input {
  flex: 1 1 auto;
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

.st-save {
  flex: 0 0 auto;
  width: auto;
  padding: 11px 18px;
}

/* Switch */
.st-switch {
  position: relative;
  display: inline-flex;
  cursor: pointer;
}

.st-switch input {
  position: absolute;
  opacity: 0;
  width: 0;
  height: 0;
}

.st-switch__track {
  width: 46px;
  height: 27px;
  border-radius: 999px;
  background: var(--app-border-strong);
  transition: background 0.18s ease;
  position: relative;
}

.st-switch__track::after {
  content: '';
  position: absolute;
  top: 3px;
  inset-inline-start: 3px;
  width: 21px;
  height: 21px;
  border-radius: 50%;
  background: #fff;
  transition: transform 0.18s ease;
}

.st-switch input:checked + .st-switch__track {
  background: var(--app-brand);
}

.st-switch input:checked + .st-switch__track::after {
  transform: translateX(19px);
}

:dir(rtl) .st-switch input:checked + .st-switch__track::after {
  transform: translateX(-19px);
}

/* Events */
.st-ev {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.st-ev__body {
  display: flex;
  flex-direction: column;
  gap: 3px;
  min-width: 0;
}

.st-ev__label {
  font-size: 13.5px;
  font-weight: 700;
  color: var(--app-text);
}

.st-ev__desc {
  font-size: 11.5px;
  color: var(--app-muted);
}

.st-ev__toggles {
  display: flex;
  gap: 6px;
  flex: 0 0 auto;
}

.st-chip {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 6px 10px;
  border-radius: 999px;
  border: 1px solid var(--app-border);
  background: var(--app-surface-2);
  color: var(--app-muted);
  font-size: 11px;
  font-weight: 700;
  cursor: pointer;
}

.st-chip input {
  width: 14px;
  height: 14px;
  accent-color: var(--app-brand);
}

.st-chip--on {
  background: var(--app-brand-soft);
  color: var(--app-brand-deep);
  border-color: transparent;
}
</style>
