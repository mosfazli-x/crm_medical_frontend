<template>
  <div class="re">
    <span class="asa-tint asa-tint--sm asa-tint--indigo" aria-hidden="true">
      <v-icon size="16">{{ icon }}</v-icon>
    </span>
    <p class="re__text">{{ text }}</p>
    <slot />
  </div>
</template>

<script setup lang="ts">
withDefaults(
  defineProps<{
    text: string
    icon?: string
  }>(),
  { icon: 'mdi-text-box-search-outline' },
)
</script>

<style scoped>
.re {
  display: flex;
  align-items: center;
  gap: 0.625rem;
  padding: 0.5rem 0;
  color: var(--asa-label-3);
}

.re__text {
  font-size: 0.75rem;
  line-height: 1.6;
}
</style>
