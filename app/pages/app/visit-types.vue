<template>
  <div class="app-rise">
    <div class="vt-top">
      <div class="app-search vt-search">
        <Icon class="app-search__icon" name="lucide:search" size="18" />
        <input v-model="search" class="app-input" type="search" placeholder="جستجوی نوع ویزیت…" aria-label="جستجو">
      </div>
      <button type="button" class="app-iconbtn" aria-label="نوع جدید" @click="openCreate">
        <Icon name="lucide:plus" size="20" />
      </button>
    </div>

    <div v-if="loading" class="app-list app-mt-16" aria-busy="true">
      <div v-for="i in 4" :key="i" class="app-skel" style="height: 76px;" />
    </div>

    <div v-else-if="error" class="app-empty app-mt-16">
      <span class="app-empty__icon"><Icon name="lucide:triangle-alert" size="26" /></span>
      <p>دریافت انواع ویزیت ناموفق بود</p>
      <button type="button" class="app-btn app-btn--ghost" style="width: auto;" @click="load">
        <Icon name="lucide:refresh-cw" size="16" /> تلاش دوباره
      </button>
    </div>

    <AppEmpty v-else-if="!filtered.length" icon="lucide:list" text="نوع ویزیتی تعریف نشده است" />

    <div v-else class="app-list app-mt-16">
      <div v-for="vt in filtered" :key="vt.id" class="app-card app-pad vt">
        <span class="vt__dot" :style="{ background: vt.color || '#5f8feb' }" aria-hidden="true" />
        <span class="app-row__body">
          <span class="app-row__title">{{ vt.name }}</span>
          <span class="app-row__sub">{{ pn(vt.durationMinutes) }} دقیقه · {{ vt.price ? formatPrice(vt.price) : 'بدون قیمت' }}</span>
        </span>
        <span v-if="!vt.isActive" class="app-pill app-pill--neutral">غیرفعال</span>
        <button type="button" class="app-iconbtn" aria-label="ویرایش" @click="openEdit(vt)">
          <Icon name="lucide:pencil" size="16" />
        </button>
        <button type="button" class="app-iconbtn" aria-label="حذف" @click="remove(vt)">
          <Icon name="lucide:trash-2" size="16" />
        </button>
      </div>
    </div>

    <AppSheet v-model="sheetOpen" :title="editingId ? 'ویرایش نوع ویزیت' : 'نوع ویزیت جدید'">
      <div class="vt-form">
        <AppField label="نام" required>
          <input v-model="form.name" class="vt-input" type="text" placeholder="مثال: ویزیت عمومی">
        </AppField>
        <AppField label="توضیحات">
          <input v-model="form.description" class="vt-input" type="text" placeholder="اختیاری">
        </AppField>
        <div class="vt-grid">
          <AppField label="مدت (دقیقه)" required>
            <input v-model.number="form.durationMinutes" class="vt-input" type="number" min="5">
          </AppField>
          <AppField label="قیمت (تومان)">
            <input v-model.number="form.price" class="vt-input" type="number" min="0" placeholder="اختیاری">
          </AppField>
        </div>
        <AppField label="رنگ">
          <div class="vt-colors">
            <button
              v-for="c in palette"
              :key="c"
              type="button"
              class="vt-color"
              :class="{ 'vt-color--on': form.color === c }"
              :style="{ background: c }"
              :aria-label="c"
              @click="form.color = c"
            />
          </div>
        </AppField>
        <label class="vt-toggle">
          <input v-model="form.isActive" type="checkbox"> فعال
        </label>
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

definePageMeta({ layout: 'app', appTitle: 'انواع ویزیت', appSubtitle: 'مدیریت انواع نوبت‌ها' })

interface VisitTypeItem {
  id: string
  name: string
  description?: string
  durationMinutes: number
  price: number | null
  color: string
  isActive: boolean
}

const { apiFetch } = useApi()
const { $toast } = useNuxtApp()
const { pn } = useLang()
const { formatPrice } = useFormatting()
const { user } = useAuth()

const palette = ['#3B82F6', '#8B5CF6', '#EC4899', '#EF4444', '#F97316', '#EAB308', '#22C55E', '#14B8A6', '#06B6D4', '#0EA5E9']

const visitTypes = ref<VisitTypeItem[]>([])
const loading = ref(false)
const error = ref(false)
const search = ref('')

const filtered = computed(() => {
  const q = search.value.trim().toLowerCase()
  return visitTypes.value
    .slice()
    .sort((a, b) => a.name.localeCompare(b.name))
    .filter((vt) => !q || `${vt.name} ${vt.description || ''}`.toLowerCase().includes(q))
})

async function load() {
  const doctorId = user.value?.id
  if (!doctorId) return
  loading.value = true
  error.value = false
  try {
    const res = await apiFetch<{ success: boolean; data: VisitTypeItem[] }>(`/api/visit-types/${doctorId}`)
    visitTypes.value = res?.success
      ? (res.data || []).map((vt) => ({ ...vt, durationMinutes: Number(vt.durationMinutes) || 30, price: vt.price !== null ? Number(vt.price) : null }))
      : []
  } catch {
    error.value = true
    $toast.error('دریافت انواع ویزیت ناموفق بود')
  } finally {
    loading.value = false
  }
}

const sheetOpen = ref(false)
const saving = ref(false)
const editingId = ref<string | null>(null)
const form = ref({ name: '', description: '', durationMinutes: 30, price: null as number | null, color: '#5f8feb', isActive: true })

function openCreate() {
  editingId.value = null
  form.value = { name: '', description: '', durationMinutes: 30, price: null, color: '#5f8feb', isActive: true }
  sheetOpen.value = true
}

function openEdit(vt: VisitTypeItem) {
  editingId.value = vt.id
  form.value = { name: vt.name, description: vt.description || '', durationMinutes: vt.durationMinutes, price: vt.price, color: vt.color, isActive: vt.isActive }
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
      description: form.value.description.trim() || undefined,
      durationMinutes: form.value.durationMinutes || 30,
      price: form.value.price && form.value.price > 0 ? form.value.price : undefined,
      color: form.value.color,
      isActive: form.value.isActive,
    }
    const res = editingId.value
      ? await apiFetch<{ success: boolean }>(`/api/visit-types/${editingId.value}`, { method: 'PUT', body })
      : await apiFetch<{ success: boolean }>('/api/visit-types/', { method: 'POST', body })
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

async function remove(vt: VisitTypeItem) {
  if (!window.confirm(`«${vt.name}» حذف شود؟`)) return
  try {
    const res = await apiFetch<{ success: boolean }>(`/api/visit-types/${vt.id}`, { method: 'DELETE' })
    if (res?.success) {
      $toast.success('حذف شد')
      await load()
    }
  } catch {
    $toast.error('حذف ناموفق بود')
  }
}

onMounted(() => load())
</script>

<style scoped>
.vt-top {
  display: flex;
  align-items: center;
  gap: 10px;
}

.vt-search {
  flex: 1 1 auto;
}

.vt {
  display: flex;
  align-items: center;
  gap: 12px;
}

.vt__dot {
  flex: 0 0 auto;
  width: 12px;
  height: 12px;
  border-radius: 50%;
}

.vt-form {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.vt-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
}

.vt-input {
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

.vt-input:focus {
  border-color: var(--app-brand);
  box-shadow: 0 0 0 3px var(--app-brand-soft);
}

.vt-colors {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.vt-color {
  width: 30px;
  height: 30px;
  border-radius: 9px;
  border: 2px solid transparent;
  cursor: pointer;
}

.vt-color--on {
  border-color: var(--app-text);
  box-shadow: 0 0 0 2px var(--app-surface);
}

.vt-toggle {
  display: flex;
  align-items: center;
  gap: 9px;
  font-size: 13.5px;
  color: var(--app-text);
  cursor: pointer;
}

.vt-toggle input {
  width: 18px;
  height: 18px;
  accent-color: var(--app-brand);
}
</style>
