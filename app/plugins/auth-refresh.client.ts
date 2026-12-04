/**
 * Refreshes the signed-in user once the app boots.
 *
 * Access changes made by the clinic manager take effect immediately on the API,
 * and the avatar URL changes after an upload, so the client re-reads `/auth/me`
 * to update menus, actions and pictures without forcing a full re-login.
 */
export default defineNuxtPlugin((nuxtApp) => {
  const { refreshUser } = useAuth()

  nuxtApp.hook('app:mounted', () => {
    if (!import.meta.client) return
    void refreshUser()
  })
})
