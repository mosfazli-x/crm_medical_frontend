import { getCurrentScope, onScopeDispose, ref } from 'vue'

export type ScribeSessionStatus =
  | 'consented'
  | 'transcribing'
  | 'transcribed'
  | 'extracting'
  | 'extracted'
  | 'approved'
  | 'failed'
  | 'discarded'

export type ScribeConfidence = 'high' | 'medium' | 'low'
export type ScribeSource = 'stated' | 'inferred'
export type ScribeDiagnosisStatus = 'confirmed' | 'suspected' | 'differential' | 'historical'

export type ScribeSoapKey =
  | 'chiefComplaint'
  | 'historyOfPresentIllness'
  | 'symptoms'
  | 'examination'
  | 'findings'
  | 'assessment'
  | 'plan'

export interface ScribeSoapField {
  text: string
  confidence: ScribeConfidence
  source: ScribeSource
}

export type ScribeVitalKey =
  | 'bloodPressureSystolic'
  | 'bloodPressureDiastolic'
  | 'heartRate'
  | 'respiratoryRate'
  | 'temperatureCelsius'
  | 'oxygenSaturation'
  | 'weightKg'
  | 'heightCm'
  | 'painScore'

export interface ScribeVitalsDraft extends Record<ScribeVitalKey, number | null> {
  notes: string | null
  confidence: ScribeConfidence
  source: ScribeSource
}

export interface ScribeDiagnosisDraft {
  description: string
  icdCode: string | null
  icdTitle?: string | null
  icdTitleFa?: string | null
  clinicalStatus: ScribeDiagnosisStatus
  notes: string | null
  confidence: ScribeConfidence
  source: ScribeSource
}

export interface ScribeFollowUpDraft {
  nextVisitDate: string | null
  instructions: string | null
  confidence: ScribeConfidence
  source: ScribeSource
}

export interface ScribeDraft {
  soap: Record<ScribeSoapKey, ScribeSoapField>
  vitals: ScribeVitalsDraft | null
  diagnoses: ScribeDiagnosisDraft[]
  followUp: ScribeFollowUpDraft | null
  warnings: string[]
}

/** Visit entry shown in the patient-record visit picker. */
export interface ScribeVisitOption {
  id: string
  label: string
  type?: string | null
}

export interface ScribeSession {
  id: string
  visitId: string
  patientId: string
  createdById: string | null
  status: ScribeSessionStatus
  language: string
  consentConfirmed: boolean
  consentConfirmedAt: string
  consentConfirmedById: string | null
  audio: {
    hasAudio: boolean
    mimeType: string | null
    sizeBytes: number | null
    durationMs: number | null
    retentionUntil: string | null
    deletedAt: string | null
  }
  transcription: {
    provider: string | null
    model: string | null
    durationMs: number | null
    detectedLanguage: string | null
    transcribedAt: string | null
  }
  transcript: string | null
  originalTranscript: string | null
  transcriptSegments: Array<{ startMs: number; endMs: number; text: string }>
  extraction: {
    provider: string | null
    model: string | null
    promptVersion: string | null
    extractedAt: string | null
  }
  draft: ScribeDraft | null
  error: {
    stage: string | null
    code: string | null
    message: string | null
  } | null
  approval: {
    approvedAt: string
    approvedById: string | null
    result: ScribeApprovalResult | null
  } | null
  discardedAt: string | null
  createdAt: string
  updatedAt: string
}

export interface ScribeApprovalResult {
  visitFieldsUpdated?: string[]
  skippedFields?: string[]
  nextVisitDateUpdated?: boolean
  vitalSignId?: string | null
  diagnosisIds?: string[]
}

export interface ScribeApprovePayload {
  draft: ScribeDraft
  applySoap?: boolean
  applyVitals?: boolean
  applyDiagnoses?: boolean
  applyFollowUpDate?: boolean
  overwriteExistingFields?: boolean
}

export interface ScribeApproveResponse {
  session: ScribeSession
  alreadyApproved: boolean
}

interface ApiEnvelope<T> {
  success?: boolean
  data?: T
  message?: string
  error?: string
  alreadyApproved?: boolean
}

const POLL_INTERVAL_MS = 2000
const MAX_POLL_FAILURES = 5
const PROCESSING_STATUSES: ScribeSessionStatus[] = ['transcribing', 'extracting']

/** Mirrors the backend default (`VISIT_SCRIBE_MAX_AUDIO_MB`). */
export const SCRIBE_AUDIO_MAX_BYTES = 25 * 1024 * 1024

const MIME_EXTENSIONS: Record<string, string> = {
  'audio/webm': 'webm',
  'audio/ogg': 'ogg',
  'audio/mp4': 'm4a',
  'audio/mpeg': 'mp3',
  'audio/wav': 'wav',
  'audio/x-wav': 'wav',
  'audio/flac': 'flac',
  'audio/aac': 'aac',
}

export function audioExtensionForMime(mime: string | undefined | null): string {
  if (!mime) return 'webm'
  const base = mime.split(';')[0]?.trim().toLowerCase() ?? ''
  return MIME_EXTENSIONS[base] ?? 'webm'
}

/** Extracts the human-readable message from an API / network error. */
export function resolveScribeError(err: unknown, fallback: string): string {
  if (typeof err === 'object' && err !== null) {
    const data = (err as { data?: { error?: unknown; message?: unknown } }).data
    if (typeof data?.error === 'string' && data.error.trim()) return data.error
    if (typeof data?.message === 'string' && data.message.trim()) return data.message
    const status = (err as { statusCode?: unknown; status?: unknown }).statusCode ??
      (err as { status?: unknown }).status
    if (status === 413) return fallback
    const message = (err as { message?: unknown }).message
    if (typeof message === 'string' && message.trim() && message !== 'Request failed') return message
  }
  return fallback
}

export function useVisitScribe() {
  const { apiFetch } = useApi()

  const session = ref<ScribeSession | null>(null)
  const busy = ref<string | null>(null)
  const error = ref<string | null>(null)

  let pollTimer: ReturnType<typeof setTimeout> | null = null
  let pollToken = 0

  function stopPolling() {
    pollToken += 1
    if (pollTimer) {
      clearTimeout(pollTimer)
      pollTimer = null
    }
  }

  /** Polls a processing session until it leaves `transcribing` / `extracting`. */
  function pollSession(visitId: string, sessionId: string) {
    stopPolling()
    const token = pollToken
    let failures = 0

    const tick = async () => {
      if (token !== pollToken) return
      try {
        const res = await apiFetch<ApiEnvelope<ScribeSession>>(
          sessionUrl(visitId, sessionId),
        )
        if (token !== pollToken) return
        failures = 0
        if (res?.success && res.data) {
          session.value = res.data
          error.value = null
          if (!PROCESSING_STATUSES.includes(res.data.status)) return
        }
      } catch {
        if (token !== pollToken) return
        failures += 1
        if (failures >= MAX_POLL_FAILURES) {
          error.value = 'poll_failed'
          return
        }
      }
      if (token === pollToken) pollTimer = setTimeout(tick, POLL_INTERVAL_MS)
    }

    pollTimer = setTimeout(tick, POLL_INTERVAL_MS)
  }

  function sessionUrl(visitId: string, sessionId?: string, action?: string): string {
    const root = `/api/visits/${encodeURIComponent(visitId)}/scribe/sessions`
    if (!sessionId) return root
    const base = `${root}/${encodeURIComponent(sessionId)}`
    return action ? `${base}/${action}` : base
  }

  async function run<T>(label: string, task: () => Promise<T>): Promise<T> {
    busy.value = label
    error.value = null
    try {
      return await task()
    } finally {
      if (busy.value === label) busy.value = null
    }
  }

  function unwrapSession(res: ApiEnvelope<ScribeSession>): ScribeSession {
    if (!res || res.success !== true || !res.data) {
      throw new Error('Unexpected server response')
    }
    session.value = res.data
    return res.data
  }

  async function listSessions(visitId: string): Promise<ScribeSession[]> {
    const res = await run('list', () =>
      apiFetch<ApiEnvelope<ScribeSession[]>>(sessionUrl(visitId)),
    )
    return Array.isArray(res?.data) ? res.data : []
  }

  async function getSession(visitId: string, sessionId: string): Promise<ScribeSession> {
    const res = await run('get', () =>
      apiFetch<ApiEnvelope<ScribeSession>>(sessionUrl(visitId, sessionId)),
    )
    return unwrapSession(res)
  }

  async function createSession(visitId: string, language: string): Promise<ScribeSession> {
    const res = await run('create', () =>
      apiFetch<ApiEnvelope<ScribeSession>>(sessionUrl(visitId), {
        method: 'POST',
        body: { consentConfirmed: true, language },
      }),
    )
    return unwrapSession(res)
  }

  async function uploadAudio(
    visitId: string,
    sessionId: string,
    blob: Blob,
    durationMs: number,
  ): Promise<ScribeSession> {
    const form = new FormData()
    form.append('audio', blob, `consultation.${audioExtensionForMime(blob.type)}`)
    form.append('durationMs', String(Math.max(1, Math.round(durationMs))))
    const res = await run('upload', () =>
      apiFetch<ApiEnvelope<ScribeSession>>(sessionUrl(visitId, sessionId, 'audio'), {
        method: 'POST',
        body: form,
      }),
    )
    return unwrapSession(res)
  }

  async function retryTranscription(visitId: string, sessionId: string): Promise<ScribeSession> {
    const res = await run('retry-transcription', () =>
      apiFetch<ApiEnvelope<ScribeSession>>(
        sessionUrl(visitId, sessionId, 'transcription/retry'),
        { method: 'POST' },
      ),
    )
    return unwrapSession(res)
  }

  async function saveTranscript(
    visitId: string,
    sessionId: string,
    transcript: string,
  ): Promise<ScribeSession> {
    const res = await run('transcript', () =>
      apiFetch<ApiEnvelope<ScribeSession>>(sessionUrl(visitId, sessionId, 'transcript'), {
        method: 'PATCH',
        body: { transcript },
      }),
    )
    return unwrapSession(res)
  }

  async function extractDraft(
    visitId: string,
    sessionId: string,
    transcript?: string,
  ): Promise<ScribeSession> {
    const body = transcript && transcript.trim() ? { transcript: transcript.trim() } : {}
    const res = await run('extract', () =>
      apiFetch<ApiEnvelope<ScribeSession>>(sessionUrl(visitId, sessionId, 'extract'), {
        method: 'POST',
        body,
      }),
    )
    return unwrapSession(res)
  }

  async function saveDraft(
    visitId: string,
    sessionId: string,
    draft: ScribeDraft,
  ): Promise<ScribeSession> {
    const res = await run('draft', () =>
      apiFetch<ApiEnvelope<ScribeSession>>(sessionUrl(visitId, sessionId, 'draft'), {
        method: 'PATCH',
        body: { draft },
      }),
    )
    return unwrapSession(res)
  }

  async function approve(
    visitId: string,
    sessionId: string,
    payload: ScribeApprovePayload,
  ): Promise<ScribeApproveResponse> {
    const res = await run('approve', () =>
      apiFetch<ApiEnvelope<ScribeSession>>(sessionUrl(visitId, sessionId, 'approve'), {
        method: 'POST',
        body: payload,
      }),
    )
    const updated = unwrapSession(res)
    return { session: updated, alreadyApproved: Boolean(res.alreadyApproved) }
  }

  async function discardSession(visitId: string, sessionId: string): Promise<ScribeSession> {
    const res = await run('discard', () =>
      apiFetch<ApiEnvelope<ScribeSession>>(sessionUrl(visitId, sessionId), {
        method: 'DELETE',
      }),
    )
    const discarded = unwrapSession(res)
    stopPolling()
    return discarded
  }

  if (getCurrentScope()) {
    onScopeDispose(stopPolling)
  }

  return {
    session,
    busy,
    error,
    listSessions,
    getSession,
    createSession,
    uploadAudio,
    retryTranscription,
    saveTranscript,
    extractDraft,
    saveDraft,
    approve,
    discardSession,
    pollSession,
    stopPolling,
  }
}
