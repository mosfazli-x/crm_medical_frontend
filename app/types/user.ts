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
  /** Effective permissions returned by the API (role preset + overrides). */
  permissions?: string[]
  /** Explicit clinic-manager overrides keyed by permission. */
  permissionOverrides?: Record<string, boolean>
  createdAt?: string
}
