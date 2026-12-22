<template>
  <v-locale-provider :rtl="locale === 'fa'">
    <v-app class="app-vuetify">
      <!-- Boot: the shell and page mount client-side so the auth store can
           restore the signed-in user before anything is painted. -->
      <div
        v-if="!booted"
        class="app-boot"
        role="status"
        :aria-label="t('common.loading')"
      >
        <span class="app-boot__icon">
          <img
            src="../assets/images/logo.svg"
            alt=""
            class="app-boot__logo"
          >
        </span>
        <span class="app-boot__bar" aria-hidden="true"><span /></span>
      </div>

      <template v-else>
        <transition name="app-fade">
          <v-progress-linear
            v-if="apiLoading"
            indeterminate
            color="#007aff"
            height="2"
            class="app-progress"
          />
        </transition>

        <div
          class="app"
          :class="{ 'is-rail': collapsed }"
          :style="shellStyle"
        >
          <a class="app-skip" href="#app-main">
            {{ t('layout.skipToContent') }}
          </a>

          <div
            class="app-scrim"
            :class="{ 'is-open': navOpen }"
            aria-hidden="true"
            @click="closeNav()"
          />

          <!-- ─── Sidebar ───────────────────────────────────── -->
          <aside
            id="app-sidebar"
            class="app-sidebar"
            :class="{ 'is-open': navOpen }"
            :aria-label="t('layout.managementPanel')"
            :inert="searchOpen || undefined"
          >
            <header class="app-sidebar__head">
              <NuxtLink
                to="/dashboard"
                class="app-brand"
                @click="onNavigate"
              >
                <span class="app-brand__mark">
                  <img
                    src="../assets/images/logo.svg"
                    alt=""
                    class="app-brand__logo"
                  >
                </span>
                <span class="app-brand__text">
                  <span class="app-brand__name">{{ t('layout.clinicName') }}</span>
                  <span class="app-brand__sub">{{ t('layout.managementPanel') }}</span>
                </span>
              </NuxtLink>

              <div class="app-sidebar__actions">
                <button
                  ref="navCloseRef"
                  type="button"
                  class="app-sidebar__close"
                  :aria-label="t('layout.closeMenu')"
                  @click="closeNav()"
                >
                  <X class="app-close-icon" />
                </button>

                <button
                  type="button"
                  class="app-sidebar__collapse"
                  :aria-expanded="!collapsed"
                  :aria-label="collapsed ? t('layout.expandMenu') : t('layout.collapseMenu')"
                  :title="collapsed ? t('layout.expandMenu') : t('layout.collapseMenu')"
                  @click="collapsed = !collapsed"
                >
                  <v-icon size="15">
                    {{ collapseIcon }}
                  </v-icon>
                </button>
              </div>
            </header>

            <nav
              ref="navScrollRef"
              class="app-nav"
              :aria-label="t('layout.managementPanel')"
            >
              <section
                v-for="group in visibleGroups"
                :key="group.key"
                class="app-nav__group"
                :data-group="group.key"
              >
                <button
                  type="button"
                  class="app-nav__group-label"
                  :class="{ 'is-current': group.key === activeGroupKey }"
                  :aria-expanded="openGroupKey === group.key"
                  :aria-controls="`app-nav-panel-${group.key}`"
                  @click="openGroupKey = openGroupKey === group.key ? null : group.key"
                >
                  <span class="app-nav__text">{{ group.label }}</span>
                  <v-icon
                    size="16"
                    aria-hidden="true"
                  >
                    {{ openGroupKey === group.key ? 'mdi-chevron-up' : 'mdi-chevron-down' }}
                  </v-icon>
                </button>

                <div
                  v-show="openGroupKey === group.key"
                  :id="`app-nav-panel-${group.key}`"
                  class="app-nav__list"
                >
                  <NuxtLink
                    v-for="item in group.items"
                    :key="item.to"
                    :to="item.to"
                    class="app-nav__item"
                    :class="{ 'is-active': isActive(item.to) }"
                    :aria-current="isActive(item.to) ? 'page' : undefined"
                    @click="onNavigate"
                  >
                    <span class="app-nav__icon">
                      <component :is="item.icon" />
                    </span>
                    <span class="app-nav__text">{{ item.title }}</span>
                  </NuxtLink>
                </div>

                <button
                  type="button"
                  class="app-nav__rail"
                  :class="{ 'is-current': group.key === activeGroupKey }"
                  :aria-label="group.label"
                  :title="group.label"
                  @click="handleRailGroup(group.key)"
                >
                  <component
                    :is="group.icon"
                    class="app-nav__rail-icon"
                  />
                </button>
              </section>
            </nav>

            <footer class="app-sidebar__foot">
              <NuxtLink
                to="/my-profile"
                class="app-user"
                :title="userName"
                @click="onNavigate"
              >
                <span class="app-avatar app-avatar--sm" style="padding: 0; overflow: hidden; --ua-font-size: 11px;">
                  <UserAvatar
                    :user-id="user?.id"
                    :name="user?.fullName"
                    :photo-url="user?.photoUrl"
                    rounded="full"
                  />
                </span>
                <span class="app-user__text">
                  <span class="app-user__name">{{ userName }}</span>
                  <span class="app-user__role">{{ roleLabel }}</span>
                </span>
              </NuxtLink>

              <button
                type="button"
                class="app-user__logout"
                :aria-label="t('layout.logout')"
                :title="t('layout.logout')"
                @click="onLogout"
              >
                <TurnOffIcon />
              </button>
            </footer>
          </aside>

          <!-- ─── Main ──────────────────────────────────────── -->
          <div
            class="app-main"
            :inert="navOpen || searchOpen || undefined"
          >
            <div class="app-toolbar-slot">
              <header
                class="app-toolbar"
                :class="{ 'is-scrolled': scrolled }"
              >
                <div class="app-toolbar__start">
                  <button
                    ref="menuButtonRef"
                    type="button"
                    class="app-iconbtn app-toolbar__menu"
                    :aria-label="t('layout.openMenu')"
                    :aria-expanded="navOpen"
                    aria-controls="app-sidebar"
                    @click="openNav"
                  >
                    <v-icon size="18">
                      mdi-menu
                    </v-icon>
                  </button>

                  <span
                    v-if="activeGroup"
                    class="app-toolbar__group-icon"
                  >
                    <component :is="activeGroup.icon" />
                  </span>

                  <span class="app-toolbar__title">
                    <span
                      v-if="activeGroup"
                      class="app-toolbar__eyebrow"
                    >{{ activeGroup.label }}</span>
                    <span class="app-toolbar__page">{{ activeItem?.title || t('layout.managementPanel') }}</span>
                  </span>
                </div>

                <div class="app-toolbar__end">
                  <button
                    type="button"
                    class="app-searchfield"
                    :aria-label="t('common.search')"
                    aria-haspopup="dialog"
                    aria-keyshortcuts="Meta+K Control+K"
                    @click="openSearch"
                  >
                    <Magnify class="app-searchfield__icon" />
                    <span class="app-searchfield__label">{{ t('layout.searchPlaceholder') }}</span>
                    <kbd class="app-searchfield__kbd">{{ shortcutLabel }}</kbd>
                  </button>

                  <button
                    type="button"
                    class="app-iconbtn app-toolbar__search-mobile"
                    :aria-label="t('common.search')"
                    aria-haspopup="dialog"
                    @click="openSearch"
                  >
                    <Magnify />
                  </button>

                  <button
                    type="button"
                    class="app-iconbtn"
                    :aria-label="isDark ? t('layout.themeLight') : t('layout.themeDark')"
                    :title="isDark ? t('layout.themeLight') : t('layout.themeDark')"
                    @click="toggleTheme"
                  >
                    <Sun v-if="isDark" />
                    <Moon v-else />
                  </button>

                  <div
                    class="app-pop"
                    data-shell-popover
                  >
                    <button
                      type="button"
                      class="app-iconbtn"
                      :aria-label="t('layout.language')"
                      :title="t('layout.language')"
                      aria-haspopup="menu"
                      :aria-expanded="openPopover === 'lang'"
                      @click="togglePopover('lang')"
                    >
                      <Language />
                    </button>

                    <transition name="app-pop">
                      <div
                        v-if="openPopover === 'lang'"
                        class="app-popover app-popover--lang"
                        role="menu"
                        :aria-label="t('layout.language')"
                      >
                        <p class="app-popover__label">
                          {{ t('layout.language') }}
                        </p>
                        <button
                          v-for="lang in languages"
                          :key="lang.code"
                          type="button"
                          class="app-popover__item"
                          :class="{ 'app-popover__item--active': locale === lang.code }"
                          role="menuitemradio"
                          :aria-checked="locale === lang.code"
                          @click="switchLanguage(lang.code)"
                        >
                          <span class="app-lang__flag">{{ lang.flag }}</span>
                          <span class="app-popover__text">{{ lang.label }}</span>
                          <v-icon
                            v-if="locale === lang.code"
                            size="14"
                            class="app-popover__check"
                          >
                            mdi-check
                          </v-icon>
                        </button>
                      </div>
                    </transition>
                  </div>

                  <div
                    class="app-pop app-toolbar__notifications"
                    data-shell-popover
                  >
                    <button
                      type="button"
                      class="app-iconbtn"
                      :aria-label="t('layout.notifications')"
                      :title="t('layout.notifications')"
                      aria-haspopup="dialog"
                      :aria-expanded="openPopover === 'notifications'"
                      @click="togglePopover('notifications')"
                    >
                      <Bell />
                    </button>

                    <transition name="app-pop">
                      <div
                        v-if="openPopover === 'notifications'"
                        class="app-popover app-popover--notifications"
                        role="dialog"
                        :aria-label="t('layout.notifications')"
                      >
                        <div class="app-popover__header">
                          {{ t('layout.notifications') }}
                        </div>
                        <div class="app-empty">
                          <span class="app-empty__icon">
                            <Bell />
                          </span>
                          <p class="app-empty__title">
                            {{ t('layout.notificationsEmpty') }}
                          </p>
                          <p class="app-empty__desc">
                            {{ t('layout.notificationsEmptyDesc') }}
                          </p>
                          <NuxtLink
                            v-if="messagesPath"
                            :to="messagesPath"
                            class="app-empty__link"
                            @click="closePopovers"
                          >
                            {{ t('layout.viewMessages') }}
                          </NuxtLink>
                        </div>
                      </div>
                    </transition>
                  </div>

                  <div
                    class="app-pop"
                    data-shell-popover
                  >
                    <button
                      type="button"
                      class="app-account"
                      :aria-label="t('layout.account')"
                      aria-haspopup="menu"
                      :aria-expanded="openPopover === 'account'"
                      style="padding: 0; overflow: hidden; --ua-font-size: 11px;"
                      @click="togglePopover('account')"
                    >
                      <UserAvatar
                        :user-id="user?.id"
                        :name="user?.fullName"
                        :photo-url="user?.photoUrl"
                        rounded="full"
                      />
                    </button>

                    <transition name="app-pop">
                      <div
                        v-if="openPopover === 'account'"
                        class="app-popover app-popover--account"
                        role="menu"
                        :aria-label="t('layout.account')"
                      >
                        <div class="app-popover__identity">
                          <span class="app-avatar app-avatar--md" style="padding: 0; overflow: hidden; --ua-font-size: 11px;">
                            <UserAvatar
                              :user-id="user?.id"
                              :name="user?.fullName"
                              :photo-url="user?.photoUrl"
                              rounded="full"
                            />
                          </span>
                          <span class="app-popover__identity-copy">
                            <span class="app-popover__identity-name">{{ userName }}</span>
                            <span class="app-popover__identity-sub">{{ accountContact }}</span>
                          </span>
                        </div>

                        <NuxtLink
                          to="/my-profile"
                          class="app-popover__item"
                          role="menuitem"
                          @click="closePopovers"
                        >
                          <span class="app-popover__icon">
                            <Profile />
                          </span>
                          <span class="app-popover__text">{{ t('myProfile.title') }}</span>
                        </NuxtLink>

                        <NuxtLink
                          v-if="isAdmin"
                          to="/admin/settings"
                          class="app-popover__item"
                          role="menuitem"
                          @click="closePopovers"
                        >
                          <span class="app-popover__icon">
                            <Settings />
                          </span>
                          <span class="app-popover__text">{{ t('adminSettings.title') }}</span>
                        </NuxtLink>

                        <button
                          type="button"
                          class="app-popover__item"
                          role="menuitem"
                          @click="startTour"
                        >
                          <span class="app-popover__icon">
                            <Welcome />
                          </span>
                          <span class="app-popover__text">{{ t('layout.productTour') }}</span>
                        </button>

                        <div class="app-popover__sep" />

                        <button
                          type="button"
                          class="app-popover__item app-popover__item--danger"
                          role="menuitem"
                          @click="onLogout"
                        >
                          <span class="app-popover__icon">
                            <TurnOffIcon />
                          </span>
                          <span class="app-popover__text">{{ t('layout.logout') }}</span>
                        </button>
                      </div>
                    </transition>
                  </div>
                </div>
              </header>
            </div>

            <main
              id="app-main"
              class="app-content"
              tabindex="-1"
            >
              <div class="app-content__inner">
                <slot />
              </div>
            </main>
          </div>

          <!-- ─── Spotlight search ──────────────────────────── -->
          <transition name="app-fade">
            <div
              v-if="searchOpen"
              class="app-spotlight"
              @click.self="closeSearch"
            >
              <div
                class="app-spotlight__panel"
                role="dialog"
                aria-modal="true"
                :aria-label="t('common.search')"
              >
                <div class="app-spotlight__field">
                  <Magnify class="app-spotlight__icon" />
                  <input
                    ref="searchInput"
                    v-model="searchQuery"
                    type="text"
                    :placeholder="t('layout.searchPlaceholder')"
                    :aria-label="t('common.search')"
                    aria-controls="app-spotlight-results"
                    :aria-activedescendant="searchResults.length ? `app-spotlight-option-${searchIndex}` : undefined"
                    autocomplete="off"
                    spellcheck="false"
                    @keydown.down.prevent="moveSearch(1)"
                    @keydown.up.prevent="moveSearch(-1)"
                    @keydown.enter.prevent="selectSearch"
                    @keydown.esc.prevent="closeSearch"
                  >
                  <kbd class="app-spotlight__esc">ESC</kbd>
                </div>

                <div
                  id="app-spotlight-results"
                  ref="resultsRef"
                  class="app-spotlight__results"
                  role="listbox"
                >
                  <p
                    v-if="patientsSearching"
                    class="app-spotlight__hint"
                    role="presentation"
                  >
                    {{ t('layout.searchPatientsLoading') }}
                  </p>
                  <template v-if="searchResults.length">
                    <p
                      class="app-spotlight__hint"
                      role="presentation"
                    >
                      {{ t('layout.searchResults') }}
                    </p>
                    <button
                      v-for="(result, index) in searchResults"
                      :id="`app-spotlight-option-${index}`"
                      :key="result.key"
                      type="button"
                      class="app-spotlight__item"
                      :class="{ 'is-active': index === searchIndex }"
                      role="option"
                      :aria-selected="index === searchIndex"
                      @mouseenter="searchIndex = index"
                      @click="goTo(result.to)"
                    >
                      <span class="app-spotlight__item-icon">
                        <component :is="result.icon" />
                      </span>
                      <span class="app-spotlight__item-copy">
                        <span class="app-spotlight__item-title">{{ result.title }}</span>
                        <span class="app-spotlight__item-group">
                          {{ result.groupLabel }}<template v-if="result.hint"> · {{ result.hint }}</template>
                        </span>
                      </span>
                      <v-icon
                        size="14"
                        class="app-spotlight__item-arrow"
                      >
                        {{ isRtl ? 'mdi-arrow-left' : 'mdi-arrow-right' }}
                      </v-icon>
                    </button>
                  </template>

                  <div
                    v-else-if="!patientsSearching"
                    class="app-spotlight__empty"
                    role="presentation"
                  >
                    <span class="app-empty__icon">
                      <Magnify />
                    </span>
                    <p class="app-empty__title">
                      {{ t('layout.searchEmpty') }}
                    </p>
                    <p class="app-empty__desc">
                      {{ t('layout.searchEmptyHint') }}
                    </p>
                  </div>
                </div>

                <footer class="app-spotlight__foot">
                  <span class="app-spotlight__hintkey">
                    <kbd>↑</kbd><kbd>↓</kbd>
                    {{ t('layout.searchNavigate') }}
                  </span>
                  <span class="app-spotlight__hintkey">
                    <kbd>↵</kbd>
                    {{ t('layout.searchOpen') }}
                  </span>
                  <span class="app-spotlight__hintkey">
                    <kbd>esc</kbd>
                    {{ t('layout.searchClose') }}
                  </span>
                </footer>
              </div>
            </div>
          </transition>
        </div>
      </template>
    </v-app>

    <!-- The support widget stays outside v-app so its fixed layers are never clipped. -->
    <SupportFaqWidget />
    <AppModeToggle />
  </v-locale-provider>
</template>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import type { Component } from 'vue'

import Calendar from '~/components/icons/Calendar.vue'
import Clock from '~/components/icons/Clock.vue'
import Grid from '~/components/icons/Grid.vue'
import HomeAngle from '~/components/icons/HomeAngle.vue'
import MedicalKit from '~/components/icons/MedicalKit.vue'
import TurnOffIcon from '~/components/icons/TurnOffIcon.vue'
import UsersGroup from '~/components/icons/UsersGroup.vue'
import DocumentText from '~/components/icons/DocumentText.vue'
import ShieldCheck from '~/components/icons/ShieldCheck.vue'
import ChatDots from '~/components/icons/ChatDots.vue'
import SmsSmartphone from '~/components/icons/SmsSmartphone.vue'
import Calculator from '~/components/icons/Calculator.vue'
import Wallet from '~/components/icons/Wallet.vue'
import Profile from '~/components/icons/Profile.vue'
import Sun from '~/components/icons/Sun.vue'
import Moon from '~/components/icons/Moon.vue'
import Language from '~/components/icons/Language.vue'
import Users from '~/components/icons/Users.vue'
import Settings from '~/components/icons/Settings.vue'
import Bell from '~/components/icons/Bell.vue'
import AddClipboard from '~/components/icons/AddClipboard.vue'
import Box from '~/components/icons/Box.vue'
import Activity from '~/components/icons/Activity.vue'
import FolderHeart from '~/components/icons/FolderHeart.vue'
import FileText from '~/components/icons/FileText.vue'
import ClipboardCheck from '~/components/icons/ClipboardCheck.vue'
import Microscope from '~/components/icons/Microscope.vue'
import Basket from '~/components/icons/Basket.vue'
import FaqIcon from '~/components/icons/FaqIcon.vue'
import Magnify from '~/components/icons/Magnify.vue'
import Repeat from '~/components/icons/Repeat.vue'
import MoneyBag from '~/components/icons/MoneyBag.vue'
import Bill from '~/components/icons/Bill.vue'
import Card from '~/components/icons/Card.vue'
import Welcome from '~/components/icons/Welcome.vue'
import X from '~/components/icons/X.vue'

type ShellPopover = 'lang' | 'notifications' | 'account'

interface ShellNavItem {
  title: string
  to: string
  icon: object
  roles: string[]
  group: string
  permission?: string
}

const route = useRoute()
const router = useRouter()
const { user, logout } = useAuth()
const { apiLoading, apiFetch } = useApi()
const { isDark, toggleTheme, initTheme } = useThemeMode()
const { t, locale, setLocale } = useI18n()
const { isRtl } = useLang()
const { can } = usePermissions()
const tutorial = useTutorial()

const languages = computed(() => [
  { code: 'fa' as const, label: t('layout.langFa'), flag: '🇮🇷' },
  { code: 'en' as const, label: t('layout.langEn'), flag: '🇬🇧' },
])

/* ─── Shell state ─────────────────────────────────────────────── */
const collapsedCookie = useCookie<boolean>('shell_collapsed', {
  sameSite: 'lax',
  maxAge: 60 * 60 * 24 * 365,
  path: '/',
  default: () => false,
})

const collapsed = ref(collapsedCookie.value === true)
const navOpen = ref(false)
const isDesktop = ref(false)
const scrolled = ref(false)
const booted = ref(false)
const openPopover = ref<ShellPopover | null>(null)

const searchOpen = ref(false)
const searchQuery = ref('')
const searchIndex = ref(0)
const isMac = ref(false)

const menuButtonRef = ref<HTMLButtonElement | null>(null)
const navCloseRef = ref<HTMLButtonElement | null>(null)
const navScrollRef = ref<HTMLElement | null>(null)
const searchInput = ref<HTMLInputElement | null>(null)
const resultsRef = ref<HTMLElement | null>(null)

let desktopQuery: MediaQueryList | null = null
let lastFocused: HTMLElement | null = null

const sidebarWidth = computed(() => (collapsed.value ? 72 : 264))
const shellStyle = computed(() => ({ '--app-sidebar-w': `${sidebarWidth.value}px` }))

const shortcutLabel = computed(() => (isMac.value ? '⌘ K' : 'Ctrl K'))

const collapseIcon = computed(() => {
  if (isRtl.value) return collapsed.value ? 'mdi-chevron-left' : 'mdi-chevron-right'
  return collapsed.value ? 'mdi-chevron-right' : 'mdi-chevron-left'
})

if (import.meta.client) {
  isDesktop.value = window.matchMedia('(min-width: 1024px)').matches
}

/* ─── Navigation model ────────────────────────────────────────── */
const ALL_MENUS = computed<ShellNavItem[]>(() => [
  { title: t('dashboard.title'), to: '/dashboard', icon: HomeAngle, roles: ['all'], group: 'main' },
  { title: t('myProfile.title'), to: '/my-profile', icon: Profile, roles: ['all'], group: 'main' },
  { title: t('mySessions.title'), to: '/my-sessions', icon: ShieldCheck, roles: ['all'], group: 'main' },
  { title: t('calendar.title'), to: '/calendar', icon: Calendar, roles: ['admin_doctor', 'doctor'], group: 'clinical' },
  { title: t('followups.title'), to: '/follow-ups', icon: Repeat, roles: ['admin_doctor', 'doctor'], group: 'clinical' },
  { title: t('scheduling.title'), to: '/scheduling', icon: Clock, roles: ['admin_doctor', 'doctor'], group: 'clinical' },
  { title: t('appointments.title'), to: '/appointments', icon: Grid, roles: ['admin_doctor', 'doctor'], group: 'clinical' },
  { title: t('visitTypes.title'), to: '/visit-types', icon: DocumentText, roles: ['admin_doctor', 'doctor'], group: 'clinical' },
  { title: t('clinicalTools.title'), to: '/clinical-tools', icon: Calculator, roles: ['admin_doctor', 'doctor'], group: 'clinical' },
  { title: t('screening.title'), to: '/screening', icon: ShieldCheck, roles: ['admin_doctor', 'doctor'], group: 'clinical' },
  { title: t('labResults.title'), to: '/lab-results', icon: DocumentText, roles: ['admin_doctor', 'doctor', 'lab'], group: 'clinical' },
  { title: t('documentIntelligence.title'), to: '/document-intelligence', icon: Microscope, roles: ['admin_doctor', 'doctor'], permission: 'documentIntelligence.view', group: 'clinical' },
  { title: t('prescriptions.title'), to: '/prescriptions', icon: MedicalKit, roles: ['admin_doctor', 'doctor', 'pharmacy'], group: 'clinical' },
  { title: t('patients.title'), to: '/patients', icon: UsersGroup, roles: ['admin_doctor', 'doctor'], permission: 'patients.view', group: 'patients' },
  { title: t('leads.title'), to: '/leads', icon: Activity, roles: ['admin_doctor', 'doctor'], group: 'patients' },
  { title: t('leadSources.title'), to: '/lead-sources', icon: FolderHeart, roles: ['admin_doctor'], group: 'patients' },
  { title: t('messaging.title'), to: '/messaging', icon: ChatDots, roles: ['admin_doctor', 'doctor', 'lab', 'pharmacy'], group: 'communication' },
  { title: t('smsBroadcast.title'), to: '/sms-broadcasts', icon: SmsSmartphone, roles: ['admin_doctor', 'doctor'], group: 'communication' },
  { title: t('patientMessaging.title'), to: '/patient/messaging', icon: ChatDots, roles: ['patient'], group: 'communication' },
  { title: t('users.title'), to: '/users', icon: Users, roles: ['admin_doctor'], group: 'management' },
  { title: t('staff.title'), to: '/staff', icon: UsersGroup, roles: ['admin_doctor'], group: 'management' },
  { title: t('attendance.title'), to: '/attendance', icon: Card, roles: ['admin_doctor', 'doctor'], group: 'management' },
  { title: t('schedule.title'), to: '/schedule', icon: ClipboardCheck, roles: ['admin_doctor', 'doctor', 'lab', 'pharmacy', 'clinic_staff'], permission: 'tasks.view', group: 'management' },
  { title: t('adminSchedule.title'), to: '/admin/schedule', icon: Clock, roles: ['admin_doctor'], group: 'management' },
  { title: t('adminSettings.title'), to: '/admin/settings', icon: Settings, roles: ['admin_doctor'], group: 'management' },
  { title: t('auditLogs.title'), to: '/admin/audit', icon: AddClipboard, roles: ['admin_doctor'], group: 'management' },
  { title: t('loginHistory.adminTitle'), to: '/admin/login-history', icon: ShieldCheck, roles: ['admin_doctor'], group: 'management' },
  { title: t('support.admin.title'), to: '/admin/faq-management', icon: FaqIcon, roles: ['admin_doctor'], group: 'management' },
  { title: t('blog.admin.title'), to: '/admin/blog', icon: FileText, roles: ['admin_doctor'], group: 'management' },
  { title: t('blog.admin.commentsTitle'), to: '/admin/blog/comments', icon: ChatDots, roles: ['admin_doctor'], group: 'management' },
  { title: t('billing.title'), to: '/billing', icon: Bill, roles: ['admin_doctor'], group: 'finance' },
  { title: t('finance.title'), to: '/finance', icon: Wallet, roles: ['admin_doctor', 'doctor'], group: 'finance' },
  { title: t('inventory.title'), to: '/inventory', icon: Box, roles: ['admin_doctor', 'pharmacy'], group: 'finance' },
  { title: t('accounting.title'), to: '/accounting', icon: MoneyBag, roles: ['admin_doctor'], group: 'finance' },
  { title: t('consumables.title'), to: '/consumables', icon: Basket, roles: ['admin_doctor', 'doctor'], group: 'finance' },
  { title: t('dailyReports.title'), to: '/daily-reports', icon: FileText, roles: ['admin_doctor', 'doctor'], permission: 'dailyReports.view', group: 'finance' },
])

const GROUP_DEFS = [
  { key: 'main', labelKey: 'layout.menuMain', icon: HomeAngle },
  { key: 'clinical', labelKey: 'layout.menuClinical', icon: MedicalKit },
  { key: 'patients', labelKey: 'layout.menuPatients', icon: UsersGroup },
  { key: 'communication', labelKey: 'layout.menuCommunication', icon: ChatDots },
  { key: 'management', labelKey: 'layout.menuManagement', icon: Settings },
  { key: 'finance', labelKey: 'layout.menuFinance', icon: Wallet },
]

function hasAccess(item: { roles: string[]; permission?: string }): boolean {
  if (item.permission) return can(item.permission)
  if (item.roles.includes('all')) return true
  const currentRole = user.value?.role
  if (!currentRole) return false
  return item.roles.includes(currentRole)
}

const visibleGroups = computed(() =>
  GROUP_DEFS
    .map((group) => ({
      ...group,
      label: t(group.labelKey),
      items: ALL_MENUS.value.filter((item) => item.group === group.key && hasAccess(item)),
    }))
    .filter((group) => group.items.length > 0),
)

const navItems = computed(() =>
  visibleGroups.value.flatMap((group) =>
    group.items.map((item) => ({
      ...item,
      groupKey: group.key,
      groupLabel: group.label,
    })),
  ),
)

function isActive(path: string): boolean {
  if (path === '/dashboard') return route.path === '/dashboard'
  return route.path === path || route.path.startsWith(`${path}/`)
}

const activeItem = computed(() => {
  const matches = navItems.value.filter((item) => isActive(item.to))
  return matches.sort((a, b) => b.to.length - a.to.length)[0] ?? null
})

const activeGroupKey = computed(() => activeItem.value?.groupKey ?? null)
const openGroupKey = ref<string | null>(null)

watch([() => route.path, activeGroupKey], () => {
  openGroupKey.value = activeGroupKey.value ?? visibleGroups.value[0]?.key ?? null
}, { immediate: true })

const activeGroup = computed(
  () => visibleGroups.value.find((group) => group.key === activeGroupKey.value) ?? null,
)

const messagesPath = computed(() => {
  if (navItems.value.some((item) => item.to === '/patient/messaging')) return '/patient/messaging'
  if (navItems.value.some((item) => item.to === '/messaging')) return '/messaging'
  return ''
})

/* ─── Navigation scroll ───────────────────────────────────────── */
/* Scroll only the given container (never the window) — scrollIntoView
   would also scroll the document, making the page jump on rail clicks. */
function revealWithin(
  container: HTMLElement | null | undefined,
  target: HTMLElement | null | undefined,
  pad = 8,
): void {
  if (!container || !target) return
  const box = container.getBoundingClientRect()
  const rect = target.getBoundingClientRect()
  if (rect.top >= box.top + pad && rect.bottom <= box.bottom - pad) return
  const delta = rect.top < box.top + pad ? rect.top - box.top - pad : rect.bottom - box.bottom + pad
  container.scrollTo({ top: Math.max(0, container.scrollTop + delta), behavior: 'smooth' })
}

function handleRailGroup(key: string): void {
  openGroupKey.value = key
  collapsed.value = false
  void nextTick(() => {
    const trigger = navScrollRef.value?.querySelector<HTMLButtonElement>(
      `[data-group="${key}"] .app-nav__group-label`,
    )
    trigger?.focus({ preventScroll: true })
    revealWithin(navScrollRef.value, trigger)
  })
}

async function scrollActiveNavIntoView(): Promise<void> {
  await nextTick()
  revealWithin(
    navScrollRef.value,
    navScrollRef.value?.querySelector<HTMLElement>('.app-nav__item.is-active'),
  )
}

/* ─── Search ──────────────────────────────────────────────────── */
interface SpotlightResult {
  key: string
  to: string
  title: string
  groupLabel: string
  icon: Component
  hint?: string
}

const patientResults = ref<SpotlightResult[]>([])
const patientsSearching = ref(false)
let patientSearchTimer: ReturnType<typeof setTimeout> | null = null
let patientSearchSeq = 0

const canSearchPatients = computed(() => can('patients.view'))

const pageResults = computed<SpotlightResult[]>(() => {
  const query = searchQuery.value.trim().toLowerCase()
  return navItems.value
    .filter((item) => !query || `${item.title} ${item.groupLabel}`.toLowerCase().includes(query))
    .map((item) => ({
      key: `page:${item.to}`,
      to: item.to,
      title: item.title,
      groupLabel: item.groupLabel,
      icon: item.icon,
    }))
})

const searchResults = computed<SpotlightResult[]>(() => [
  ...pageResults.value,
  ...patientResults.value,
])

/**
 * Patient lookup is debounced and guarded by a sequence number: the spotlight
 * is a type-ahead, so a slow response for an old query must never overwrite the
 * results of the current one.
 */
function schedulePatientSearch(raw: string): void {
  if (patientSearchTimer) clearTimeout(patientSearchTimer)
  const query = raw.trim()
  if (!canSearchPatients.value || query.length < 2) {
    patientResults.value = []
    patientsSearching.value = false
    return
  }
  patientsSearching.value = true
  patientSearchTimer = setTimeout(() => void searchPatients(query), 250)
}

async function searchPatients(query: string): Promise<void> {
  const seq = ++patientSearchSeq
  try {
    const res = await apiFetch<{
      success: boolean
      data: Array<{
        id: string
        firstName: string | null
        lastName: string | null
        nationalId: string | null
        phone: string | null
      }>
    }>('/api/patients/search', { params: { q: query } })
    if (seq !== patientSearchSeq) return
    patientResults.value = (res?.data ?? []).slice(0, 6).map((patient) => {
      const name = `${patient.firstName ?? ''} ${patient.lastName ?? ''}`.trim()
        || patient.phone
        || patient.id
      const hint = [patient.nationalId, patient.phone].filter(Boolean).join(' · ')
      return {
        key: `patient:${patient.id}`,
        to: `/patients/${patient.id}`,
        title: name,
        groupLabel: t('layout.searchPatients'),
        icon: UsersGroup,
        hint: hint || undefined,
      }
    })
  } catch {
    if (seq === patientSearchSeq) patientResults.value = []
  } finally {
    if (seq === patientSearchSeq) patientsSearching.value = false
  }
}

watch(searchQuery, (value) => schedulePatientSearch(value))

function openSearch(): void {
  closePopovers()
  if (navOpen.value) closeNav(false)
  if (typeof document !== 'undefined') lastFocused = document.activeElement as HTMLElement | null
  searchOpen.value = true
  searchQuery.value = ''
  searchIndex.value = 0
  patientResults.value = []
  nextTick(() => searchInput.value?.focus())
}

function closeSearch(): void {
  if (!searchOpen.value) return
  searchOpen.value = false
  patientResults.value = []
  patientsSearching.value = false
  if (patientSearchTimer) clearTimeout(patientSearchTimer)
  nextTick(() => lastFocused?.focus())
}

function moveSearch(delta: number): void {
  const total = searchResults.value.length
  if (!total) return
  searchIndex.value = (searchIndex.value + delta + total) % total
  scrollActiveResult()
}

function selectSearch(): void {
  const result = searchResults.value[searchIndex.value]
  if (result) goTo(result.to)
}

function goTo(path: string): void {
  closeSearch()
  closePopovers()
  if (navOpen.value) closeNav(false)
  if (route.path !== path) void router.push(path)
}

async function scrollActiveResult(): Promise<void> {
  await nextTick()
  revealWithin(
    resultsRef.value,
    resultsRef.value?.querySelector<HTMLElement>('.app-spotlight__item.is-active'),
  )
}

watch([searchQuery, searchResults], () => {
  searchIndex.value = 0
  if (searchOpen.value) void scrollActiveResult()
})

/* ─── Popovers ────────────────────────────────────────────────── */
function togglePopover(key: ShellPopover): void {
  openPopover.value = openPopover.value === key ? null : key
}

function closePopovers(): void {
  openPopover.value = null
}

function onDocumentClick(event: MouseEvent): void {
  if (!openPopover.value) return
  const target = event.target as Element | null
  if (target?.closest('[data-shell-popover]')) return
  closePopovers()
}

/* ─── Sidebar / mobile nav ────────────────────────────────────── */
function openNav(): void {
  if (isDesktop.value) return
  closePopovers()
  closeSearch()
  navOpen.value = true
  nextTick(() => navCloseRef.value?.focus())
}

function closeNav(restoreFocus = true): void {
  if (!navOpen.value) return
  navOpen.value = false
  if (restoreFocus) nextTick(() => menuButtonRef.value?.focus())
}

function onNavigate(): void {
  if (navOpen.value) closeNav(false)
}

function onDesktopChange(event: MediaQueryListEvent): void {
  isDesktop.value = event.matches
  if (event.matches) navOpen.value = false
}

/* ─── Topbar scroll state ─────────────────────────────────────── */
function onScroll(): void {
  scrolled.value = window.scrollY > 4
}

/* ─── Keyboard shortcuts ──────────────────────────────────────── */
function onKeydown(event: KeyboardEvent): void {
  const target = event.target as HTMLElement | null
  const typing = !!target && (
    target.tagName === 'INPUT'
    || target.tagName === 'TEXTAREA'
    || target.tagName === 'SELECT'
    || target.isContentEditable
  )

  if ((event.key === 'k' || event.key === 'K') && (event.metaKey || event.ctrlKey)) {
    event.preventDefault()
    if (searchOpen.value) {
      searchInput.value?.focus()
    } else {
      openSearch()
    }
    return
  }

  if (event.key === '/' && !typing && !searchOpen.value) {
    event.preventDefault()
    openSearch()
    return
  }

  if (event.key === 'Escape') {
    if (searchOpen.value) {
      closeSearch()
      return
    }
    if (openPopover.value) {
      closePopovers()
      return
    }
    if (navOpen.value) closeNav()
  }
}

/* ─── Account / preferences ───────────────────────────────────── */
const roleLabel = computed(() => {
  const roles: Record<string, string> = {
    admin_doctor: t('users.roles.admin_doctor'),
    doctor: t('users.roles.doctor'),
    pharmacy: t('users.roles.pharmacy'),
    lab: t('users.roles.lab'),
    patient: t('users.roles.patient'),
    clinic_staff: t('users.roles.clinic_staff'),
    receptionist: t('users.roles.receptionist'),
  }
  const currentRole = user.value?.role
  return currentRole ? roles[currentRole] || t('layout.systemUser') : t('layout.systemUser')
})


const userName = computed(() => user.value?.fullName || t('layout.guestUser'))
const accountContact = computed(() => user.value?.email || user.value?.phone || roleLabel.value)
const isAdmin = computed(() => user.value?.role === 'admin_doctor')

async function switchLanguage(code: 'fa' | 'en'): Promise<void> {
  closePopovers()
  useCookie('i18n_lang', { sameSite: 'lax', maxAge: 60 * 60 * 24 * 365, path: '/' }).value = code
  if (typeof localStorage !== 'undefined') localStorage.setItem('locale', code)
  await setLocale(code)
  if (typeof document !== 'undefined') {
    document.documentElement.lang = code
    document.documentElement.dir = code === 'fa' ? 'rtl' : 'ltr'
  }
}

function onLogout(): void {
  closePopovers()
  void logout()
}

async function startTour(): Promise<void> {
  closePopovers()
  collapsed.value = false
  await nextTick()
  await tutorial.startTutorial()
}

/* ─── Effects ─────────────────────────────────────────────────── */
function syncSidebarVar(): void {
  if (typeof document === 'undefined') return
  const width = isDesktop.value ? sidebarWidth.value : 0
  document.documentElement.style.setProperty('--app-sidebar-w', `${width}px`)
}

watch(collapsed, (value) => {
  collapsedCookie.value = value
})

watch([isDesktop, sidebarWidth], syncSidebarVar, { immediate: true })

watch([searchOpen, navOpen, isDesktop], () => {
  if (typeof document === 'undefined') return
  const mobileNavOpen = navOpen.value && !isDesktop.value
  const lock = searchOpen.value || mobileNavOpen
  document.body.style.overflow = lock ? 'hidden' : ''
  document.body.classList.toggle('app-nav-open', mobileNavOpen)
})

watch(
  () => route.path,
  async () => {
    closePopovers()
    searchOpen.value = false
    if (!isDesktop.value) navOpen.value = false
    await scrollActiveNavIntoView()
  },
  { immediate: true, flush: 'post' },
)

useHead({
  script: [
    {
      key: 'shell-theme-boot',
      tagPosition: 'head',
      innerHTML: `(function(){try{var s=localStorage.getItem('theme');var d=s==='dark'||(!s&&window.matchMedia('(prefers-color-scheme: dark)').matches);if(d){document.documentElement.classList.add('dark')}document.documentElement.style.colorScheme=d?'dark':'light'}catch(e){}})();`,
    },
  ],
})

onMounted(() => {
  initTheme()
  void tutorial.fetchStatus()

  isMac.value = /Mac|iPhone|iPad|iPod/i.test(navigator.userAgent)

  desktopQuery = window.matchMedia('(min-width: 1024px)')
  isDesktop.value = desktopQuery.matches
  desktopQuery.addEventListener('change', onDesktopChange)

  onScroll()
  window.addEventListener('scroll', onScroll, { passive: true })
  window.addEventListener('keydown', onKeydown)
  window.addEventListener('click', onDocumentClick)

  booted.value = true
  void scrollActiveNavIntoView()
})

onBeforeUnmount(() => {
  window.removeEventListener('scroll', onScroll)
  window.removeEventListener('keydown', onKeydown)
  window.removeEventListener('click', onDocumentClick)
  desktopQuery?.removeEventListener('change', onDesktopChange)
  document.body.style.overflow = ''
  document.body.classList.remove('app-nav-open')
  document.documentElement.style.removeProperty('--app-sidebar-w')
})
</script>

<style scoped>
/* ═══════════════════════════════════════════════════════════════
   TOKENS — Apple system palette and materials
   ═══════════════════════════════════════════════════════════════ */
.app-vuetify {
  --app-gap: 16px;
  --app-sidebar-w: 264px;
  --app-toolbar-h: 54px;
  --shell-toolbar-offset: 68px;
  --shell-max-width: 1440px;

  --app-bg: #edf2f6;
  --shell-workspace: #f7f9fb;
  --shell-solid: #f5f8fa;
  --shell-edge: rgba(255, 255, 255, 0.9);
  --shell-wash: #cfdee9;
  --app-material: rgba(249, 253, 255, 0.73);
  --app-material-strong: rgba(250, 253, 255, 0.88);

  --app-hairline: rgba(0, 0, 0, 0.08);
  --app-hairline-strong: rgba(0, 0, 0, 0.14);

  --app-label: #1d1d1f;
  --app-secondary: #6e6e73;
  --app-tertiary: #8e8e93;

  --app-fill: rgba(120, 120, 128, 0.12);
  --app-fill-strong: rgba(120, 120, 128, 0.2);

  --app-accent: #096664;
  --app-accent-tint: rgba(9, 102, 100, 0.12);
  --app-red: #ff3b30;
  --app-red-tint: rgba(255, 59, 48, 0.12);

  --app-shadow:
    0 18px 50px -20px rgba(0, 0, 0, 0.18),
    0 2px 6px rgba(0, 0, 0, 0.04);

  --app-ease: cubic-bezier(0.22, 1, 0.36, 1);

  background: transparent !important;
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
}

.dark .app-vuetify {
  --app-bg: #111a23;
  --shell-workspace: #17212b;
  --shell-solid: #1d2b37;
  --shell-edge: rgba(196, 224, 242, 0.19);
  --shell-wash: #243d50;
  --app-material: rgba(28, 41, 54, 0.78);
  --app-material-strong: rgba(28, 41, 54, 0.91);

  --app-hairline: rgba(255, 255, 255, 0.1);
  --app-hairline-strong: rgba(255, 255, 255, 0.18);

  --app-label: #f5f5f7;
  --app-secondary: #a1a1a6;
  --app-tertiary: #6e6e73;

  --app-fill: rgba(120, 120, 128, 0.24);
  --app-fill-strong: rgba(120, 120, 128, 0.32);

  --app-accent: #8cdfd3;
  --app-accent-tint: rgba(140, 223, 211, 0.15);
  --app-red: #ff453a;
  --app-red-tint: rgba(255, 69, 58, 0.16);

  --app-shadow:
    0 18px 50px -20px rgba(0, 0, 0, 0.8),
    0 2px 6px rgba(0, 0, 0, 0.4);
}


/* ═══════════════════════════════════════════════════════════════
   BOOT
   ═══════════════════════════════════════════════════════════════ */
.app-boot {
  position: fixed;
  inset: 0;
  z-index: 2500;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 18px;
  background-color: var(--app-bg);
  background-image: radial-gradient(600px 420px at 50% 120%, rgba(0, 122, 255, 0.08), transparent 62%);
}

.app-boot__icon {
  display: grid;
  place-items: center;
  width: 64px;
  height: 64px;
  padding: 11px;
  border: 1px solid var(--app-hairline);
  border-radius: 16px;
  background: var(--app-material-strong);
  box-shadow: var(--app-shadow);
}

.app-boot__logo {
  width: 100%;
  height: 100%;
  object-fit: contain;
}

.dark .app-boot__logo {
  filter: brightness(15.2) contrast(1.1);
}

.app-boot__bar {
  position: relative;
  width: 120px;
  height: 3px;
  overflow: hidden;
  border-radius: 9999px;
  background: var(--app-fill);
}

.app-boot__bar span {
  position: absolute;
  inset-block: 0;
  width: 40%;
  border-radius: 9999px;
  background: var(--app-accent);
  animation: app-boot-slide 1.1s var(--app-ease) infinite;
}

@keyframes app-boot-slide {
  from {
    inset-inline-start: -40%;
  }

  to {
    inset-inline-start: 100%;
  }
}

.app-progress {
  position: fixed !important;
  inset-inline: 0;
  top: 0;
  z-index: 2600;
  margin: 0 !important;
}

/* ═══════════════════════════════════════════════════════════════
   APP CANVAS
   ═══════════════════════════════════════════════════════════════ */
.app {
  position: relative;
  min-height: 100dvh;
  background-color: var(--app-bg);
  background-image: radial-gradient(ellipse at 50% 0%, var(--shell-wash), transparent 76%);
  background-size: 100% min(680px, 85dvh);
  background-repeat: no-repeat;
  color: var(--app-label);
}

.app-skip {
  position: fixed;
  top: 10px;
  inset-inline-start: 10px;
  z-index: 3000;
  padding: 7px 12px;
  border-radius: 8px;
  background: var(--app-accent);
  color: var(--app-bg);
  font-size: 12px;
  font-weight: 600;
  transform: translateY(-160%);
  transition: transform 0.2s var(--app-ease);
}

.app-skip:focus {
  transform: translateY(0);
}

/* ═══════════════════════════════════════════════════════════════
   SIDEBAR
   ═══════════════════════════════════════════════════════════════ */
.app-sidebar {
  position: fixed;
  inset-block: 8px;
  inset-inline-start: 8px;
  z-index: 60;
  display: flex;
  flex-direction: column;
  width: min(320px, calc(100vw - 16px));
  overflow: hidden;
  border: 1px solid var(--app-hairline);
  border-radius: 24px;
  background: var(--app-material);
  box-shadow: inset 0 1px 0 var(--shell-edge), var(--app-shadow);
  backdrop-filter: saturate(180%) blur(28px);
  -webkit-backdrop-filter: saturate(180%) blur(28px);
  transform: translateX(calc(-100% - 16px));
  visibility: hidden;
  transition:
    transform 0.34s var(--app-ease),
    visibility 0.34s,
    width 0.34s var(--app-ease);
  will-change: transform;
}

[dir='rtl'] .app-sidebar {
  transform: translateX(calc(100% + 16px));
}

.app-sidebar.is-open,
[dir='rtl'] .app-sidebar.is-open {
  transform: translateX(0);
  visibility: visible;
}

@media (min-width: 1024px) {
  .app-sidebar,
  [dir='rtl'] .app-sidebar {
    inset-block: var(--app-gap);
    inset-inline-start: var(--app-gap);
    width: var(--app-sidebar-w);
    border-radius: 24px;
    transform: none;
    visibility: visible;
  }
}

/* Header */
.app-sidebar__head {
  display: flex;
  flex: 0 0 auto;
  align-items: center;
  gap: 8px;
  padding: 16px 12px 14px;
  border-block-end: 1px solid var(--app-hairline);
}

.app-brand {
  display: flex;
  flex: 1 1 auto;
  align-items: center;
  gap: 10px;
  min-width: 0;
  padding: 2px;
  border-radius: 10px;
}

.app-brand__mark {
  display: grid;
  flex: 0 0 auto;
  place-items: center;
  width: 32px;
  height: 32px;
  padding: 5px;
  border: 1px solid var(--app-hairline);
  border-radius: 9px;
  background: var(--app-material-strong);
  box-shadow: 0 1px 1px rgba(0, 0, 0, 0.03);
}

.app-brand__logo {
  width: 100%;
  height: 100%;
  object-fit: contain;
}

.dark .app-brand__logo {
  filter: brightness(15.2) contrast(1.1);
}

.app-brand__text {
  display: flex;
  flex-direction: column;
  min-width: 0;
}

.app-brand__name {
  overflow: hidden;
  font-size: 13px;
  font-weight: 600;
  letter-spacing: -0.01em;
  color: var(--app-label);
  text-overflow: ellipsis;
  white-space: nowrap;
}

.app-brand__sub {
  overflow: hidden;
  font-size: 11px;
  color: var(--app-secondary);
  text-overflow: ellipsis;
  white-space: nowrap;
}

.app-sidebar__actions {
  display: flex;
  flex: 0 0 auto;
  align-items: center;
  gap: 2px;
}

.app-sidebar__close,
.app-sidebar__collapse {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 26px;
  height: 26px;
  border-radius: 7px;
  color: var(--app-tertiary);
  transition:
    background 0.16s var(--app-ease),
    color 0.16s var(--app-ease);
}

.app-sidebar__close:hover,
.app-sidebar__collapse:hover {
  background: var(--app-fill);
  color: var(--app-label);
}

.app-sidebar__collapse {
  display: none;
}

.app-close-icon {
  width: 15px;
  height: 15px;
}

/* Navigation */
.app-nav {
  flex: 1 1 auto;
  min-height: 0;
  padding: 2px 10px 12px;
  overflow-y: auto;
  overscroll-behavior: contain;
  scrollbar-width: thin;
  scrollbar-color: transparent transparent;
}

.app-nav:hover {
  scrollbar-color: var(--app-fill-strong) transparent;
}

.app-nav__group + .app-nav__group {
  margin-top: 4px;
}

.app-nav__group-label {
  display: flex;
  align-items: center;
  gap: 8px;
  width: 100%;
  min-height: 32px;
  padding: 4px 8px;
  border-radius: 8px;
  font-size: 12px;
  font-weight: 600;
  color: var(--app-secondary);
  text-align: start;
  cursor: pointer;
}

.app-nav__group-label:hover,
.app-nav__group-label[aria-expanded='true'] {
  background: var(--app-fill);
}

.app-nav__group-label.is-current {
  color: var(--app-accent);
}

.app-nav__list {
  display: flex;
  flex-direction: column;
  gap: 1px;
  margin-top: 4px;
  padding-inline-start: 8px;
}

.app-nav__item {
  position: relative;
  display: flex;
  align-items: center;
  gap: 9px;
  min-height: 32px;
  padding: 6px 8px;
  border-radius: 8px;
  color: var(--app-label);
  font-size: 13px;
  font-weight: 500;
  letter-spacing: -0.005em;
  transition:
    background 0.15s var(--app-ease),
    color 0.15s var(--app-ease),
    box-shadow 0.15s var(--app-ease);
}

.app-nav__item:hover {
  background: var(--app-fill);
}

.app-nav__item.is-active {
  background: var(--app-accent-tint);
  color: var(--app-accent);
  font-weight: 700;
  box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--app-accent) 24%, transparent);
}

.app-nav__icon {
  display: grid;
  flex: 0 0 auto;
  place-items: center;
  width: 16px;
  height: 16px;
  color: var(--app-secondary);
  transition: color 0.15s var(--app-ease);
}

.app-nav__item:hover .app-nav__icon {
  color: var(--app-label);
}

.app-nav__item.is-active .app-nav__icon {
  color: var(--app-accent);
}

.app-nav__icon svg {
  width: 16px !important;
  height: 16px !important;
  fill: currentColor;
}

.app-nav__text {
  flex: 1 1 auto;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.app-nav__rail {
  position: relative;
  display: none;
  place-items: center;
  width: 40px;
  height: 40px;
  margin: 2px auto;
  border-radius: 11px;
  color: var(--app-secondary);
  transition:
    background 0.15s var(--app-ease),
    color 0.15s var(--app-ease);
}

.app-nav__rail:hover {
  background: var(--app-fill);
  color: var(--app-label);
}

.app-nav__rail.is-current {
  background: var(--app-accent);
  color: #fff;
}

/* The icon component's root element IS the <svg>, so the class lands on
   the svg itself — size it directly instead of looking for a descendant. */
.app-nav__rail-icon {
  width: 19px !important;
  height: 19px !important;
  fill: currentColor;
}

/* Footer */
.app-sidebar__foot {
  display: flex;
  flex: 0 0 auto;
  align-items: center;
  gap: 6px;
  padding: 10px;
  border-top: 1px solid var(--app-hairline);
}

.app-user {
  display: flex;
  flex: 1 1 auto;
  align-items: center;
  gap: 9px;
  min-width: 0;
  padding: 5px 6px;
  border-radius: 9px;
  transition: background 0.15s var(--app-ease);
}

.app-user:hover {
  background: var(--app-fill);
}

.app-user__text {
  display: flex;
  flex-direction: column;
  min-width: 0;
}

.app-user__name {
  overflow: hidden;
  font-size: 12.5px;
  font-weight: 600;
  letter-spacing: -0.005em;
  color: var(--app-label);
  text-overflow: ellipsis;
  white-space: nowrap;
}

.app-user__role {
  overflow: hidden;
  font-size: 11px;
  color: var(--app-secondary);
  text-overflow: ellipsis;
  white-space: nowrap;
}

.app-user__logout {
  display: inline-flex;
  flex: 0 0 auto;
  align-items: center;
  justify-content: center;
  width: 30px;
  height: 30px;
  border-radius: 8px;
  color: var(--app-tertiary);
  transition:
    background 0.15s var(--app-ease),
    color 0.15s var(--app-ease);
}

.app-user__logout:hover {
  background: var(--app-red-tint);
  color: var(--app-red);
}

.app-user__logout svg {
  width: 15px !important;
  height: 15px !important;
  fill: currentColor;
}

.app-avatar {
  display: grid;
  flex: 0 0 auto;
  place-items: center;
  border-radius: 50%;
  background: linear-gradient(180deg, #4da3ff, #007aff);
  color: #fff;
  font-weight: 600;
  letter-spacing: 0;
}

.dark .app-avatar {
  background: linear-gradient(180deg, #2f95ff, #0060df);
}

.app-avatar--sm {
  width: 30px;
  height: 30px;
  font-size: 11px;
}

.app-avatar--md {
  width: 32px;
  height: 32px;
  font-size: 11px;
}

/* Rail */
@media (min-width: 1024px) {
  .app-sidebar__close {
    display: none;
  }

  .app-sidebar__collapse {
    display: inline-flex;
  }

  .app.is-rail .app-sidebar__head {
    flex-direction: column;
    gap: 6px;
    padding: 12px 10px 6px;
  }

  .app.is-rail .app-brand {
    flex: 0 0 auto;
  }

  .app.is-rail .app-brand__text {
    display: none;
  }

  .app.is-rail .app-nav {
    padding-inline: 8px;
  }

  .app.is-rail .app-nav__group-label,
  .app.is-rail .app-nav__list {
    display: none;
  }

  .app.is-rail .app-nav__rail {
    display: grid;
  }

  .app.is-rail .app-nav__group + .app-nav__group {
    margin-top: 10px;
    padding-top: 10px;
    border-top: 1px solid var(--app-hairline);
  }

  .app.is-rail .app-sidebar__foot {
    flex-direction: column;
    gap: 6px;
    padding: 10px 8px;
  }

  .app.is-rail .app-user {
    flex: 0 0 auto;
    justify-content: center;
    padding: 2px;
  }

  .app.is-rail .app-user:hover {
    background: transparent;
  }

  .app.is-rail .app-user__text {
    display: none;
  }

  .app.is-rail .app-user__logout {
    width: 32px;
    height: 32px;
  }
}

/* ═══════════════════════════════════════════════════════════════
   MAIN + TOOLBAR
   ═══════════════════════════════════════════════════════════════ */
.app-main {
  position: relative;
  min-height: 100dvh;
  padding-inline: 8px;
  padding-block-end: 8px;
  transition: padding-inline-start 0.34s var(--app-ease);
}

@media (min-width: 1024px) {
  .app-main {
    --shell-toolbar-offset: calc(var(--app-toolbar-h) + var(--app-gap) + 10px);
    padding-block-end: var(--app-gap);
    padding-inline-start: calc(var(--app-sidebar-w) + var(--app-gap) * 2);
    padding-inline-end: var(--app-gap);
  }
}

.app-toolbar-slot {
  position: sticky;
  top: 0;
  z-index: 40;
  padding-block: 8px 8px;
}

@media (min-width: 1024px) {
  .app-toolbar-slot {
    padding-block: var(--app-gap) 10px;
  }
}

.app-toolbar {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  width: 100%;
  max-width: var(--shell-max-width);
  height: 52px;
  margin-inline: auto;
  padding-inline: 8px;
  border: 1px solid var(--app-hairline);
  border-radius: 20px;
  background: var(--app-material-strong);
  box-shadow: inset 0 1px 0 var(--shell-edge), var(--app-shadow);
  backdrop-filter: saturate(180%) blur(20px);
  -webkit-backdrop-filter: saturate(180%) blur(20px);
  transition:
    border-color 0.2s var(--app-ease),
    box-shadow 0.2s var(--app-ease);
}

/* Material top highlight, as on Apple translucent surfaces */
.app-sidebar::before,
.app-toolbar::before {
  content: '';
  position: absolute;
  inset: 0 0 auto;
  height: 1px;
  border-radius: inherit;
  background: linear-gradient(90deg, transparent, rgba(255, 255, 255, 0.55), transparent);
  pointer-events: none;
}

.dark .app-sidebar::before,
.dark .app-toolbar::before {
  background: linear-gradient(90deg, transparent, rgba(255, 255, 255, 0.08), transparent);
}

.app-toolbar.is-scrolled {
  border-color: var(--app-hairline-strong);
  box-shadow:
    0 10px 28px -18px rgba(0, 0, 0, 0.2),
    0 1px 2px rgba(0, 0, 0, 0.05);
}

@media (min-width: 1024px) {
  .app-toolbar {
    height: var(--app-toolbar-h);
    padding-inline: 12px;
    border-radius: 20px;
  }
}

.app-toolbar__start {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
}

.app-toolbar__menu {
  display: inline-flex;
}

@media (min-width: 1024px) {
  .app-toolbar__menu {
    display: none;
  }
}

.app-toolbar__group-icon {
  display: none;
  flex: 0 0 auto;
  place-items: center;
  width: 26px;
  height: 26px;
  border-radius: 7px;
  background: var(--app-accent-tint);
  color: var(--app-accent);
}

.app-toolbar__group-icon svg {
  width: 15px !important;
  height: 15px !important;
  fill: currentColor;
}

@media (min-width: 640px) {
  .app-toolbar__group-icon {
    display: grid;
  }
}

.app-toolbar__title {
  display: flex;
  flex-direction: column;
  min-width: 0;
  line-height: 1.2;
}

.app-toolbar__eyebrow {
  display: none;
  overflow: hidden;
  font-size: 11px;
  color: var(--app-secondary);
  text-overflow: ellipsis;
  white-space: nowrap;
}

@media (min-width: 640px) {
  .app-toolbar__eyebrow {
    display: block;
  }
}

.app-toolbar__page {
  overflow: hidden;
  font-size: 13px;
  font-weight: 600;
  letter-spacing: -0.01em;
  color: var(--app-label);
  text-overflow: ellipsis;
  white-space: nowrap;
}

.app-toolbar__end {
  display: flex;
  flex: 0 0 auto;
  align-items: center;
  gap: 4px;
}

/* Icon buttons */
.app-iconbtn {
  display: inline-flex;
  flex: 0 0 auto;
  align-items: center;
  justify-content: center;
  width: 30px;
  height: 30px;
  border-radius: 7px;
  color: var(--app-secondary);
  transition:
    background 0.14s var(--app-ease),
    color 0.14s var(--app-ease);
}

.app-iconbtn:hover,
.app-iconbtn[aria-expanded='true'] {
  background: var(--app-fill);
  color: var(--app-label);
}

.app-iconbtn svg {
  width: 16px !important;
  height: 16px !important;
  fill: currentColor;
}

.app-toolbar__search-mobile {
  display: inline-flex;
}

@media (min-width: 768px) {
  .app-toolbar__search-mobile {
    display: none;
  }
}

@media (max-width: 639.98px) {
  .app-toolbar__notifications {
    display: none;
  }
}

/* Search field */
.app-searchfield {
  display: none;
  align-items: center;
  gap: 6px;
  width: 220px;
  height: 30px;
  padding-inline: 8px;
  border-radius: 8px;
  background: var(--app-fill);
  color: var(--app-secondary);
  font-size: 12px;
  text-align: start;
  transition: background 0.14s var(--app-ease);
}

.app-searchfield:hover {
  background: var(--app-fill-strong);
}

.app-searchfield svg {
  fill: currentColor;
}

.app-searchfield__icon {
  width: 14px !important;
  height: 14px !important;
  flex: 0 0 auto;
}

.app-searchfield__label {
  flex: 1 1 auto;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.app-searchfield__kbd {
  flex: 0 0 auto;
  padding: 1px 4px;
  border-radius: 4px;
  background: color-mix(in srgb, var(--app-bg) 60%, transparent);
  font-family: inherit;
  font-size: 10px;
  font-weight: 600;
  color: var(--app-tertiary);
}

@media (min-width: 768px) {
  .app-searchfield {
    display: inline-flex;
  }
}

/* Account */
.app-account {
  display: grid;
  flex: 0 0 auto;
  place-items: center;
  width: 30px;
  height: 30px;
  margin-inline-start: 2px;
  border-radius: 50%;
  background: linear-gradient(180deg, #4da3ff, #007aff);
  color: #fff;
  font-size: 11px;
  font-weight: 600;
  transition: transform 0.16s var(--app-ease);
}

.dark .app-account {
  background: linear-gradient(180deg, #2f95ff, #0060df);
}

.app-account:hover {
  transform: scale(1.05);
}

/* Popovers */
.app-pop {
  position: relative;
  flex: 0 0 auto;
}

.app-popover {
  position: absolute;
  top: calc(100% + 8px);
  inset-inline-end: 0;
  z-index: 90;
  padding: 6px;
  border: 1px solid var(--app-hairline);
  border-radius: 12px;
  background: var(--app-material-strong);
  box-shadow:
    0 20px 50px -20px rgba(0, 0, 0, 0.3),
    0 2px 8px rgba(0, 0, 0, 0.06);
  backdrop-filter: saturate(180%) blur(24px);
  -webkit-backdrop-filter: saturate(180%) blur(24px);
}

.app-popover--lang {
  width: 180px;
}

.app-popover--notifications {
  width: min(280px, calc(100vw - 16px));
}

.app-popover--account {
  width: 220px;
}

.app-popover__label {
  padding: 6px 8px 2px;
  font-size: 11px;
  font-weight: 600;
  color: var(--app-tertiary);
}

.app-popover__header {
  padding: 8px 10px;
  border-bottom: 1px solid var(--app-hairline);
  font-size: 13px;
  font-weight: 600;
  color: var(--app-label);
}

.app-popover__item {
  display: flex;
  align-items: center;
  gap: 8px;
  width: 100%;
  height: 30px;
  padding-inline: 8px;
  border-radius: 7px;
  color: var(--app-label);
  font-size: 13px;
  font-weight: 500;
  text-align: start;
  transition:
    background 0.14s var(--app-ease),
    color 0.14s var(--app-ease);
}

.app-popover__item:hover {
  background: var(--app-fill);
}

.app-popover__item--active {
  background: var(--app-accent-tint);
  color: var(--app-accent);
}

.app-popover__item--danger {
  color: var(--app-red);
}

.app-popover__item--danger:hover {
  background: var(--app-red-tint);
  color: var(--app-red);
}

.app-popover__icon {
  display: grid;
  flex: 0 0 auto;
  place-items: center;
  width: 16px;
  height: 16px;
  color: var(--app-secondary);
}

.app-popover__item--danger .app-popover__icon {
  color: var(--app-red);
}

.app-popover__icon svg {
  width: 15px !important;
  height: 15px !important;
  fill: currentColor;
}

.app-popover__text {
  flex: 1 1 auto;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.app-popover__check {
  flex: 0 0 auto;
  color: var(--app-accent);
}

.app-popover__sep {
  height: 1px;
  margin: 4px 6px;
  background: var(--app-hairline);
}

.app-popover__identity {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 6px 8px 8px;
}

.app-popover__identity-copy {
  display: flex;
  flex-direction: column;
  min-width: 0;
}

.app-popover__identity-name {
  overflow: hidden;
  font-size: 13px;
  font-weight: 600;
  color: var(--app-label);
  text-overflow: ellipsis;
  white-space: nowrap;
}

.app-popover__identity-sub {
  overflow: hidden;
  font-size: 11px;
  color: var(--app-secondary);
  text-overflow: ellipsis;
  white-space: nowrap;
}

.app-lang__flag {
  flex: 0 0 auto;
  font-size: 15px;
  line-height: 1;
}

/* Empty state (notifications / search) */
.app-empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
  padding: 20px 16px;
  text-align: center;
}

.app-empty__icon {
  display: grid;
  place-items: center;
  width: 36px;
  height: 36px;
  margin-bottom: 4px;
  border-radius: 50%;
  background: var(--app-accent-tint);
  color: var(--app-accent);
}

.app-empty__icon svg {
  width: 16px !important;
  height: 16px !important;
  fill: currentColor;
}

.app-empty__title {
  font-size: 13px;
  font-weight: 600;
  color: var(--app-label);
}

.app-empty__desc {
  font-size: 11px;
  line-height: 1.45;
  color: var(--app-secondary);
}

.app-empty__link {
  margin-top: 8px;
  font-size: 12px;
  font-weight: 600;
  color: var(--app-accent);
}

/* ═══════════════════════════════════════════════════════════════
   SPOTLIGHT
   ═══════════════════════════════════════════════════════════════ */
.app-spotlight {
  position: fixed;
  inset: 0;
  z-index: 2100;
  display: flex;
  align-items: flex-start;
  justify-content: center;
  padding: 16vh 16px 16px;
  background: rgba(0, 0, 0, 0.18);
  backdrop-filter: blur(10px);
  -webkit-backdrop-filter: blur(10px);
}

.dark .app-spotlight {
  background: rgba(0, 0, 0, 0.5);
}

.app-spotlight__panel {
  display: flex;
  flex-direction: column;
  width: 100%;
  max-width: 620px;
  max-height: 70vh;
  overflow: hidden;
  border: 1px solid var(--app-hairline);
  border-radius: 16px;
  background: var(--app-material-strong);
  box-shadow:
    0 30px 80px -30px rgba(0, 0, 0, 0.5),
    0 2px 8px rgba(0, 0, 0, 0.08);
  backdrop-filter: saturate(180%) blur(30px);
  -webkit-backdrop-filter: saturate(180%) blur(30px);
}

.app-spotlight__field {
  display: flex;
  align-items: center;
  gap: 10px;
  height: 54px;
  padding-inline: 16px;
  border-bottom: 1px solid var(--app-hairline);
}

.app-spotlight__icon {
  width: 18px !important;
  height: 18px !important;
  flex: 0 0 auto;
  fill: currentColor;
  color: var(--app-secondary);
}

.app-spotlight__field input {
  flex: 1 1 auto;
  min-width: 0;
  border: 0;
  outline: none;
  background: transparent;
  color: var(--app-label);
  font-family: inherit;
  font-size: 16px;
  letter-spacing: -0.01em;
}

.app-spotlight__field input::placeholder {
  color: var(--app-tertiary);
}

.app-spotlight__esc {
  flex: 0 0 auto;
  padding: 2px 5px;
  border-radius: 5px;
  background: var(--app-fill);
  font-family: inherit;
  font-size: 10px;
  font-weight: 600;
  color: var(--app-tertiary);
}

.app-spotlight__results {
  flex: 1 1 auto;
  min-height: 0;
  padding: 6px;
  overflow-y: auto;
  scrollbar-width: thin;
  scrollbar-color: var(--app-fill-strong) transparent;
}

.app-spotlight__hint {
  padding: 6px 10px 4px;
  font-size: 11px;
  font-weight: 600;
  color: var(--app-tertiary);
}

.app-spotlight__item {
  display: flex;
  align-items: center;
  gap: 10px;
  width: 100%;
  height: 38px;
  padding-inline: 10px;
  border-radius: 8px;
  text-align: start;
  transition: background 0.12s var(--app-ease);
}

.app-spotlight__item:hover,
.app-spotlight__item.is-active {
  background: var(--app-accent-tint);
}

.app-spotlight__item-icon {
  display: grid;
  flex: 0 0 auto;
  place-items: center;
  width: 22px;
  height: 22px;
  border-radius: 6px;
  background: var(--app-fill);
  color: var(--app-secondary);
}

.app-spotlight__item.is-active .app-spotlight__item-icon {
  background: var(--app-accent);
  color: #fff;
}

.app-spotlight__item-icon svg {
  width: 13px !important;
  height: 13px !important;
  fill: currentColor;
}

.app-spotlight__item-copy {
  display: flex;
  flex: 1 1 auto;
  flex-direction: column;
  min-width: 0;
  line-height: 1.2;
}

.app-spotlight__item-title {
  overflow: hidden;
  font-size: 13px;
  font-weight: 500;
  color: var(--app-label);
  text-overflow: ellipsis;
  white-space: nowrap;
}

.app-spotlight__item-group {
  font-size: 11px;
  color: var(--app-secondary);
}

.app-spotlight__item-arrow {
  flex: 0 0 auto;
  color: var(--app-accent);
  opacity: 0;
  transition: opacity 0.12s var(--app-ease);
}

.app-spotlight__item.is-active .app-spotlight__item-arrow {
  opacity: 1;
}

.app-spotlight__empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
  padding: 28px 16px;
  text-align: center;
}

.app-spotlight__foot {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 14px;
  padding: 10px 14px;
  border-top: 1px solid var(--app-hairline);
  font-size: 11px;
  color: var(--app-secondary);
}

.app-spotlight__hintkey {
  display: inline-flex;
  align-items: center;
  gap: 3px;
}

.app-spotlight__foot kbd {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 18px;
  height: 18px;
  padding-inline: 4px;
  border-radius: 4px;
  background: var(--app-fill);
  font-family: inherit;
  font-size: 10px;
  font-weight: 600;
  color: var(--app-secondary);
}

/* ═══════════════════════════════════════════════════════════════
   CONTENT
   ═══════════════════════════════════════════════════════════════ */
.app-content {
  min-height: calc(100dvh - var(--shell-toolbar-offset) - 16px);
  max-width: var(--shell-max-width);
  margin-inline: auto;
  border: 1px solid var(--app-hairline);
  border-radius: 24px;
  background: var(--shell-workspace);
  scroll-margin-block-start: var(--shell-toolbar-offset);
}

.app-content__inner {
  min-width: 0;
}

/* Keep page controls below the floating shell toolbar. */
.app-content :deep(.asa-toolbar) {
  top: var(--shell-toolbar-offset) !important;
}

/* ═══════════════════════════════════════════════════════════════
   SCRIM + FOCUS
   ═══════════════════════════════════════════════════════════════ */
.app-scrim {
  position: fixed;
  inset: 0;
  z-index: 55;
  background: rgba(0, 0, 0, 0.28);
  opacity: 0;
  visibility: hidden;
  backdrop-filter: blur(4px);
  -webkit-backdrop-filter: blur(4px);
  transition:
    opacity 0.28s var(--app-ease),
    visibility 0.28s;
}

.app-scrim.is-open {
  opacity: 1;
  visibility: visible;
}

@media (min-width: 1024px) {
  .app-scrim {
    display: none;
  }
}

.app-skip:focus-visible,
.app-brand:focus-visible,
.app-sidebar__close:focus-visible,
.app-sidebar__collapse:focus-visible,
.app-nav__group-label:focus-visible,
.app-nav__item:focus-visible,
.app-nav__rail:focus-visible,
.app-user:focus-visible,
.app-user__logout:focus-visible,
.app-iconbtn:focus-visible,
.app-searchfield:focus-visible,
.app-account:focus-visible,
.app-popover__item:focus-visible,
.app-spotlight__item:focus-visible,
.app-empty__link:focus-visible {
  outline: 2px solid var(--app-accent);
  outline-offset: 2px;
}

/* ═══════════════════════════════════════════════════════════════
   TRANSITIONS
   ═══════════════════════════════════════════════════════════════ */
.app-fade-enter-active,
.app-fade-leave-active {
  transition: opacity 0.2s var(--app-ease);
}

.app-fade-enter-from,
.app-fade-leave-to {
  opacity: 0;
}

.app-pop-enter-active,
.app-pop-leave-active {
  transform-origin: top;
  transition:
    opacity 0.16s var(--app-ease),
    transform 0.16s var(--app-ease);
}

.app-pop-enter-from,
.app-pop-leave-to {
  opacity: 0;
  transform: translateY(-4px) scale(0.98);
}

/* ═══════════════════════════════════════════════════════════════
   RESPONSIVE + MOTION
   ═══════════════════════════════════════════════════════════════ */
@media (max-width: 767.98px) {
  .app-spotlight {
    padding: 8vh 12px 12px;
  }

  .app-spotlight__panel {
    max-height: 80vh;
  }
}

@media (max-width: 639.98px) {
  .app-toolbar__title {
    max-width: 46vw;
  }
}

/* Keep the help launcher clear of the LTR sidebar */
@media (min-width: 1024px) {
  :global(html[dir='ltr'] .help-launcher) {
    left: var(--app-sidebar-w, 0px);
    transition: left 0.34s cubic-bezier(0.22, 1, 0.36, 1);
  }
}

/* Hide the floating help launcher while the mobile drawer is open */
:global(body.app-nav-open .help-launcher) {
  opacity: 0;
  pointer-events: none;
}

@supports not ((backdrop-filter: blur(1px)) or (-webkit-backdrop-filter: blur(1px))) {
  .app-sidebar,
  .app-toolbar,
  .app-popover,
  .app-spotlight__panel {
    background: var(--shell-solid);
  }
}

@media (prefers-reduced-transparency: reduce), (prefers-contrast: more) {
  .app-sidebar,
  .app-toolbar,
  .app-popover,
  .app-spotlight__panel {
    background: var(--shell-solid);
    backdrop-filter: none;
    -webkit-backdrop-filter: none;
  }
}

@media (prefers-reduced-motion: reduce) {
  .app-sidebar,
  .app-main,
  .app-boot__bar span,
  .app-fade-enter-active,
  .app-fade-leave-active,
  .app-pop-enter-active,
  .app-pop-leave-active {
    transition: none !important;
    animation: none !important;
  }
}
</style>
