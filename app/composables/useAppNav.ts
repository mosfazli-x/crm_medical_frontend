import { APP_FEATURES, type AppFeature, type AppAudience } from '~/data/appFeatures'
import { useClientReady } from '~/composables/useClientReady'
import type { AppNavItem } from '~/data/appNav'

function audienceOf(role: string | null | undefined): AppAudience {
  return role === 'patient' ? 'patient' : 'staff'
}

const toNavItem = (feature: AppFeature): AppNavItem => ({
  path: feature.path,
  label: feature.label,
  icon: feature.icon,
  permission: feature.permission,
})

/**
 * Ready features visible to the signed-in user, filtered by audience, role and
 * granular permission.
 *
 * The full ready list renders until the client is ready so the SSR markup
 * matches the first client render (auth state is restored on the client only).
 */
export const useAppFeatures = () => {
  const { can } = usePermissions()
  const { user } = useAuth()
  const ready = useClientReady()

  return computed<AppFeature[]>(() => {
    const list = APP_FEATURES.filter((feature) => feature.pwa === 'ready')
    if (!ready.value) return list

    const role = user.value?.role ?? null
    const audience = audienceOf(role)

    return list.filter((feature) => {
      if (!feature.audience.includes(audience)) return false
      if (feature.roles && !feature.roles.includes(role ?? '')) return false
      if (feature.permission && !can(feature.permission)) return false
      return true
    })
  })
}

/** Every ready feature — used by the desktop rail and the "More" tray. */
export const useAppNav = () => {
  const features = useAppFeatures()
  return computed<AppNavItem[]>(() => features.value.map(toNavItem))
}

/** The pinned subset rendered directly in the mobile bottom bar. */
export const useAppPrimaryNav = () => {
  const features = useAppFeatures()
  return computed<AppFeature[]>(() => features.value.filter((feature) => feature.primary))
}
