<template>
  <ClientOnly>
    <Teleport to="body">
      <Transition name="app-mode">
        <button
          v-if="visible"
          type="button"
          class="app-mode"
          :class="{ 'app-mode--pwa': isPwa }"
          :dir="dir"
          :aria-label="label"
          :title="label"
          @click="toggle"
        >
          <span class="app-mode__icon" aria-hidden="true">
            <Icon :name="isPwa ? 'lucide:monitor' : 'lucide:smartphone'" size="17" />
          </span>
          <span class="app-mode__text">{{ text }}</span>
        </button>
      </Transition>
    </Teleport>
  </ClientOnly>
</template>

<script setup lang="ts">
import { computed } from 'vue'

const route = useRoute()
const router = useRouter()
const { t, locale } = useI18n()
const { user, isAuthenticated } = useAuth()
const { detectStandalone, setStandardModeForced } = usePwaApp()

const isPwa = computed(() => route.path === '/app' || route.path.startsWith('/app/'))
const visible = computed(() => isAuthenticated.value && !!user.value)
const dir = computed(() => (locale.value === 'fa' ? 'rtl' : 'ltr'))

const text = computed(() => (isPwa.value ? t('pwa.appMode.toStandard') : t('pwa.appMode.toApp')))
const label = computed(() => (isPwa.value ? t('pwa.appMode.toStandardLabel') : t('pwa.appMode.toAppLabel')))

async function toggle(): Promise<void> {
  if (isPwa.value) {
    // Only override the standalone redirect when it could actually fire.
    if (detectStandalone()) setStandardModeForced(true)
    await router.push('/dashboard')
    return
  }

  setStandardModeForced(false)
  await router.push('/app')
}
</script>

<style scoped>
.app-mode {
  position: fixed;
  z-index: 9997;
  inset-inline-end: 1.25rem;
  bottom: calc(1.25rem + env(safe-area-inset-bottom, 0px));
  display: inline-flex;
  align-items: center;
  gap: 0.55rem;
  min-height: 2.75rem;
  padding: 0.55rem 1rem 0.55rem 0.6rem;
  border: 1px solid rgba(15, 23, 42, 0.1);
  border-radius: 999px;
  background: #ffffff;
  color: #0f172a;
  font-family: inherit;
  font-size: 0.8rem;
  font-weight: 700;
  line-height: 1;
  cursor: pointer;
  box-shadow:
    0 1px 2px rgba(15, 23, 42, 0.05),
    0 18px 40px -18px rgba(15, 23, 42, 0.45);
  transition:
    transform 0.16s ease,
    box-shadow 0.18s ease,
    background-color 0.18s ease;
}

.app-mode:hover {
  transform: translateY(-1px);
  box-shadow:
    0 1px 2px rgba(15, 23, 42, 0.06),
    0 22px 44px -18px rgba(15, 23, 42, 0.5);
}

.app-mode:active {
  transform: translateY(0);
}

.app-mode:focus-visible {
  outline: 2px solid #096664;
  outline-offset: 3px;
}

.app-mode__icon {
  display: inline-grid;
  place-items: center;
  flex-shrink: 0;
  width: 1.9rem;
  height: 1.9rem;
  border-radius: 999px;
  background: rgba(9, 102, 100, 0.12);
  color: #096664;
}

.app-mode__text {
  white-space: nowrap;
}

/* Inside the app shell the bottom nav owns the bottom edge on phones. */
.app-mode--pwa {
  bottom: calc(62px + 1.5rem + env(safe-area-inset-bottom, 0px));
}

@media (min-width: 1024px) {
  .app-mode--pwa {
    bottom: calc(1.25rem + env(safe-area-inset-bottom, 0px));
  }
}

:global(.dark) .app-mode {
  background: #1b2436;
  border-color: rgba(255, 255, 255, 0.1);
  color: #f1f5f9;
  box-shadow:
    0 1px 2px rgba(0, 0, 0, 0.4),
    0 18px 40px -18px rgba(0, 0, 0, 0.7);
}

:global(.dark) .app-mode__icon {
  background: rgba(140, 223, 211, 0.15);
  color: #8cdfd3;
}

.app-mode-enter-active,
.app-mode-leave-active {
  transition:
    opacity 0.28s ease,
    transform 0.28s cubic-bezier(0.22, 1, 0.36, 1);
}

.app-mode-enter-from,
.app-mode-leave-to {
  opacity: 0;
  transform: translateY(0.5rem) scale(0.96);
}

@media (prefers-reduced-motion: reduce) {
  .app-mode,
  .app-mode-enter-active,
  .app-mode-leave-active {
    transition: opacity 0.15s linear;
  }

  .app-mode-enter-from,
  .app-mode-leave-to {
    transform: none;
  }
}
</style>
