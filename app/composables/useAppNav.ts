import { APP_NAV, type AppNavItem } from '~/data/appNav'
import { useClientReady } from '~/composables/useClientReady'

/**
 * App-shell navigation filtered by the signed-in user's effective permissions.
 *
 * The full list is rendered until the client is ready so SSR markup matches the
 * first client render (auth state is restored on the client only).
 */
export const useAppNav = () => {
  const { can } = usePermissions()
  const ready = useClientReady()

  return computed<AppNavItem[]>(() =>
    ready.value
      ? APP_NAV.filter((item) => !item.permission || can(item.permission))
      : APP_NAV,
  )
}
