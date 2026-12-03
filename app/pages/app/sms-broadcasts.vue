<template>
  <div class="app-rise">
    <!-- KPIs -->
    <section class="app-grid-2">
      <div class="app-stat"><span class="app-stat__label">کل پیام‌ها</span><span class="app-stat__value">{{ pn(broadcasts.length) }}</span></div>
      <div class="app-stat"><span class="app-stat__label">فعال</span><span class="app-stat__value app-stat__value--income">{{ pn(activeCount) }}</span></div>
      <div class="app-stat"><span class="app-stat__label">ارسال‌شده</span><span class="app-stat__value">{{ pn(sentTotal) }}</span></div>
      <div class="app-stat"><span class="app-stat__label">ناموفق</span><span class="app-stat__value app-stat__value--expense">{{ pn(failedTotal) }}</span></div>
    </section>

    <!-- Actions -->
    <div class="sb-actions app-mt-16">
      <button type="button" class="app-btn app-btn--primary" @click="openCreate">
        <Icon name="lucide:plus" size="17" /> پیام جدید
      </button>
      <button type="button" class="app-btn app-btn--ghost" :disabled="runningDue" @click="runDue">
        <Icon :name="runningDue ? 'lucide:loader-2' : 'lucide:play'" size="16" :class="{ 'app-spin': runningDue }" />
        اجرای سررسیدها
      </button>
    </div>

    <!-- Loading -->
    <div v-if="loading" class="app-list app-mt-16" aria-busy="true">
      <div v-for="i in 4" :key="i" class="app-skel" style="height: 128px;" />
    </div>

    <!-- Error -->
    <div v-else-if="error" class="app-empty app-mt-16">
      <span class="app-empty__icon"><Icon name="lucide:triangle-alert" size="26" /></span>
      <p>دریافت پیام‌ها ناموفق بود</p>
      <button type="button" class="app-btn app-btn--ghost" style="width: auto;" @click="load">
        <Icon name="lucide:refresh-cw" size="16" /> تلاش دوباره
      </button>
    </div>

    <AppEmpty v-else-if="!broadcasts.length" icon="lucide:send" text="پیامک گروهی ثبت نشده است" />

    <!-- List -->
    <div v-else class="app-list app-mt-16">
      <article v-for="b in broadcasts" :key="b.id" class="app-card app-pad sb">
        <div class="sb__head">
          <h3 class="sb__name">{{ b.name }}</h3>
          <button type="button" class="app-pill" :class="b.isActive ? 'app-pill--green' : 'app-pill--neutral'" @click="toggle(b)">
            {{ b.isActive ? 'فعال' : 'غیرفعال' }}
          </button>
        </div>
        <p class="sb__msg">{{ b.message }}</p>
        <div class="sb__meta">
          <span class="app-pill app-pill--indigo">{{ formatBroadcastTime(b.hour, b.minute) }}</span>
          <span class="sb__days">{{ daysLabel(b.daysOfWeek) }}</span>
        </div>
        <div class="sb__stats">
          <span>ارسال: {{ pn(b.totalSent) }}</span>
          <span>ناموفق: {{ pn(b.totalFailed) }}</span>
          <span v-if="b.nextRunAt">بعدی: {{ formatDateTime(b.nextRunAt) }}</span>
        </div>
        <div class="sb__actions">
          <button type="button" class="app-btn app-btn--ghost sb__run" :disabled="runningId === b.id" @click="run(b)">
            <Icon :name="runningId === b.id ? 'lucide:loader-2' : 'lucide:send'" size="15" :class="{ 'app-spin': runningId === b.id }" />
            ارسال فوری
          </button>
          <button type="button" class="app-iconbtn" aria-label="حذف" @click="remove(b)">
            <Icon name="lucide:trash-2" size="16" />
          </button>
        </div>
      </article>
    </div>

    <!-- Create sheet -->
    <AppSheet v-model="createOpen" title="پیامک گروهی جدید">
      <div class="sb-form">
        <AppField label="نام" required>
          <input v-model="form.name" class="sb-input" type="text" placeholder="نام کمپین">
        </AppField>
        <AppField label="متن پیام" required>
          <textarea v-model="form.message" class="sb-textarea" rows="4" placeholder="متن پیامک…" />
        </AppField>
        <AppField label="روزهای هفته" required>
          <div class="sb-days">
            <button
              v-for="d in WEEKDAYS"
              :key="d.value"
              type="button"
              class="sb-day"
              :class="{ 'sb-day--on': form.daysOfWeek.includes(d.value) }"
              @click="toggleDay(d.value)"
            >
              {{ d.short }}
            </button>
          </div>
        </AppField>
        <div class="sb-grid">
          <AppField label="ساعت"><input v-model.number="form.hour" class="sb-input" type="number" min="0" max="23"></AppField>
          <AppField label="دقیقه"><input v-model.number="form.minute" class="sb-input" type="number" min="0" max="59"></AppField>
        </div>
      </div>
      <template #footer>
        <button type="button" class="app-btn app-btn--ghost" @click="createOpen = false">انصراف</button>
        <button type="button" class="app-btn app-btn--primary" :disabled="saving" @click="submit">
          <Icon v-if="saving" name="lucide:loader-2" size="16" class="app-spin" /> ذخیره
        </button>
      </template>
    </AppSheet>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import {
  WEEKDAYS,
  weekdayLabel,
  formatBroadcastTime,
  type SmsBroadcast,
} from '~/types/sms-broadcast'

definePageMeta({ layout: 'app', appTitle: 'پیامک گروهی', appSubtitle: 'کمپین‌های پیامکی زمان‌بندی‌شده' })

const { pn } = useLang()
const { $toast } = useNuxtApp()
const { listBroadcasts, createBroadcast, updateBroadcast, deleteBroadcast, runBroadcast, runDueBroadcasts } = useSmsBroadcasts()

const broadcasts = ref<SmsBroadcast[]>([])
const loading = ref(false)
const error = ref(false)
const runningDue = ref(false)
const runningId = ref<string | null>(null)

const activeCount = computed(() => broadcasts.value.filter((b) => b.isActive).length)
const sentTotal = computed(() => broadcasts.value.reduce((s, b) => s + (b.totalSent || 0), 0))
const failedTotal = computed(() => broadcasts.value.reduce((s, b) => s + (b.totalFailed || 0), 0))

const daysLabel = (days: number[]) => (days.length ? days.map((d) => weekdayLabel(d)).join('، ') : '—')

const formatDateTime = (iso: string) => {
  const d = new Date(iso)
  return Number.isNaN(d.getTime()) ? '—' : d.toLocaleString('fa-IR', { dateStyle: 'short', timeStyle: 'short' })
}

async function load() {
  loading.value = true
  error.value = false
  try {
    const res = await listBroadcasts({ limit: 100 })
    broadcasts.value = res?.success ? (res.data || []) : []
  } catch {
    error.value = true
    $toast.error('دریافت پیام‌ها ناموفق بود')
  } finally {
    loading.value = false
  }
}

async function toggle(b: SmsBroadcast) {
  try {
    const res = await updateBroadcast(b.id, { isActive: !b.isActive })
    if (res?.success) await load()
  } catch {
    $toast.error('تغییر وضعیت ناموفق بود')
  }
}

async function run(b: SmsBroadcast) {
  runningId.value = b.id
  try {
    const res = await runBroadcast(b.id, true)
    if (res?.success) {
      const d = res.data
      if (d.reason) $toast.error(`ارسال انجام نشد: ${d.reason}`)
      else $toast.success(`ارسال شد (${pn(d.sent)}) · ناموفق ${pn(d.failed)}`)
      await load()
    }
  } catch (err) {
    const e = err as { data?: { error?: string } }
    $toast.error(e.data?.error || 'ارسال ناموفق بود')
  } finally {
    runningId.value = null
  }
}

async function runDue() {
  runningDue.value = true
  try {
    const res = await runDueBroadcasts()
    if (res?.success) {
      $toast.success(`اجرا شد: ${pn(res.data.broadcasts)} کمپین · ارسال ${pn(res.data.sent)}`)
      await load()
    }
  } catch {
    $toast.error('اجرای سررسیدها ناموفق بود')
  } finally {
    runningDue.value = false
  }
}

async function remove(b: SmsBroadcast) {
  if (!window.confirm(`«${b.name}» حذف شود؟`)) return
  try {
    const res = await deleteBroadcast(b.id)
    if (res?.success) {
      $toast.success('حذف شد')
      await load()
    }
  } catch {
    $toast.error('حذف ناموفق بود')
  }
}

// ── Create ────────────────────────────────────────────
const createOpen = ref(false)
const saving = ref(false)
const form = ref({ name: '', message: '', daysOfWeek: [] as number[], hour: 9, minute: 0 })

function openCreate() {
  form.value = { name: '', message: '', daysOfWeek: [], hour: 9, minute: 0 }
  createOpen.value = true
}

function toggleDay(day: number) {
  const days = form.value.daysOfWeek
  form.value.daysOfWeek = days.includes(day) ? days.filter((d) => d !== day) : [...days, day]
}

async function submit() {
  if (!form.value.name.trim() || !form.value.message.trim() || !form.value.daysOfWeek.length) {
    $toast.error('نام، متن و روزها الزامی است')
    return
  }
  saving.value = true
  try {
    const res = await createBroadcast({
      name: form.value.name.trim(),
      message: form.value.message.trim(),
      targetType: 'all',
      targetPatientIds: [],
      daysOfWeek: form.value.daysOfWeek,
      hour: Number(form.value.hour),
      minute: Number(form.value.minute),
    })
    if (res?.success) {
      $toast.success('پیامک گروهی ایجاد شد')
      createOpen.value = false
      await load()
    }
  } catch (err) {
    const e = err as { data?: { error?: string } }
    $toast.error(e.data?.error || 'ایجاد ناموفق بود')
  } finally {
    saving.value = false
  }
}

onMounted(() => load())
</script>

<style scoped>
.sb-actions {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 10px;
}

.sb__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.sb__name {
  margin: 0;
  font-size: 14.5px;
  font-weight: 700;
  color: var(--app-text);
}

.sb__msg {
  margin: 8px 0 0;
  font-size: 12.5px;
  line-height: 1.7;
  color: var(--app-text-2);
}

.sb__meta {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-top: 10px;
}

.sb__days {
  font-size: 12px;
  color: var(--app-muted);
}

.sb__stats {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  margin-top: 10px;
  font-size: 11.5px;
  color: var(--app-muted);
}

.sb__actions {
  display: flex;
  gap: 8px;
  margin-top: 12px;
  padding-top: 12px;
  border-top: 1px solid var(--app-border);
}

.sb__run {
  flex: 1 1 auto;
  padding: 10px;
}

.sb-form {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.sb-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
}

.sb-input,
.sb-textarea {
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

.sb-textarea {
  line-height: 1.7;
  resize: vertical;
}

.sb-days {
  display: flex;
  gap: 6px;
  flex-wrap: wrap;
}

.sb-day {
  width: 38px;
  height: 38px;
  border-radius: 11px;
  border: 1px solid var(--app-border);
  background: var(--app-surface);
  color: var(--app-text-2);
  font-family: inherit;
  font-size: 13px;
  font-weight: 700;
  cursor: pointer;
}

.sb-day--on {
  background: var(--app-brand);
  color: #fff;
  border-color: transparent;
}
</style>
