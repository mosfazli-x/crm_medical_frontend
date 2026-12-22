import type { RouteLocationNormalizedLoaded } from 'vue-router'
import { usePwaApp, isStandardModeForced } from '~/composables/usePwaApp'

/**
 * When the clinic PWA is launched as an installed app (standalone display
 * mode), redirect its entry routes to the native-style `/app` shell. Runs on
 * the client only and is a no-op in a normal browser tab, so the standard
 * website is unaffected.
 *
 * Both staff and patients are steered into `/app`: the shell is role-aware
 * (home, nav and tiles are derived from `appFeatures` per audience).
 */
export default defineNuxtPlugin((nuxtApp) => {
  if (!import.meta.client) return

  const { detectStandalone, resolveAppEntryRoute } = usePwaApp()
  if (!detectStandalone()) return

  const router = nuxtApp.$router

  const steer = (route: Pick<RouteLocationNormalizedLoaded, 'path' | 'query' | 'hash'>) => {
    // The user explicitly chose the standard website from inside the app.
    if (isStandardModeForced()) return
    const target = resolveAppEntryRoute(route.path, route.query)
    if (target) void router.replace({ path: target, query: route.query, hash: route.hash })
  }

  void router.isReady().then(() => steer(router.currentRoute.value))
  router.afterEach((to, _from, failure) => {
    if (!failure) steer(to)
  })
})
