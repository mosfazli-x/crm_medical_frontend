import { APP_FEATURES } from '~/data/appFeatures'

export interface AppNavItem {
  path: string
  label: string
  icon: string
  /** Optional permission key; the item is hidden when the user lacks it. */
  permission?: string
}

/**
 * Flattened list of the features already shipped in the app shell.
 *
 * Kept for backwards compatibility; the real catalogue — with categories,
 * audiences and roadmap status — lives in `~/data/appFeatures`. Prefer
 * `useAppNav()` / `useAppFeatures()` so permissions and audience are applied.
 */
export const APP_NAV: AppNavItem[] = APP_FEATURES.filter(
  (feature) => feature.pwa === 'ready',
).map((feature) => ({
  path: feature.path,
  label: feature.label,
  icon: feature.icon,
  permission: feature.permission,
}))
