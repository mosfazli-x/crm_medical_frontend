export type UserRole = 'admin_doctor' | 'doctor' | 'lab' | 'pharmacy' | 'patient' | 'clinic_staff' | 'receptionist'
export type UserStatus = 'pending' | 'approved' | 'rejected'

export interface User {
  id: string
  fullName: string
  phone: string
  role: UserRole
  status: UserStatus
  organizationName?: string
  email?: string
  smsEnabled: boolean
  telegramEnabled: boolean
  showActiveBookings?: boolean
  /**
   * Versioned URL of the staff avatar (`/api/users/:id/photo?v=...`), or null
   * when none has been uploaded. Patients never have one.
   */
  photoUrl?: string | null
  /** Effective permissions returned by the API (role preset + overrides). */
  permissions?: string[]
  /** Explicit clinic-manager overrides keyed by permission. */
  permissionOverrides?: Record<string, boolean>
  createdAt?: string
}

/** Row shape returned by GET /api/users (list endpoint). */
export interface UserListRow {
  id: string
  phone: string
  fullName: string | null
  role: UserRole
  status: UserStatus
  organizationName: string | null
  patientId: string | null
  smsEnabled: boolean
  telegramEnabled: boolean
  permissionOverrides?: Record<string, boolean> | null
  createdAt: string
}

export interface UserPagination {
  page: number
  limit: number
  total: number
  totalPages: number
  hasMore: boolean
}

export interface UserStatusCounts {
  all: number
  pending: number
  approved: number
  rejected: number
}

export interface UsersListResponse {
  success: boolean
  data: UserListRow[]
  pagination?: UserPagination
  counts?: UserStatusCounts
}
