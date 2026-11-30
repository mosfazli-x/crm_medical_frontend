import type {
  DailyReportSheetRow,
  DailyReportSheetRowPayload,
  PatientOption,
} from '~/types/report'

const QUEUE_PREFIX = 'hhc.worksheet.pending.v1'
const SNAPSHOT_PREFIX = 'hhc.worksheet.snapshot.v1'

/** Cached day copies are dropped after a week so old clinical data does not linger. */
const SNAPSHOT_TTL = 1000 * 60 * 60 * 24 * 7

interface SnapshotEnvelope<T> {
  savedAt: number
  data: T
}

export interface PendingWorksheetOp {
  id: string
  date: string
  kind: 'upsert' | 'delete'
  payload?: DailyReportSheetRowPayload
  patient?: DailyReportSheetRow['patient']
  at: number
}

export interface WorksheetDayRow extends DailyReportSheetRow {
  /** True when the row currently lives in the local sync queue. */
  pending?: boolean
}

export interface WorksheetDay {
  rows: WorksheetDayRow[]
  /** The device itself reports no connection. */
  offline: boolean
  /** The API could not be reached and the last saved copy was used. */
  fromCache: boolean
}

function readJson<T>(key: string): T | null {
  if (import.meta.server) return null
  try {
    const raw = localStorage.getItem(key)
    if (!raw) return null
    return JSON.parse(raw) as T
  } catch {
    return null
  }
}

function writeJson(key: string, value: unknown): boolean {
  if (import.meta.server) return false
  try {
    localStorage.setItem(key, JSON.stringify(value))
    return true
  } catch {
    // Private-mode Safari and a full quota both land here; the app keeps
    // working, it just loses the offline copy.
    return false
  }
}

function removeKey(key: string) {
  if (import.meta.server) return
  try {
    localStorage.removeItem(key)
  } catch {
    /* ignore */
  }
}

/** Pulls the HTTP status out of whatever `$fetch` threw. */
function statusOf(error: unknown): number | null {
  const err = error as {
    status?: number
    response?: { status?: number }
    data?: { status?: number }
  }
  return err?.status ?? err?.response?.status ?? err?.data?.status ?? null
}

function isValidOp(value: unknown): value is PendingWorksheetOp {
  if (!value || typeof value !== 'object') return false
  const op = value as PendingWorksheetOp
  if (typeof op.id !== 'string' || typeof op.date !== 'string') return false
  if (op.kind !== 'upsert' && op.kind !== 'delete') return false
  if (typeof op.at !== 'number') return false
  return op.kind === 'delete' || !!op.payload
}

/**
 * Offline-first helpers for the PWA daily worksheet.
 *
 * The worksheet is meant to replace the paper A4 sheet, so it has to keep
 * accepting patients when the clinic connection drops. Every write is first
 * applied to a per-user local queue and replayed against the regular
 * `daily-reports/sheet` endpoints once the device is back online. The last
 * successful copy of each visited day is cached so the screen still renders
 * something useful with no network at all.
 *
 * Only the days a staff member actually opens are cached, the queue and the
 * cache are namespaced per user, and cached copies expire after a week.
 */
export const useDailyWorksheetPwa = () => {
  const { apiFetch } = useApi()
  const { user } = useAuth()
  const { t } = useI18n()
  const { $toast } = useNuxtApp()

  const isOnline = ref(true)
  const pending = ref<PendingWorksheetOp[]>([])
  const flushing = ref(false)

  const userKey = computed(() => user.value?.id || 'anon')
  const pendingCount = computed(() => pending.value.length)

  // ── Persistence ──────────────────────────────────────────────

  function queueKey() {
    return `${QUEUE_PREFIX}.${userKey.value}`
  }

  function loadQueue() {
    const stored = readJson<unknown>(queueKey())
    pending.value = Array.isArray(stored) ? stored.filter(isValidOp) : []
  }

  function persistQueue() {
    if (!pending.value.length) removeKey(queueKey())
    else writeJson(queueKey(), pending.value)
  }

  function snapshotKey(date: string) {
    return `${SNAPSHOT_PREFIX}.${userKey.value}.${date}`
  }

  function cacheDay(date: string, rows: DailyReportSheetRow[]) {
    const envelope: SnapshotEnvelope<DailyReportSheetRow[]> = { savedAt: Date.now(), data: rows }
    writeJson(snapshotKey(date), envelope)
  }

  function readCachedDay(date: string): DailyReportSheetRow[] | null {
    const envelope = readJson<SnapshotEnvelope<DailyReportSheetRow[]>>(snapshotKey(date))
    if (!envelope || typeof envelope.savedAt !== 'number' || !Array.isArray(envelope.data)) return null
    if (Date.now() - envelope.savedAt > SNAPSHOT_TTL) {
      removeKey(snapshotKey(date))
      return null
    }
    return envelope.data
  }

  // ── Queue ────────────────────────────────────────────────────

  /**
   * Adds or replaces the operation for a row. The original `at` is kept so a
   * replayed row keeps its position relative to the rest of the queue.
   */
  function queueOp(op: PendingWorksheetOp) {
    const index = pending.value.findIndex((item) => item.id === op.id)
    if (index === -1) {
      pending.value.push(op)
    } else {
      const existing = pending.value[index]
      pending.value[index] = { ...op, at: existing?.at ?? op.at }
    }
    persistQueue()
  }

  function removeOp(op: PendingWorksheetOp) {
    pending.value = pending.value.filter(
      (item) => !(item.id === op.id && item.at === op.at && item.kind === op.kind),
    )
    persistQueue()
  }

  function removeOpsForRow(id: string) {
    pending.value = pending.value.filter((item) => item.id !== id)
    persistQueue()
  }

  function pendingForDate(date: string) {
    return pending.value.filter((op) => op.date === date)
  }

  /** Overlays queued writes on top of the server (or cached) rows. */
  function mergePending(date: string, base: DailyReportSheetRow[]): WorksheetDayRow[] {
    const rows = new Map<string, WorksheetDayRow>()
    for (const row of base) rows.set(row.id, { ...row })

    for (const op of pendingForDate(date).slice().sort((a, b) => a.at - b.at)) {
      if (op.kind === 'upsert' && op.payload) {
        rows.set(op.id, {
          ...op.payload,
          id: op.id,
          reportDate: op.payload.reportDate,
          bankAmount: op.payload.bankAmount.toFixed(2),
          posAmount: op.payload.posAmount.toFixed(2),
          cashAmount: op.payload.cashAmount.toFixed(2),
          patient: op.patient ?? rows.get(op.id)?.patient ?? null,
          pending: true,
        })
      } else {
        rows.delete(op.id)
      }
    }

    return [...rows.values()]
  }

  // ── Reads ────────────────────────────────────────────────────

  async function loadDay(date: string): Promise<WorksheetDay> {
    if (!isOnline.value) {
      const cached = readCachedDay(date)
      return { rows: mergePending(date, cached ?? []), offline: true, fromCache: !!cached }
    }

    let response: { data?: DailyReportSheetRow[] } | undefined
    try {
      response = await apiFetch<{ data?: DailyReportSheetRow[] }>(
        `/api/daily-reports/sheet?date=${encodeURIComponent(date)}`,
      )
    } catch {
      // Server unreachable: fall back to this user's last saved copy. Queued
      // rows still render even when the day itself was never cached.
      const cached = readCachedDay(date)
      if (!cached && !pendingForDate(date).length) throw new Error('Unable to load worksheet')
      return { rows: mergePending(date, cached ?? []), offline: false, fromCache: !!cached }
    }

    if (!Array.isArray(response?.data)) throw new Error('Invalid worksheet response')
    cacheDay(date, response.data)
    return { rows: mergePending(date, response.data), offline: false, fromCache: false }
  }

  // ── Writes ───────────────────────────────────────────────────

  interface SaveRowResult {
    row: WorksheetDayRow
    queued: boolean
  }

  async function saveRow(
    id: string,
    payload: DailyReportSheetRowPayload,
    patient?: PatientOption | null,
  ): Promise<SaveRowResult> {
    const localPatient: DailyReportSheetRow['patient'] = patient
      ? { firstName: patient.firstName, lastName: patient.lastName, nationalId: patient.nationalId }
      : null

    const localRow: WorksheetDayRow = {
      id,
      ...payload,
      bankAmount: payload.bankAmount.toFixed(2),
      posAmount: payload.posAmount.toFixed(2),
      cashAmount: payload.cashAmount.toFixed(2),
      patient: localPatient,
      pending: true,
    }

    const enqueue = (): SaveRowResult => {
      queueOp({
        id,
        date: payload.reportDate,
        kind: 'upsert',
        payload,
        patient: localPatient,
        at: Date.now(),
      })
      return { row: localRow, queued: true }
    }

    if (!isOnline.value) return enqueue()

    let response: { data?: DailyReportSheetRow } | undefined
    try {
      response = await apiFetch<{ data?: DailyReportSheetRow }>(`/api/daily-reports/sheet/${id}`, {
        method: 'PUT',
        body: payload,
      })
    } catch (error) {
      const status = statusOf(error)
      // A 4xx is the server refusing the row; replaying it later would fail again.
      if (status !== null && status >= 400 && status < 500) throw error
      return enqueue()
    }

    if (!response?.data || response.data.id !== id) {
      // `apiFetch` returns `{}` after swallowing an auth failure.
      throw new Error('Worksheet save was not acknowledged')
    }

    removeOpsForRow(id)
    const cached = readCachedDay(payload.reportDate)
    if (cached) {
      cacheDay(payload.reportDate, [response.data, ...cached.filter((row) => row.id !== id)])
    }
    return { row: { ...response.data, pending: false }, queued: false }
  }

  async function deleteRow(date: string, row: WorksheetDayRow): Promise<{ queued: boolean }> {
    const cached = readCachedDay(date)
    // A row is on the server if it was loaded from there, or if it was edited
    // offline and is still present in the cached server copy. A row that only
    // exists in the queue must not trigger a server delete.
    const wasOnServer = !row.pending || !!cached?.some((item) => item.id === row.id)

    if (cached) cacheDay(date, cached.filter((item) => item.id !== row.id))

    if (!wasOnServer && cached) {
      removeOpsForRow(row.id)
      return { queued: false }
    }

    removeOpsForRow(row.id)

    const enqueue = () => {
      queueOp({ id: row.id, date, kind: 'delete', at: Date.now() })
      return { queued: true }
    }

    if (!isOnline.value) return enqueue()

    let response: { success?: boolean } | undefined
    try {
      response = await apiFetch<{ success?: boolean }>(`/api/daily-reports/sheet/${row.id}`, {
        method: 'DELETE',
      })
    } catch (error) {
      const status = statusOf(error)
      if (status === 404) return { queued: false }
      if (status !== null && status >= 400 && status < 500) throw error
      return enqueue()
    }

    if (response?.success === true) return { queued: false }
    throw new Error('Worksheet delete was not acknowledged')
  }

  /**
   * Replays the queue in the order entries were recorded.
   *
   * The loop stops at the first network / server failure so relative order is
   * preserved. Requests the server permanently rejects are dropped instead of
   * blocking the queue forever.
   */
  async function flush(): Promise<number> {
    if (flushing.value || !pending.value.length || !isOnline.value) return 0

    flushing.value = true
    let sent = 0
    let failed = false

    try {
      const operations = [...pending.value].sort((a, b) => a.at - b.at)
      for (const op of operations) {
        // A newer edit may have replaced this operation while a request was in flight.
        if (!pending.value.some((item) => item.id === op.id && item.at === op.at && item.kind === op.kind)) {
          continue
        }

        try {
          if (op.kind === 'upsert' && op.payload) {
            const response = await apiFetch<{ data?: DailyReportSheetRow }>(
              `/api/daily-reports/sheet/${op.id}`,
              { method: 'PUT', body: op.payload },
            )
            if (response?.data?.id === op.id) sent++
            removeOp(op)
          } else {
            const response = await apiFetch<{ success?: boolean }>(
              `/api/daily-reports/sheet/${op.id}`,
              { method: 'DELETE' },
            )
            if (response?.success === true) sent++
            removeOp(op)
          }
        } catch (error) {
          const status = statusOf(error)
          if (status === 404 || (status !== null && status >= 400 && status < 500)) {
            removeOp(op)
            continue
          }
          failed = true
          break
        }
      }
    } finally {
      flushing.value = false
    }

    if (sent > 0) $toast.success(t('dailyReports.sheet.pwaSynced', { count: sent }))
    if (failed) $toast.error(t('dailyReports.sheet.pwaSyncError'))
    return sent
  }

  // ── Patients ─────────────────────────────────────────────────

  function normalizeDigits(value: string) {
    return value
      .replace(/[۰-۹]/g, (digit) => String(digit.charCodeAt(0) - 1776))
      .replace(/[٠-٩]/g, (digit) => String(digit.charCodeAt(0) - 1632))
      .replace(/٫/g, '.')
  }

  async function searchPatients(query: string): Promise<PatientOption[]> {
    if (!isOnline.value) return []
    const q = query.trim()
    if (q.length < 2) return []

    const response = await apiFetch<{ data?: PatientOption[] }>(
      `/api/patients?q=${encodeURIComponent(q)}&limit=20&sort=full_name_asc`,
    )
    return Array.isArray(response?.data) ? response.data : []
  }

  async function registerPatient(input: {
    firstName: string
    lastName: string
    phone?: string
    nationalId?: string
  }): Promise<PatientOption> {
    if (!isOnline.value) throw new Error('Patient registration requires a connection')

    const formData = new FormData()
    formData.append(
      'patient',
      JSON.stringify({
        first_name: input.firstName,
        last_name: input.lastName,
        phone: input.phone || '',
        national_id: input.nationalId || null,
      }),
    )

    const response = await apiFetch<{ success?: boolean; patientId?: string }>(
      '/api/patients/register',
      { method: 'POST', body: formData },
    )
    if (!response?.patientId) throw new Error('Patient registration was not acknowledged')

    return {
      id: response.patientId,
      firstName: input.firstName,
      lastName: input.lastName,
      nationalId: input.nationalId ?? '',
      phone: input.phone || null,
      birthDate: null,
      insuranceCode: null,
      insuranceType: null,
      maritalStatus: null,
      createdAt: new Date().toISOString(),
    }
  }

  // ── Device behaviour ─────────────────────────────────────────

  /** Short confirmation buzz; silently ignored where the API is unavailable. */
  function buzz(pattern: number | number[] = 14) {
    if (import.meta.server) return
    try {
      navigator.vibrate?.(pattern)
    } catch {
      /* not supported */
    }
  }

  function handleOnline() {
    isOnline.value = true
    void flush()
  }

  function handleOffline() {
    isOnline.value = false
  }

  onMounted(() => {
    isOnline.value = navigator.onLine
    loadQueue()
    window.addEventListener('online', handleOnline)
    window.addEventListener('offline', handleOffline)
    if (isOnline.value) void flush()
  })

  onBeforeUnmount(() => {
    window.removeEventListener('online', handleOnline)
    window.removeEventListener('offline', handleOffline)
  })

  return {
    isOnline,
    pendingCount,
    pendingForDate,
    flushing,
    loadDay,
    saveRow,
    deleteRow,
    flush,
    buzz,
    normalizeDigits,
    searchPatients,
    registerPatient,
  }
}
