/**
 * usePatientRecord — normalizes the unified patient profile payload
 * (`GET /api/patients/:id/profile`) into a single, typed view model.
 *
 * The profile endpoint returns every clinical domain in one call. The record
 * page renders all of them, so normalization happens once here instead of in
 * every panel; panels stay presentational and only format dates/labels.
 */
import { computed, type ComputedRef, type Ref } from 'vue'

type Raw = Record<string, unknown>

export interface RecordIdentity {
  id: string
  firstName: string
  lastName: string
  fullName: string
  initials: string
  nationalId: string
  phone: string
  birthDate: string
  birthDateExact: boolean | null
  age: number | null
  maritalStatus: string
  address: string
  insuranceType: string
  insuranceLabel: string
  insuranceCode: string
  createdAt: string
  updatedAt: string
  confidentialNotes: string
}

export interface RecordLifestyle {
  smoking: string
  bmi: string
  exercise: string
  alcohol: string
}

export interface RecordAllergy {
  id: string
  substance: string
  severity: string
}

export interface RecordDisease {
  id: string
  name: string
  diagnosedAt: string
  isActive: boolean
  notes: string
}

export interface RecordMedication {
  id: string
  name: string
  dosage: string
  isCurrent: boolean
  notes: string
}

export interface RecordVisit {
  id: string
  date: string
  type: string
  reason: string
  notes: string
  status: string
  duration: number | null
  nextVisit: string
}

export interface RecordSchedule {
  id: string
  type: string
  dueDate: string
  status: string
  riskLevel: string
  notes: string
  overdue: boolean
}

export interface RecordScreeningResult {
  id: string
  type: string
  performedDate: string
  result: string
  nextDueDate: string
  facility: string
  notes: string
}

export interface RecordLab {
  id: string
  testName: string
  value: string
  unit: string
  category: string
  isAbnormal: boolean
  performedDate: string
  referenceLow: string
  referenceHigh: string
}

export interface RecordVaccination {
  id: string
  name: string
  dose: string
  date: string
  nextDose: string
  status: string
  manufacturer: string
  lot: string
  site: string
  administeredBy: string
  notes: string
}

export interface RecordPregnancy {
  id: string
  gravida: number | null
  status: string
  lmp: string
  edd: string
  endDate: string
  weeks: number | null
  days: number | null
  outcome: string
  deliveryMethod: string
  anesthesia: string
  complications: number
  newborns: number
  notes: string
}

export interface RecordPrenatalVisit {
  id: string
  date: string
  gestationalAge: string
  weight: string
  bloodPressure: string
  notes: string
}

export interface RecordReproductiveSummary {
  gravida: number | null
  para: number | null
  abortus: number | null
  ectopics: number | null
  liveBirths: number | null
  pretermBirths: number | null
  stillbirths: number | null
  cSections: number | null
  vaginalDeliveries: number | null
}

export interface RecordMenstrual {
  menarcheAge: number | null
  cycleLength: number | null
  cycleLengthMax: number | null
  flowDuration: number | null
  flowSeverity: string
  lmpDate: string
  dysmenorrheaSeverity: string
  dysmenorrheaVas: number | null
  pmsPmdd: string
  intermenstrualBleeding: string
  notes: string
}

export interface RecordSexual {
  isActive: boolean | null
  partnersCount: number | null
  dyspareunia: string
  notes: string
}

export interface RecordSurgery {
  id: string
  type: string
  date: string
  hospital: string
  surgeon: string
  indication: string
  notes: string
}

export interface RecordContraceptive {
  id: string
  method: string
  startDate: string
  endDate: string
  isCurrent: boolean
  reason: string
}

export interface RecordFamilyHistory {
  id: string
  relationship: string
  condition: string
  ageAtDiagnosis: number | null
  isDeceased: boolean
}

export interface RecordAttachment {
  id: string
  fileType: string
  fileName: string
  fileSize: number | null
  mimeType: string
  createdAt: string
  extractionStatus: string
  extractionType: string
}

export interface RecordConsent {
  id: string
  type: string
  isGranted: boolean
  grantedAt: string
  revokedAt: string
  expiresAt: string
  notes: string
}

export interface RecordPostpartum {
  id: string
  deliveryDate: string
  feedingMethod: string
  complications: string
  notes: string
}

export interface PatientRecordModel {
  identity: RecordIdentity
  lifestyle: RecordLifestyle
  allergies: RecordAllergy[]
  diseases: RecordDisease[]
  activeDiseases: RecordDisease[]
  medications: RecordMedication[]
  currentMedications: RecordMedication[]
  visits: RecordVisit[]
  lastVisit: RecordVisit | null
  nextVisitDate: string
  schedules: RecordSchedule[]
  screeningResults: RecordScreeningResult[]
  overdueSchedules: RecordSchedule[]
  upcomingSchedules: RecordSchedule[]
  labs: RecordLab[]
  abnormalLabs: RecordLab[]
  vaccinations: RecordVaccination[]
  upcomingDoses: RecordVaccination[]
  pregnancies: RecordPregnancy[]
  currentPregnancy: RecordPregnancy | null
  prenatalVisits: RecordPrenatalVisit[]
  postpartum: RecordPostpartum | null
  fetalMeasurementCount: number
  reproductiveSummary: RecordReproductiveSummary
  menstrual: RecordMenstrual | null
  sexual: RecordSexual | null
  surgeries: RecordSurgery[]
  contraceptives: RecordContraceptive[]
  familyHistory: RecordFamilyHistory[]
  attachments: RecordAttachment[]
  attachmentsByType: Record<string, RecordAttachment[]>
  consents: RecordConsent[]
  hasObstetricData: boolean
  hasReproductiveData: boolean
  counts: {
    visits: number
    problems: number
    allergies: number
    medications: number
    screeningsDue: number
    abnormalLabs: number
    vaccinations: number
    documents: number
    pregnancies: number
    consents: number
  }
}

function isRaw(value: unknown): value is Raw {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function toRaw(value: unknown): Raw {
  return isRaw(value) ? value : {}
}

function rows(value: unknown): Raw[] {
  return Array.isArray(value) ? value.filter(isRaw) : []
}

function num(value: unknown): number | null {
  if (value === null || value === undefined || value === '') return null
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : null
}

function flag(value: unknown, fallback: boolean): boolean {
  return typeof value === 'boolean' ? value : fallback
}

function text(value: unknown): string {
  if (value === null || value === undefined) return ''
  if (typeof value === 'string') return value
  if (typeof value === 'number' || typeof value === 'boolean') return String(value)
  return ''
}

/** ISO day (YYYY-MM-DD) in local time, used for date-only comparisons. */
function dayKey(value: string): string {
  return value.slice(0, 10)
}

export function isScheduleOverdue(schedule: RecordSchedule, today = dayKey(new Date().toISOString())): boolean {
  if (schedule.status === 'completed' || schedule.status === 'cancelled') return false
  if (schedule.status === 'overdue') return true
  if (!schedule.dueDate) return false
  return dayKey(schedule.dueDate) < today
}

export function formatFileSize(bytes: number | null): string {
  if (!bytes || bytes <= 0) return '—'
  const units = ['B', 'KB', 'MB', 'GB']
  let size = bytes
  let unit = 0
  while (size >= 1024 && unit < units.length - 1) {
    size /= 1024
    unit += 1
  }
  return `${size >= 10 || unit === 0 ? Math.round(size) : size.toFixed(1)} ${units[unit]}`
}

export function calculateAge(birthDate: string): number | null {
  if (!birthDate) return null
  const dob = new Date(birthDate)
  if (Number.isNaN(dob.getTime())) return null
  const now = new Date()
  let years = now.getFullYear() - dob.getFullYear()
  const monthDiff = now.getMonth() - dob.getMonth()
  if (monthDiff < 0 || (monthDiff === 0 && now.getDate() < dob.getDate())) years -= 1
  return years >= 0 ? years : null
}

export function usePatientRecord(profile: Ref<unknown>): ComputedRef<PatientRecordModel> {
  return computed<PatientRecordModel>(() => {
    const root = toRaw(profile.value)
    const info = toRaw(root.basicInfo)
    const history = toRaw(root.medicalHistory)
    const repro = toRaw(root.reproductiveHealth)
    const obstetric = toRaw(root.obstetricHistory)
    const screening = toRaw(root.screenings)
    const attach = toRaw(root.attachments)
    const insuranceInfo = toRaw(info.insuranceInfo)

    const firstName = text(info.firstName)
    const lastName = text(info.lastName)
    const birthDate = text(info.birthDate)

    const allergies: RecordAllergy[] = rows(history.allergies).map(row => ({
      id: text(row.id),
      substance: text(row.substance),
      severity: text(row.severity),
    }))

    const diseases: RecordDisease[] = rows(history.diseases).map(row => ({
      id: text(row.id),
      name: text(row.name),
      diagnosedAt: text(row.diagnosedAt),
      isActive: flag(row.isActive, true),
      notes: text(row.notes),
    }))

    const medications: RecordMedication[] = rows(history.medications).map(row => ({
      id: text(row.id),
      name: text(row.name),
      dosage: text(row.dosage),
      isCurrent: flag(row.isCurrent, true),
      notes: text(row.notes),
    }))

    const visits: RecordVisit[] = rows(root.visits)
      .map(row => ({
        id: text(row.id),
        date: text(row.visitDate) || text(row.createdAt),
        type: text(row.visitType),
        reason: text(row.visitReason),
        notes: text(row.notes),
        status: text(row.status),
        duration: num(row.durationMinutes),
        nextVisit: text(row.nextVisitDate),
      }))
      .sort((a, b) => b.date.localeCompare(a.date))

    const today = dayKey(new Date().toISOString())
    const schedules: RecordSchedule[] = rows(screening.schedules)
      .map(row => {
        const schedule: RecordSchedule = {
          id: text(row.id),
          type: text(row.screeningType),
          dueDate: text(row.dueDate),
          status: text(row.status),
          riskLevel: text(row.riskLevel),
          notes: text(row.notes),
          overdue: false,
        }
        schedule.overdue = isScheduleOverdue(schedule, today)
        return schedule
      })
      .sort((a, b) => a.dueDate.localeCompare(b.dueDate))

    const screeningResults: RecordScreeningResult[] = rows(screening.results)
      .map(row => ({
        id: text(row.id),
        type: text(row.screeningType),
        performedDate: text(row.performedDate),
        result: text(row.result),
        nextDueDate: text(row.nextDueDate),
        facility: text(row.facilityName),
        notes: text(row.notes),
      }))
      .sort((a, b) => b.performedDate.localeCompare(a.performedDate))

    const labs: RecordLab[] = rows(root.labResults)
      .map(row => ({
        id: text(row.id),
        testName: text(row.testName),
        value: text(row.value),
        unit: text(row.unit),
        category: text(row.category),
        isAbnormal: row.isAbnormal === true,
        performedDate: text(row.performedDate) || text(row.createdAt),
        referenceLow: text(row.referenceRangeLow),
        referenceHigh: text(row.referenceRangeHigh),
      }))
      .sort((a, b) => b.performedDate.localeCompare(a.performedDate))

    const vaccinations: RecordVaccination[] = rows(history.vaccinations)
      .map(row => ({
        id: text(row.id),
        name: text(row.vaccineName),
        dose: text(row.doseNumber),
        date: text(row.dateAdministered),
        nextDose: text(row.nextDoseDate),
        status: text(row.status),
        manufacturer: text(row.manufacturer),
        lot: text(row.lotNumber),
        site: text(row.site),
        administeredBy: text(row.administeredBy),
        notes: text(row.notes),
      }))
      .sort((a, b) => b.date.localeCompare(a.date))

    const pregnancies: RecordPregnancy[] = rows(obstetric.pregnancies)
      .map(row => ({
        id: text(row.id),
        gravida: num(row.gravidaIndex),
        status: text(row.status),
        lmp: text(row.lmp),
        edd: text(row.edd),
        endDate: text(row.endDate),
        weeks: num(row.gestationalAgeWeeks),
        days: num(row.gestationalAgeDays),
        outcome: text(row.outcome),
        deliveryMethod: text(row.deliveryMethod),
        anesthesia: text(row.anesthesiaType),
        complications: Array.isArray(row.maternalComplications) ? row.maternalComplications.length : 0,
        newborns: Array.isArray(row.newbornsDetails) ? row.newbornsDetails.length : 0,
        notes: text(row.notes),
      }))
      .sort((a, b) => (a.gravida ?? 0) - (b.gravida ?? 0))

    const prenatalVisits: RecordPrenatalVisit[] = rows(obstetric.prenatalVisits)
      .map(row => ({
        id: text(row.id),
        date: text(row.visitDate),
        gestationalAge: text(row.gestationalAge),
        weight: text(row.weightKg) || text(row.maternalWeight),
        bloodPressure: text(row.bloodPressure),
        notes: text(row.notes),
      }))
      .sort((a, b) => b.date.localeCompare(a.date))

    const postpartumRaw = toRaw(obstetric.postpartumCare)
    const postpartum: RecordPostpartum | null = Object.keys(postpartumRaw).length
      ? {
          id: text(postpartumRaw.id),
          deliveryDate: text(postpartumRaw.deliveryDate),
          feedingMethod: text(postpartumRaw.feedingMethod),
          complications: text(postpartumRaw.complications),
          notes: text(postpartumRaw.notes),
        }
      : null

    const summaryRaw = toRaw(repro.summary)
    const reproductiveSummary: RecordReproductiveSummary = {
      gravida: num(summaryRaw.gravida),
      para: num(summaryRaw.para),
      abortus: num(summaryRaw.abortions),
      ectopics: num(summaryRaw.ectopics),
      liveBirths: num(summaryRaw.liveBirths),
      pretermBirths: num(summaryRaw.pretermBirths),
      stillbirths: num(summaryRaw.stillbirths),
      cSections: num(summaryRaw.cesareanSections),
      vaginalDeliveries: num(summaryRaw.vaginalDeliveries),
    }

    const menstrualRaw = toRaw(repro.menstrualHistory)
    const menstrual: RecordMenstrual | null = Object.keys(menstrualRaw).length
      ? {
          menarcheAge: num(menstrualRaw.menarcheAge),
          cycleLength: num(menstrualRaw.cycleLength),
          cycleLengthMax: num(menstrualRaw.cycleLengthMax),
          flowDuration: num(menstrualRaw.flowDuration),
          flowSeverity: text(menstrualRaw.flowSeverity),
          lmpDate: text(menstrualRaw.lmpDate),
          dysmenorrheaSeverity: text(menstrualRaw.dysmenorrheaSeverity),
          dysmenorrheaVas: num(menstrualRaw.dysmenorrheaVAS),
          pmsPmdd: text(menstrualRaw.pmsPmdd),
          intermenstrualBleeding: text(menstrualRaw.intermenstrualBleeding),
          notes: text(menstrualRaw.notes),
        }
      : null

    const sexualRaw = toRaw(repro.sexualHistory)
    const sexual: RecordSexual | null = Object.keys(sexualRaw).length
      ? {
          isActive: typeof sexualRaw.isActive === 'boolean' ? sexualRaw.isActive : null,
          partnersCount: num(sexualRaw.partnersCount),
          dyspareunia: text(sexualRaw.dyspareunia),
          notes: text(sexualRaw.notes),
        }
      : null

    const surgeries: RecordSurgery[] = rows(repro.surgeries).map(row => ({
      id: text(row.id),
      type: text(row.surgeryType),
      date: text(row.surgeryDate),
      hospital: text(row.hospital),
      surgeon: text(row.surgeonName),
      indication: text(row.indication),
      notes: text(row.notes),
    }))

    const contraceptives: RecordContraceptive[] = rows(repro.contraceptives).map(row => ({
      id: text(row.id),
      method: text(row.method),
      startDate: text(row.startDate),
      endDate: text(row.endDate),
      isCurrent: flag(row.isCurrent, !row.endDate),
      reason: text(row.reasonForDiscontinuation),
    }))

    const familyHistory: RecordFamilyHistory[] = rows(repro.familyHistory).map(row => ({
      id: text(row.id),
      relationship: text(row.relationship),
      condition: text(row.condition),
      ageAtDiagnosis: num(row.ageAtDiagnosis),
      isDeceased: row.isDeceased === true,
    }))

    const attachments: RecordAttachment[] = Object.values(attach)
      .flatMap(group => rows(group))
      .map(row => ({
        id: text(row.id),
        fileType: text(row.fileType),
        fileName: text(row.fileName),
        fileSize: num(row.fileSize),
        mimeType: text(row.mimeType),
        createdAt: text(row.createdAt),
        extractionStatus: text(row.extractionStatus),
        extractionType: text(row.extractionDocumentType),
      }))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))

    const attachmentsByType: Record<string, RecordAttachment[]> = {}
    for (const file of attachments) {
      const key = file.fileType || 'other'
      const bucket = attachmentsByType[key] ?? (attachmentsByType[key] = [])
      bucket.push(file)
    }

    const consents: RecordConsent[] = rows(root.consents).map(row => ({
      id: text(row.id),
      type: text(row.consentType),
      isGranted: flag(row.isGranted, true),
      grantedAt: text(row.grantedAt),
      revokedAt: text(row.revokedAt),
      expiresAt: text(row.expiresAt),
      notes: text(row.notes),
    }))

    const nextVisitDate = visits
      .map(visit => visit.nextVisit)
      .filter(value => value && dayKey(value) >= today)
      .sort()[0] ?? ''

    const currentPregnancy = pregnancies.find(item =>
      ['active', 'ongoing', 'pregnant', 'current'].includes(item.status.toLowerCase()),
    ) ?? null

    const activeDiseases = diseases.filter(item => item.isActive)
    const currentMedications = medications.filter(item => item.isCurrent)
    const abnormalLabs = labs.filter(item => item.isAbnormal)
    const overdueSchedules = schedules.filter(item => item.overdue)
    const upcomingSchedules = schedules.filter(item => !item.overdue && item.status !== 'completed' && item.status !== 'cancelled')
    const upcomingDoses = vaccinations
      .filter(item => item.nextDose && item.status !== 'missed' && dayKey(item.nextDose) >= today)
      .sort((a, b) => a.nextDose.localeCompare(b.nextDose))

    const identity: RecordIdentity = {
      id: text(info.id),
      firstName,
      lastName,
      fullName: [firstName, lastName].filter(Boolean).join(' ') || '—',
      initials: `${firstName.charAt(0)}${lastName.charAt(0)}` || '—',
      nationalId: text(info.nationalId),
      phone: text(info.phone),
      birthDate,
      birthDateExact: typeof info.birthDateExact === 'boolean' ? info.birthDateExact : null,
      age: calculateAge(birthDate),
      maritalStatus: text(info.maritalStatus),
      address: text(info.address),
      insuranceType: text(info.insuranceType),
      insuranceLabel: text(insuranceInfo.label) || text(info.insuranceType),
      insuranceCode: text(info.insuranceCode),
      createdAt: text(info.createdAt),
      updatedAt: text(info.updatedAt),
      confidentialNotes: text(info.confidentialNotes),
    }

    return {
      identity,
      lifestyle: {
        smoking: text(info.smoking),
        bmi: text(info.bmi),
        exercise: text(info.exercise),
        alcohol: text(info.alcohol),
      },
      allergies,
      diseases,
      activeDiseases,
      medications,
      currentMedications,
      visits,
      lastVisit: visits[0] ?? null,
      nextVisitDate,
      schedules,
      screeningResults,
      overdueSchedules,
      upcomingSchedules,
      labs,
      abnormalLabs,
      vaccinations,
      upcomingDoses,
      pregnancies,
      currentPregnancy,
      prenatalVisits,
      postpartum,
      fetalMeasurementCount: rows(obstetric.fetalMeasurements).length,
      reproductiveSummary,
      menstrual,
      sexual,
      surgeries,
      contraceptives,
      familyHistory,
      attachments,
      attachmentsByType,
      consents,
      hasObstetricData: pregnancies.length > 0 || prenatalVisits.length > 0 || Object.keys(obstetric).length > 0,
      hasReproductiveData: Boolean(menstrual || sexual) || surgeries.length > 0 || contraceptives.length > 0 || familyHistory.length > 0,
      counts: {
        visits: visits.length,
        problems: activeDiseases.length,
        allergies: allergies.length,
        medications: currentMedications.length,
        screeningsDue: overdueSchedules.length,
        abnormalLabs: abnormalLabs.length,
        vaccinations: vaccinations.length,
        documents: attachments.length,
        pregnancies: pregnancies.length,
        consents: consents.filter(item => !item.revokedAt).length,
      },
    }
  })
}
