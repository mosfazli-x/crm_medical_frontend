import type { UserRole } from '~/types/user'

/**
 * UX fallback only. The API is authoritative and returns the effective
 * permission list from `/auth/me` and `/auth/login` (role preset + the clinic
 * manager's per-user overrides). This map avoids a menu flash while the first
 * refresh is in flight and covers restored sessions created before this
 * permission layer existed.
 */
const FALLBACK_ROLE_PERMISSIONS: Record<UserRole, string[]> = {
  admin_doctor: ['*'],
  doctor: [
    'patients.view',
    'patients.create',
    'patients.edit',
    'patients.delete',
    'patients.clinical',
    'patients.attachments',
    'dailyReports.view',
    'dailyReports.manage',
    'tasks.view',
    'tasks.update',
    'documentIntelligence.view',
    'documentIntelligence.manage',
    'reception.view',
    'reception.manage',
    'insurance.view',
    'insurance.manage',
    'procurement.view',
    'invoicing.view',
    'invoicing.manage',
  ],
  receptionist: [
    'patients.view',
    'patients.create',
    'patients.edit',
    'patients.clinical',
    'patients.attachments',
    'dailyReports.view',
    'dailyReports.manage',
    'tasks.view',
    'tasks.update',
    'tasks.manage',
    'documentIntelligence.view',
    'documentIntelligence.manage',
    'reception.view',
    'reception.manage',
    'insurance.view',
    'insurance.manage',
    'invoicing.view',
    'invoicing.manage',
  ],
  clinic_staff: ['tasks.view', 'tasks.update', 'reception.view'],
  lab: ['tasks.view', 'tasks.update'],
  pharmacy: ['tasks.view', 'tasks.update', 'procurement.view', 'procurement.manage'],
  patient: [],
}

export const usePermissions = () => {
  const { user } = useAuth()

  const permissions = computed<string[]>(() => {
    const explicit = user.value?.permissions
    if (Array.isArray(explicit)) return explicit
    return FALLBACK_ROLE_PERMISSIONS[user.value?.role as UserRole] ?? []
  })

  const permissionSet = computed(() => new Set(permissions.value))
  const isManager = computed(() => user.value?.role === 'admin_doctor')

  function can(permission: string): boolean {
    if (!permission) return true
    if (isManager.value || permissionSet.value.has('*')) return true
    return permissionSet.value.has(permission)
  }

  function canAny(...list: string[]): boolean {
    return list.some((permission) => can(permission))
  }

  return { can, canAny, isManager, permissions }
}
