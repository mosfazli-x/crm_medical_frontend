/**
 * Refreshes the signed-in user's role/permissions once the app boots.
 *
 * Access changes made by the clinic manager take effect immediately on the API,
 * but the client also needs the new permission list to update menus and actions
 * without forcing a full re-login.
 */
import type { User } from '~/types/user'

export default defineNuxtPlugin((nuxtApp) => {
  const { token, user } = useAuth()
  const config = useRuntimeConfig()

  nuxtApp.hook('app:mounted', () => {
    if (!import.meta.client) return

    const currentToken = token.value || localStorage.getItem('auth_token')
    if (!currentToken) return

    void (async () => {
      try {
        const response = await $fetch<{ success?: boolean; user?: Record<string, unknown> }>(
          '/api/auth/me',
          {
            baseURL: config.public.apiBase,
            headers: { Authorization: `Bearer ${currentToken}` },
          },
        )

        if (!response?.user) return
        token.value = currentToken
        user.value = {
          ...(response.user as unknown as User),
          permissions: Array.isArray(response.user.permissions)
            ? (response.user.permissions as string[])
            : [],
        }
      } catch {
        // Offline or an expired session: the normal API layer handles both.
      }
    })()
  })
})
