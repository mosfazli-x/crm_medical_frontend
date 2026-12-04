<template>
  <div class="app-rise">
    <div class="ls-top">
      <button type="button" class="app-pill" :class="showInactive ? 'app-pill--teal' : 'app-pill--neutral'" @click="toggleInactive">
        <Icon name="lucide:eye" size="13" />
        نمایش غیرفعال‌ها
      </button>
      <button v-if="isAdmin" type="button" class="app-iconbtn" aria-label="منبع جدید" @click="openCreate">
        <Icon name="lucide:plus" size="20" />
      </button>
    </div>

    <div v-if="loading" class="app-list app-mt-16" aria-busy="true">
      <div v-for="i in 4" :key="i" class="app-skel" style="height: 74px;" />
    </div>

    <AppEmpty v-else-if="!sources.length" icon="lucide:funnel" text="منبعی ثبت نشده است" />

    <div v-else class="app-list app-mt-16">
      <div v-for="s in sources" :key="s.id" class="app-card app-pad ls" :class="{ 'ls--inactive': !s.isActive }">
        <span class="ls__dot" :style="{ background: s.color || '#3B82F6' }" aria-hidden="true" />
        <span class="app-row__body">
          <span class="app-row__title">{{ s.name }}</span>
          <span class="app-row__sub">{{ sourceTypeLabel(s.type) }} · {{ sourceCategoryLabel(s.category) }}</span>
        </span>
        <template v-if="isAdmin">
          <button type="button" class="app-iconbtn" :aria-label="s.isActive ? 'ویرایش' : 'فعال‌سازی'" @click="s.isActive ? openEdit(s) : reactivate(s)">
            <Icon :name="s.isActive ? 'lucide:pencil' : 'lucide:rotate-ccw'" size="16" />
          </button>
          <button v-if="s.isActive" type="button" class="app-iconbtn" aria-label="غیرفعال" @click="deactivate(s)">
            <Icon name="lucide:trash-2" size="16" />
          </button>
        </template>
      </div>
    </div>

    <AppSheet v-model="sheetOpen" :title="editingId ? 'ویرایش منبع' : 'منبع جدید'">
      <div class="ls-form">
        <AppField label="نام" required>
          <input v-model="form.name" class="ls-input" type="text" placeholder="نام منبع">
        </AppField>
        <div class="ls-grid">
          <AppField label="نوع">
            <select v-model="form.type" class="ls-input">
              <option v-for="tp in LEAD_SOURCE_TYPES" :key="tp" :value="tp">{{ sourceTypeLabel(tp) }}</option>
            </select>
          </AppField>
          <AppField label="دسته">
            <select v-model="form.category" class="ls-input">
              <option v-for="c in LEAD_SOURCE_CATEGORIES" :key="c" :value="c">{{ sourceCategoryLabel(c) }}</option>
            </select>
          </AppField>
        </div>
        <AppField label="توضیحات">
          <input v-model="form.description" class="ls-input" type="text" placeholder="اختیاری">
        </AppField>
        <div class="ls-grid">
          <AppField label="ترتیب">
            <input v-model.number="form.sortOrder" class="ls-input" type="number" min="0">
          </AppField>
          <AppField label="رنگ">
            <div class="ls-colors">
              <button
                v-for="c in palette"
                :key="c"
                type="button"
                class="ls-color"
                :class="{ 'ls-color--on': form.color === c }"
                :style="{ background: c }"
                :aria-label="c"
                @click="form.color = c"
              />
            </div>
          </AppField>
        </div>
      </div>
      <template #footer>
        <button type="button" class="app-btn app-btn--ghost" @click="sheetOpen = false">انصراف</button>
        <button type="button" class="app-btn app-btn--primary" :disabled="saving" @click="save">
          <Icon v-if="saving" name="lucide:loader-2" size="16" class="app-spin" /> ذخیره
        </button>
      </template>
    </AppSheet>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { LEAD_SOURCE_TYPES, LEAD_SOURCE_CATEGORIES, type LeadSource } from '~/types/lead'

definePageMeta({ layout: 'app', appTitle: 'منابع سرنخ', appSubtitle: 'منابع جذب بیمار' })

const { $toast } = useNuxtApp()
const { user } = useAuth()
const { sourceTypeLabel, sourceCategoryLabel } = useStatusBadge()
const { listSources, createSource, updateSource, deactivateSource } = useLeads()

const isAdmin = computed(() => user.value?.role === 'admin_doctor')

const palette = ['#3B82F6', '#8B5CF6', '#EC4899', '#EF4444', '#F97316', '#EAB308', '#22C55E', '#14B8A6', '#06B6D4', '#0EA5E9']

const sources = ref<LeadSource[]>([])
const loading = ref(false)
const showInactive = ref(false)

async function load() {
  loading.value = true
  try {
    const res = await listSources(showInactive.value)
    if (res?.success) sources.value = [...res.data].sort((a, b) => a.sortOrder - b.sortOrder)
  } catch {
    $toast.error('دریافت منابع ناموفق بود')
  } finally {
    loading.value = false
  }
}

function toggleInactive() {
  showInactive.value = !showInactive.value
  void load()
}

const sheetOpen = ref(false)
const saving = ref(false)
const editingId = ref<string | null>(null)
const form = ref({ name: '', type: 'other', category: 'other', description: '', color: '#3B82F6', sortOrder: 0, isActive: true })

function openCreate() {
  editingId.value = null
  form.value = { name: '', type: 'other', category: 'other', description: '', color: '#3B82F6', sortOrder: 0, isActive: true }
  sheetOpen.value = true
}

function openEdit(s: LeadSource) {
  editingId.value = s.id
  form.value = { name: s.name, type: s.type, category: s.category, description: s.description || '', color: s.color, sortOrder: s.sortOrder, isActive: s.isActive }
  sheetOpen.value = true
}

async function save() {
  if (!form.value.name.trim()) {
    $toast.error('نام الزامی است')
    return
  }
  saving.value = true
  try {
    const body = {
      name: form.value.name.trim(),
      type: form.value.type,
      category: form.value.category,
      description: form.value.description.trim() || undefined,
      color: form.value.color,
      sortOrder: Number(form.value.sortOrder) || 0,
      isActive: form.value.isActive,
    }
    const res = editingId.value
      ? await updateSource(editingId.value, body)
      : await createSource(body)
    if (res?.success) {
      $toast.success('ذخیره شد')
      sheetOpen.value = false
      await load()
    }
  } catch (err) {
    const e = err as { data?: { error?: string } }
    $toast.error(e.data?.error || 'ذخیره ناموفق بود')
  } finally {
    saving.value = false
  }
}

async function deactivate(s: LeadSource) {
  if (!window.confirm(`«${s.name}» غیرفعال شود؟`)) return
  try {
    await deactivateSource(s.id)
    $toast.success('غیرفعال شد')
    await load()
  } catch {
    $toast.error('عملیات ناموفق بود')
  }
}

async function reactivate(s: LeadSource) {
  try {
    await updateSource(s.id, { isActive: true })
    $toast.success('فعال شد')
    await load()
  } catch {
    $toast.error('عملیات ناموفق بود')
  }
}

onMounted(() => load())
</script>

<style scoped>
.ls-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}

.ls {
  display: flex;
  align-items: center;
  gap: 12px;
}

.ls--inactive {
  opacity: 0.6;
}

.ls__dot {
  flex: 0 0 auto;
  width: 12px;
  height: 12px;
  border-radius: 50%;
}

.ls-form {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.ls-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
}

.ls-input {
  width: 100%;
  padding: 11px 12px;
  border-radius: 12px;
  border: 1px solid var(--app-border);
  background: var(--app-surface);
  color: var(--app-text);
  font-family: inherit;
  font-size: 14px;
  outline: none;
}

.ls-input:focus {
  border-color: var(--app-brand);
  box-shadow: 0 0 0 3px var(--app-brand-soft);
}

.ls-colors {
  display: flex;
  flex-wrap: wrap;
  gap: 7px;
}

.ls-color {
  width: 26px;
  height: 26px;
  border-radius: 8px;
  border: 2px solid transparent;
  cursor: pointer;
}

.ls-color--on {
  border-color: var(--app-text);
  box-shadow: 0 0 0 2px var(--app-surface);
}
</style>
