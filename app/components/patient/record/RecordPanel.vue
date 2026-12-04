<template>
  <section class="rp">
    <header class="rp__head">
      <div class="rp__heading">
        <span class="asa-tint asa-tint--sm" :class="`asa-tint--${tone}`" aria-hidden="true">
          <v-icon size="16">{{ icon }}</v-icon>
        </span>
        <div class="rp__copy">
          <h2 class="asa-card-title">
            {{ title }}
            <span v-if="count !== null" class="rp__count">{{ count }}</span>
          </h2>
          <p v-if="subtitle" class="asa-card-sub">{{ subtitle }}</p>
        </div>
      </div>
      <div v-if="$slots.actions" class="rp__actions">
        <slot name="actions" />
      </div>
    </header>

    <div class="rp__body">
      <slot />
    </div>

    <footer v-if="$slots.footer" class="rp__foot">
      <slot name="footer" />
    </footer>
  </section>
</template>

<script setup lang="ts">
withDefaults(
  defineProps<{
    icon: string
    title: string
    subtitle?: string
    count?: string | number | null
    tone?: 'teal' | 'indigo' | 'amber' | 'rose' | 'green' | 'orange'
  }>(),
  {
    subtitle: '',
    count: null,
    tone: 'teal',
  },
)
</script>

<style scoped>
.rp {
  display: flex;
  flex-direction: column;
  padding: 0;
  overflow: hidden;
  background: var(--asa-bg-card);
  border: 1px solid var(--asa-card-ring);
  border-radius: 1.125rem;
  box-shadow: var(--asa-card-shadow);
}

.rp__head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 0.75rem;
  flex-wrap: wrap;
  padding: 0.875rem 1.125rem;
  border-bottom: 1px solid var(--asa-sep);
}

.rp__heading {
  display: flex;
  align-items: center;
  gap: 0.625rem;
  min-width: 0;
}

.rp__copy {
  min-width: 0;
}

.rp__count {
  margin-inline-start: 0.375rem;
  padding: 0 0.375rem;
  border-radius: 0.375rem;
  background: color-mix(in srgb, var(--asa-label) 7%, transparent);
  font-family: ui-monospace, monospace;
  font-size: 0.6875rem;
  font-weight: 700;
  color: var(--asa-label-2);
  vertical-align: middle;
}

.rp__actions {
  display: flex;
  align-items: center;
  gap: 0.375rem;
  flex-shrink: 0;
}

.rp__body {
  flex: 1 1 auto;
  min-height: 0;
  padding: 1rem 1.125rem;
}

.rp__foot {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 0.5rem;
  padding: 0.625rem 1.125rem;
  border-top: 1px solid var(--asa-sep);
  background: color-mix(in srgb, var(--asa-label) 3%, transparent);
}
</style>
