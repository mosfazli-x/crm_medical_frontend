<template>
  <nav class="app-bottomnav app-glass" aria-label="ناوبری اصلی">
    <NuxtLink
      v-for="item in primary"
      :key="item.id"
      :to="item.path"
      class="app-bottomnav__item"
      :class="{ active: isActive(item.path) }"
    >
      <Icon :name="item.icon" size="22" />
      <span>{{ item.label }}</span>
    </NuxtLink>

    <button
      v-if="overflow.length"
      ref="moreButton"
      type="button"
      class="app-bottomnav__item"
      :class="{ active: moreActive }"
      aria-haspopup="dialog"
      :aria-expanded="moreOpen"
      @click="moreOpen = true"
    >
      <Icon name="lucide:grid-2x2" size="22" />
      <span>بیشتر</span>
    </button>
  </nav>

  <Teleport to="body">
    <Transition name="app-sheet">
      <div v-if="moreOpen" class="app-sheet-backdrop" @click.self="moreOpen = false">
        <div
          ref="moreDialog"
          class="app-sheet"
          role="dialog"
          aria-modal="true"
          aria-label="همهٔ امکانات"
          @keydown="onMoreKeydown"
        >
          <span class="app-sheet__grip" />
          <div class="app-sheet__header">
            <div>
              <p class="app-sheet__title">همهٔ امکانات</p>
              <span class="app-sheet__sub">دسترسی سریع به بخش‌های برنامه</span>
            </div>
            <button type="button" class="app-topbar__btn" aria-label="بستن" @click="moreOpen = false">
              <Icon name="lucide:x" size="20" />
            </button>
          </div>
          <div class="app-sheet__body">
            <div v-for="group in groups" :key="group.category" class="app-more-group">
              <p class="app-more-group__label">{{ group.label }}</p>
              <div class="app-tiles">
                <AppFeatureTile
                  v-for="item in group.items"
                  :key="item.id"
                  :to="item.path"
                  :title="item.label"
                  :description="item.description || ''"
                  :icon="item.icon"
                  :tint="item.tint || 'green'"
                  @click="moreOpen = false"
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup lang="ts">
import { CATEGORY_LABELS, type AppFeature, type FeatureCategory } from '~/data/appFeatures'

const route = useRoute()
const features = useAppFeatures()

const primary = computed(() => features.value.filter((feature) => feature.primary))
const overflow = computed(() => features.value.filter((feature) => !feature.primary))

const moreOpen = ref(false)
const moreButton = ref<HTMLButtonElement | null>(null)
const moreDialog = ref<HTMLElement | null>(null)

const sheetControls = () => Array.from(moreDialog.value?.querySelectorAll<HTMLElement>(
  'button:not([disabled]), a[href]',
) ?? []).filter((control) => control.getClientRects().length > 0)

watch(moreOpen, async (open) => {
  await nextTick()
  if (open !== moreOpen.value) return
  if (open) sheetControls()[0]?.focus()
  else moreButton.value?.focus()
})

function onMoreKeydown(event: KeyboardEvent) {
  if (event.key === 'Escape') {
    event.preventDefault()
    event.stopPropagation()
    moreOpen.value = false
    return
  }
  if (event.key !== 'Tab') return
  const controls = sheetControls()
  const first = controls[0]
  const last = controls.at(-1)
  if (event.shiftKey && document.activeElement === first) {
    event.preventDefault()
    last?.focus()
  } else if (!event.shiftKey && document.activeElement === last) {
    event.preventDefault()
    first?.focus()
  }
}

const matches = (path: string) =>
  path === '/app' ? route.path === '/app' : route.path.startsWith(path)

const isActive = (path: string) => matches(path)

const moreActive = computed(() => overflow.value.some((feature) => matches(feature.path)))

const groups = computed(() => {
  const grouped = new Map<FeatureCategory, AppFeature[]>()
  for (const feature of overflow.value) {
    const list = grouped.get(feature.category)
    if (list) list.push(feature)
    else grouped.set(feature.category, [feature])
  }
  return [...grouped.entries()].map(([category, items]) => ({
    category,
    label: CATEGORY_LABELS[category],
    items,
  }))
})

// Close the tray on navigation (e.g. after a shortcut is followed).
watch(() => route.fullPath, () => {
  moreOpen.value = false
})
</script>
