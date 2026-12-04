<template>
  <span class="ua" :class="`ua--${rounded}`">
    <span class="ua__initials" aria-hidden="true">{{ initials }}</span>

    <img
      v-if="objectUrl"
      :src="objectUrl"
      class="ua__img"
      :alt="alt || name || ''"
      draggable="false"
      @error="onImageError"
    >
  </span>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'

/**
 * Staff avatar with an initials fallback.
 *
 * The photo endpoint is authenticated, and an `<img src>` cannot send the
 * bearer token, so the bytes are fetched through the API and rendered as an
 * object URL. Blob URLs are cached per versioned photo URL for the session —
 * the URL already carries a version hash, so a new upload never shows stale
 * bytes and no manual invalidation is needed.
 */
const props = withDefaults(
  defineProps<{
    userId?: string | null
    name?: string | null
    photoUrl?: string | null
    rounded?: 'full' | 'squircle' | 'none'
    alt?: string
  }>(),
  { userId: null, name: null, photoUrl: null, rounded: 'full', alt: '' },
)

const { token } = useAuth()

const objectUrl = ref<string | null>(null)

const urlCache = new Map<string, string>()
const inflight = new Map<string, Promise<string | null>>()

const initials = computed(() => {
  const source = (props.name || '').trim()
  if (!source) return '?'

  const parts = source.split(/\s+/).filter(Boolean)
  if (parts.length >= 2) {
    return `${parts[0]!.charAt(0)}${parts[1]!.charAt(0)}`.toUpperCase()
  }
  return source.slice(0, 2).toUpperCase()
})

async function load(url: string) {
  const cached = urlCache.get(url)
  if (cached) {
    objectUrl.value = cached
    return
  }

  let pending = inflight.get(url)
  if (!pending) {
    pending = (async () => {
      try {
        const blob = await $fetch<Blob>(url, {
          baseURL: useRuntimeConfig().public.apiBase,
          headers: token.value ? { Authorization: `Bearer ${token.value}` } : {},
          responseType: 'blob',
        })
        const created = URL.createObjectURL(blob)
        urlCache.set(url, created)
        return created
      } catch {
        return null
      } finally {
        inflight.delete(url)
      }
    })()
    inflight.set(url, pending)
  }

  const resolved = await pending
  // A newer photo may have replaced this one while the request was in flight.
  if (resolved && props.photoUrl === url) objectUrl.value = resolved
}

function onImageError() {
  objectUrl.value = null
}

onMounted(() => {
  if (props.photoUrl) void load(props.photoUrl)
})

watch(
  () => props.photoUrl,
  (next) => {
    objectUrl.value = null
    if (next) void load(next)
  },
)
</script>

<style scoped>
.ua {
  position: relative;
  display: grid;
  place-items: center;
  width: 100%;
  height: 100%;
  overflow: hidden;
  background: var(--ua-bg, transparent);
  color: var(--ua-fg, inherit);
}

.ua--full {
  border-radius: 50%;
}

.ua--squircle {
  border-radius: 30%;
}

.ua--none {
  border-radius: inherit;
}

.ua__initials {
  font-size: var(--ua-font-size, 0.85rem);
  font-weight: 700;
  letter-spacing: 0.01em;
  line-height: 1;
  user-select: none;
}

.ua__img {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
  /* Always visible: relying on a `load` event to reveal the image makes it
     invisible whenever that event is missed (cached or already-decoded blobs). */
}
</style>
