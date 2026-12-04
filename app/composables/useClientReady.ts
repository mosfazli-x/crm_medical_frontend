import { getCurrentInstance, onMounted, ref } from 'vue'

/**
 * True only after the component has mounted on the client.
 *
 * Auth state (role, permissions) is restored on the client, so the server
 * renders as if nobody is signed in. Gating permission-dependent markup on
 * this flag keeps the SSR output and the first client render identical and
 * avoids hydration mismatches, then reveals the real UI after mount.
 */
export const useClientReady = () => {
  const ready = ref(false)
  if (getCurrentInstance()) {
    onMounted(() => {
      ready.value = true
    })
  }
  return ready
}
