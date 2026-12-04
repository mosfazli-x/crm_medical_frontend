<template>
  <div class="app-rise">
    <!-- Day navigator -->
    <section class="app-card rcp-day">
      <button type="button" class="app-iconbtn" aria-label="روز قبل" @click="stepDay(-1)">
        <Icon name="lucide:chevron-right" size="20" />
      </button>
      <div class="rcp-day__label">
        <span>{{ dayLabel }}</span>
        <button v-if="!isToday" type="button" class="app-pill app-pill--teal rcp-today" @click="jumpToday">
          امروز
        </button>
      </div>
      <button type="button" class="app-iconbtn" aria-label="روز بعد" @click="stepDay(1)">
        <Icon name="lucide:chevron-left" size="20" />
      </button>
    </section>

    <!-- Stats -->
    <section class="app-grid-2 app-mt-16">
      <div class="app-stat">
        <span class="app-stat__label"><Icon name="lucide:users" size="15" /> در انتظار</span>
        <span class="app-stat__value">{{ pn(stats.waiting) }}</span>
      </div>
      <div class="app-stat">
        <span class="app-stat__label"><Icon name="lucide:stethoscope" size="15" /> در حال ویزیت</span>
        <span class="app-stat__value">{{ pn(stats.inConsultation) }}</span>
      </div>
      <div class="app-stat">
        <span class="app-stat__label"><Icon name="lucide:check-check" size="15" /> تکمیل‌شده</span>
        <span class="app-stat__value app-stat__value--income">{{ pn(stats.completed) }}</span>
      </div>
      <div class="app-stat">
        <span class="app-stat__label"><Icon name="lucide:clock" size="15" /> میانگین انتظار</span>
        <span class="app-stat__value">{{ stats.averageWaitMinutes === null ? '—' : `${pn(stats.averageWaitMinutes)}′` }}</span>
      </div>
    </section>

    <!-- Actions -->
    <div class="rcp-toolbar app-mt-16">
      <button type="button" class="app-btn app-btn--primary rcp-checkin" @click="openCheckIn">
        <Icon name="lucide:user-plus" size="17" /> پذیرش بیمار
      </button>
      <button type="button" class="app-iconbtn" aria-label="اتاق‌ها" @click="roomsOpen = true">
        <Icon name="lucide:door-open" size="18" />
      </button>
      <button type="button" class="app-iconbtn" aria-label="به‌روزرسانی" :disabled="loading" @click="load">
        <Icon name="lucide:refresh-cw" size="17" :class="{ 'app-spin': loading }" />
      </button>
    </div>

    <!-- Tabs -->
    <div class="app-seg rcp-tabs app-mt-16">
      <button
        v-for="tab in tabs"
        :key="tab.key"
        type="button"
        class="app-seg__btn"
        :class="{ active: activeTab === tab.key }"
        @click="activeTab = tab.key"
      >
        {{ tab.label }}
        <span class="rcp-count">{{ pn(tab.count) }}</span>
      </button>
    </div>

    <div v-if="loading" class="app-list app-mt-16" aria-busy="true">
      <div v-for="i in 4" :key="i" class="app-skel" style="height: 96px;" />
    </div>

    <div v-else-if="error" class="app-empty app-mt-16">
      <span class="app-empty__icon"><Icon name="lucide:triangle-alert" size="26" /></span>
      <p>دریافت صف پذیرش ناموفق بود</p>
      <button type="button" class="app-btn app-btn--ghost" style="width: auto;" @click="load">
        <Icon name="lucide:refresh-cw" size="16" /> تلاش دوباره
      </button>
    </div>

    <AppEmpty v-else-if="!visibleRows.length" icon="lucide:list-ordered" text="موردی در این بخش نیست" />

    <div v-else class="app-list app-mt-16">
      <article v-for="row in visibleRows" :key="row.id" class="app-card rcp-card">
        <span class="rcp-num" :class="`rcp-num--${row.priority}`">{{ pn(row.queueNumber) }}</span>

        <div class="rcp-body">
          <div class="rcp-head">
            <h3 class="rcp-name">{{ fullName(row) }}</h3>
            <span class="app-pill" :class="priorityPill(row.priority)">{{ priorityLabel(row.priority) }}</span>
            <span v-if="row.position" class="app-pill app-pill--teal">نفر {{ pn(row.position) }}</span>
          </div>

          <div class="rcp-meta">
            <span><Icon name="lucide:hash" size="11" /> {{ row.receptionNumber }}</span>
            <span v-if="row.doctorName"><Icon name="lucide:stethoscope" size="11" /> {{ row.doctorName }}</span>
            <span v-if="row.roomName"><Icon name="lucide:door-open" size="11" /> {{ row.roomName }}</span>
            <span v-if="row.waitingMinutes !== null">
              <Icon name="lucide:clock" size="11" /> انتظار {{ pn(row.waitingMinutes) }}′
            </span>
            <span v-if="row.consultationMinutes !== null">
              <Icon name="lucide:timer" size="11" /> ویزیت {{ pn(row.consultationMinutes) }}′
            </span>
          </div>

          <div class="rcp-actions">
            <button
              v-if="row.status === 'waiting'"
              type="button"
              class="app-btn app-btn--primary rcp-act"
              @click="act(row, 'call')"
            >
              <Icon name="lucide:megaphone" size="14" /> فراخوان
            </button>
            <button
              v-if="row.status === 'called'"
              type="button"
              class="app-btn app-btn--primary rcp-act"
              @click="act(row, 'start')"
            >
              <Icon name="lucide:play" size="14" /> شروع ویزیت
            </button>
            <button
              v-if="row.status === 'in_consultation'"
              type="button"
              class="app-btn app-btn--primary rcp-act"
              @click="act(row, 'complete')"
            >
              <Icon name="lucide:check" size="14" /> پایان ویزیت
            </button>
            <button
              v-if="row.status === 'completed'"
              type="button"
              class="app-btn app-btn--primary rcp-act"
              @click="act(row, 'checkout')"
            >
              <Icon name="lucide:log-out" size="14" /> تسویه
            </button>

            <button
              v-if="row.status === 'waiting' || row.status === 'called'"
              type="button"
              class="app-iconbtn"
              aria-label="اتاق"
              @click="openRoomPicker(row)"
            >
              <Icon name="lucide:door-open" size="15" />
            </button>
            <button
              v-if="row.status === 'waiting'"
              type="button"
              class="app-iconbtn"
              aria-label="اولویت"
              @click="cyclePriority(row)"
            >
              <Icon name="lucide:arrow-up-down" size="15" />
            </button>
            <button
              v-if="row.status === 'waiting' || row.status === 'called'"
              type="button"
              class="app-iconbtn"
              aria-label="عدم مراجعه"
              @click="act(row, 'no-show')"
            >
              <Icon name="lucide:user-x" size="15" />
            </button>
          </div>
        </div>
      </article>
    </div>

    <!-- Check-in sheet -->
    <AppSheet v-model="checkInOpen" title="پذیرش بیمار" subtitle="ثبت ورود و صدور شماره نوبت">
      <div class="rcp-form">
        <AppField label="بیمار" required>
          <button type="button" class="rcp-pick" @click="patientSearchOpen = true">
            <Icon name="lucide:search" size="16" />
            <span>{{ selectedPatient ? fullName(selectedPatient) : 'انتخاب بیمار' }}</span>
          </button>
        </AppField>

        <AppField label="پزشک">
          <select v-model="form.doctorId" class="rcp-input">
            <option value="">— انتخاب نشده —</option>
            <option v-for="d in doctors" :key="d.id" :value="d.id">{{ d.fullName }}</option>
          </select>
        </AppField>

        <div class="rcp-grid">
          <AppField label="اولویت">
            <select v-model="form.priority" class="rcp-input">
              <option value="normal">عادی</option>
              <option value="urgent">فوری</option>
              <option value="emergency">اورژانسی</option>
            </select>
          </AppField>
          <AppField label="اتاق">
            <select v-model="form.roomId" class="rcp-input">
              <option value="">— تعیین نشده —</option>
              <option v-for="r in rooms" :key="r.id" :value="r.id">{{ r.name }}</option>
            </select>
          </AppField>
        </div>

        <AppField label="یادداشت">
          <textarea v-model="form.notes" class="rcp-input" rows="2" placeholder="اختیاری" />
        </AppField>
      </div>
      <template #footer>
        <button type="button" class="app-btn app-btn--ghost" @click="checkInOpen = false">انصراف</button>
        <button
          type="button"
          class="app-btn app-btn--primary"
          :disabled="saving || !selectedPatient"
          @click="submitCheckIn"
        >
          <Icon v-if="saving" name="lucide:loader-2" size="16" class="app-spin" /> ثبت پذیرش
        </button>
      </template>
    </AppSheet>

    <!-- Room picker -->
    <AppSheet v-model="roomOpen" title="تعیین اتاق">
      <div class="app-list">
        <button
          v-for="r in rooms"
          :key="r.id"
          type="button"
          class="app-card app-pad rcp-room"
          @click="assignRoom(r.id)"
        >
          <Icon name="lucide:door-open" size="17" />
          <span class="app-row__body">
            <span class="app-row__title">{{ r.name }}</span>
            <span v-if="r.location" class="app-row__sub">{{ r.location }}</span>
          </span>
        </button>
        <button v-if="roomTarget?.roomId" type="button" class="app-btn app-btn--ghost" @click="assignRoom(null)">
          حذف اتاق
        </button>
      </div>
    </AppSheet>

    <!-- Rooms management -->
    <AppSheet v-model="roomsOpen" title="مدیریت اتاق‌ها">
      <div class="rcp-form">
        <div class="app-list">
          <div v-for="r in allRooms" :key="r.id" class="app-card app-pad rcp-room-row">
            <span class="app-row__body">
              <span class="app-row__title">{{ r.name }}</span>
              <span v-if="r.location" class="app-row__sub">{{ r.location }}</span>
            </span>
            <span class="app-pill" :class="r.isActive ? 'app-pill--green' : 'app-pill--neutral'">
              {{ r.isActive ? 'فعال' : 'غیرفعال' }}
            </span>
            <button
              v-if="r.isActive"
              type="button"
              class="app-iconbtn"
              aria-label="غیرفعال‌سازی"
              @click="deactivateRoom(r.id)"
            >
              <Icon name="lucide:trash-2" size="15" />
            </button>
          </div>
        </div>
        <AppField label="نام اتاق جدید" required>
          <input v-model="roomForm.name" class="rcp-input" type="text" placeholder="مثلاً اتاق ۱">
        </AppField>
        <AppField label="موقعیت">
          <input v-model="roomForm.location" class="rcp-input" type="text" placeholder="اختیاری">
        </AppField>
      </div>
      <template #footer>
        <button type="button" class="app-btn app-btn--ghost" @click="roomsOpen = false">بستن</button>
        <button type="button" class="app-btn app-btn--primary" :disabled="!roomForm.name.trim()" @click="createRoom">
          افزودن اتاق
        </button>
      </template>
    </AppSheet>

    <PatientSearchDialog v-model="patientSearchOpen" @select="onPatientSelected" />
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'

definePageMeta({ layout: 'app', appTitle: 'پذیرش و صف', appSubtitle: 'مدیریت انتظار و جریان بیمار' })

interface PatientOption {
  id: string
  firstName?: string | null
  lastName?: string | null
  nationalId?: string | null
  phone?: string | null
}

interface QueueRow {
  id: string
  patientId: string
  patientFirstName?: string | null
  patientLastName?: string | null
  patientPhone?: string | null
  doctorId?: string | null
  doctorName?: string | null
  roomId?: string | null
  roomName?: string | null
  queueNumber: number
  receptionNumber: string
  priority: 'normal' | 'urgent' | 'emergency'
  status: string
  position: number | null
  waitingMinutes: number | null
  consultationMinutes: number | null
}

interface Room {
  id: string
  name: string
  location?: string | null
  isActive: boolean
}

interface Doctor {
  id: string
  fullName: string | null
}

const { apiFetch } = useApi()
const { $toast } = useNuxtApp()
const { pn } = useLang()
const { formatJalaliLong, toDateStr } = useFormatting()

const currentDate = ref(new Date())
const board = ref<any>({ waiting: [], called: [], inConsultation: [], completed: [], noShow: [], cancelled: [], stats: {} })
const loading = ref(false)
const error = ref(false)
const activeTab = ref<'waiting' | 'called' | 'in_consultation' | 'completed'>('waiting')

const rooms = ref<Room[]>([])
const allRooms = ref<Room[]>([])
const doctors = ref<Doctor[]>([])

const patientSearchOpen = ref(false)
const checkInOpen = ref(false)
const roomsOpen = ref(false)
const roomOpen = ref(false)
const saving = ref(false)
const selectedPatient = ref<PatientOption | null>(null)
const roomTarget = ref<QueueRow | null>(null)

const form = ref({ doctorId: '', roomId: '', priority: 'normal' as QueueRow['priority'], notes: '' })
const roomForm = ref({ name: '', location: '' })

const dayLabel = computed(() => formatJalaliLong(currentDate.value))
const isToday = computed(() => toDateStr(currentDate.value) === toDateStr(new Date()))

const stats = computed(() => ({
  waiting: Number(board.value.stats?.waiting ?? 0),
  inConsultation: Number(board.value.stats?.inConsultation ?? 0),
  completed: Number(board.value.stats?.completed ?? 0),
  averageWaitMinutes: board.value.stats?.averageWaitMinutes ?? null,
}))

const visibleRows = computed<QueueRow[]>(() => {
  const map: Record<string, QueueRow[]> = {
    waiting: board.value.waiting || [],
    called: board.value.called || [],
    in_consultation: board.value.inConsultation || [],
    completed: board.value.completed || [],
  }
  return map[activeTab.value] || []
})

const tabs = computed(() => [
  { key: 'waiting' as const, label: 'در انتظار', count: (board.value.waiting || []).length },
  { key: 'called' as const, label: 'فراخوانده', count: (board.value.called || []).length },
  { key: 'in_consultation' as const, label: 'در ویزیت', count: (board.value.inConsultation || []).length },
  { key: 'completed' as const, label: 'پایان‌یافته', count: (board.value.completed || []).length },
])

const fullName = (p: { patientFirstName?: string | null; patientLastName?: string | null; firstName?: string | null; lastName?: string | null }) => {
  const first = p.patientFirstName ?? p.firstName ?? ''
  const last = p.patientLastName ?? p.lastName ?? ''
  return [first, last].filter(Boolean).join(' ').trim() || 'بیمار'
}

function priorityLabel(priority: string) {
  return priority === 'emergency' ? 'اورژانسی' : priority === 'urgent' ? 'فوری' : 'عادی'
}

function priorityPill(priority: string) {
  return priority === 'emergency'
    ? 'app-pill--rose'
    : priority === 'urgent'
      ? 'app-pill--amber'
      : 'app-pill--neutral'
}

function stepDay(delta: number) {
  const next = new Date(currentDate.value)
  next.setDate(next.getDate() + delta)
  currentDate.value = next
  void load()
}

function jumpToday() {
  currentDate.value = new Date()
  void load()
}

async function load() {
  loading.value = true
  error.value = false
  try {
    const date = toDateStr(currentDate.value)
    const res = await apiFetch<{ success: boolean; data: any }>(`/api/reception/board?date=${date}`)
    board.value = res?.success ? res.data : { waiting: [], called: [], inConsultation: [], completed: [], stats: {} }
  } catch {
    error.value = true
  } finally {
    loading.value = false
  }
}

async function loadRooms() {
  try {
    const [active, all] = await Promise.all([
      apiFetch<{ success: boolean; data: Room[] }>('/api/reception/rooms'),
      apiFetch<{ success: boolean; data: Room[] }>('/api/reception/rooms?includeInactive=true'),
    ])
    rooms.value = active?.success ? active.data || [] : []
    allRooms.value = all?.success ? all.data || [] : []
  } catch {
    rooms.value = []
    allRooms.value = []
  }
}

async function loadDoctors() {
  try {
    const res = await apiFetch<{ success: boolean; data: Doctor[] }>('/api/scheduling/doctors')
    doctors.value = res?.success ? res.data || [] : []
  } catch {
    doctors.value = []
  }
}

function openCheckIn() {
  selectedPatient.value = null
  form.value = { doctorId: '', roomId: '', priority: 'normal', notes: '' }
  checkInOpen.value = true
}

function onPatientSelected(patient: PatientOption) {
  selectedPatient.value = patient
}

async function submitCheckIn() {
  if (!selectedPatient.value) return
  saving.value = true
  try {
    const body: Record<string, unknown> = {
      patientId: selectedPatient.value.id,
      queueDate: toDateStr(currentDate.value),
      priority: form.value.priority,
    }
    if (form.value.doctorId) body.doctorId = form.value.doctorId
    if (form.value.roomId) body.roomId = form.value.roomId
    if (form.value.notes.trim()) body.notes = form.value.notes.trim()

    const res = await apiFetch<{ success: boolean; data: { queueNumber: number } }>('/api/reception/check-in', {
      method: 'POST',
      body,
    })
    if (res?.success) {
      $toast.success(`پذیرش ثبت شد — نوبت ${pn(res.data.queueNumber)}`)
      checkInOpen.value = false
      await load()
    }
  } catch (err) {
    const e = err as { data?: { error?: string } }
    $toast.error(e.data?.error || 'ثبت پذیرش ناموفق بود')
  } finally {
    saving.value = false
  }
}

async function act(row: QueueRow, action: string) {
  try {
    const res = await apiFetch<{ success: boolean }>(`/api/reception/queue/${row.id}/${action}`, { method: 'POST' })
    if (res?.success) {
      $toast.success('وضعیت به‌روزرسانی شد')
      await load()
    }
  } catch (err) {
    const e = err as { data?: { error?: string } }
    $toast.error(e.data?.error || 'عملیات ناموفق بود')
  }
}

async function cyclePriority(row: QueueRow) {
  const next = row.priority === 'normal' ? 'urgent' : row.priority === 'urgent' ? 'emergency' : 'normal'
  try {
    const res = await apiFetch<{ success: boolean }>(`/api/reception/queue/${row.id}/priority`, {
      method: 'PATCH',
      body: { priority: next },
    })
    if (res?.success) {
      $toast.success(`اولویت: ${priorityLabel(next)}`)
      await load()
    }
  } catch {
    $toast.error('تغییر اولویت ناموفق بود')
  }
}

function openRoomPicker(row: QueueRow) {
  roomTarget.value = row
  roomOpen.value = true
}

async function assignRoom(roomId: string | null) {
  if (!roomTarget.value) return
  try {
    const res = await apiFetch<{ success: boolean }>(`/api/reception/queue/${roomTarget.value.id}/room`, {
      method: 'PATCH',
      body: { roomId },
    })
    if (res?.success) {
      $toast.success('اتاق تعیین شد')
      roomOpen.value = false
      await load()
    }
  } catch {
    $toast.error('تعیین اتاق ناموفق بود')
  }
}

async function createRoom() {
  if (!roomForm.value.name.trim()) return
  try {
    const res = await apiFetch<{ success: boolean }>('/api/reception/rooms', {
      method: 'POST',
      body: {
        name: roomForm.value.name.trim(),
        location: roomForm.value.location.trim() || undefined,
      },
    })
    if (res?.success) {
      $toast.success('اتاق ثبت شد')
      roomForm.value = { name: '', location: '' }
      await loadRooms()
    }
  } catch {
    $toast.error('ثبت اتاق ناموفق بود')
  }
}

async function deactivateRoom(id: string) {
  try {
    const res = await apiFetch<{ success: boolean }>(`/api/reception/rooms/${id}`, { method: 'DELETE' })
    if (res?.success) {
      $toast.success('اتاق غیرفعال شد')
      await loadRooms()
    }
  } catch {
    $toast.error('غیرفعال‌سازی ناموفق بود')
  }
}

onMounted(async () => {
  await Promise.all([load(), loadRooms(), loadDoctors()])
})
</script>

<style scoped>
.rcp-day {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 12px 14px;
}

.rcp-day__label {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 14.5px;
  font-weight: 700;
}

.rcp-today {
  font-size: 11px;
}

.rcp-toolbar {
  display: flex;
  align-items: center;
  gap: 8px;
}

.rcp-checkin {
  flex: 1 1 auto;
  width: auto;
}

.rcp-tabs {
  display: flex;
  width: 100%;
  overflow-x: auto;
}

.rcp-tabs .app-seg__btn {
  flex: 1 0 auto;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 5px;
  font-size: 12px;
  white-space: nowrap;
}

.rcp-count {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 17px;
  height: 17px;
  padding: 0 5px;
  border-radius: 999px;
  background: var(--app-surface-2);
  font-size: 10.5px;
  font-weight: 700;
}

.rcp-card {
  display: flex;
  gap: 12px;
  padding: 14px;
}

.rcp-num {
  flex: 0 0 auto;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 44px;
  height: 44px;
  border-radius: 13px;
  font-size: 17px;
  font-weight: 800;
  background: var(--app-brand-soft);
  color: var(--app-brand);
}

.rcp-num--urgent {
  background: #fef3c7;
  color: #b45309;
}

.rcp-num--emergency {
  background: #ffe4e6;
  color: #be123c;
}

.rcp-body {
  flex: 1 1 auto;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.rcp-head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
}

.rcp-name {
  font-size: 14.5px;
  font-weight: 700;
  margin: 0;
}

.rcp-meta {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  font-size: 11.5px;
  color: var(--app-text-2);
}

.rcp-meta span {
  display: inline-flex;
  align-items: center;
  gap: 4px;
}

.rcp-actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
}

.rcp-act {
  width: auto;
  padding: 8px 12px;
  font-size: 12.5px;
}

.rcp-form {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.rcp-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
}

.rcp-input {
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

.rcp-input:focus {
  border-color: var(--app-brand);
  box-shadow: 0 0 0 3px var(--app-brand-soft);
}

.rcp-pick {
  display: flex;
  align-items: center;
  gap: 8px;
  width: 100%;
  padding: 11px 12px;
  border-radius: 12px;
  border: 1px dashed var(--app-border);
  background: var(--app-surface);
  color: var(--app-text);
  font-family: inherit;
  font-size: 13.5px;
  cursor: pointer;
}

.rcp-room {
  display: flex;
  align-items: center;
  gap: 10px;
  width: 100%;
  text-align: start;
  cursor: pointer;
}

.rcp-room-row {
  display: flex;
  align-items: center;
  gap: 10px;
}
</style>
