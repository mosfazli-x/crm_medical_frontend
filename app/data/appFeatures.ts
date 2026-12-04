/**
 * Central feature catalogue for the clinic app shell.
 *
 * This is the single source of truth for what the installed PWA surfaces:
 * the desktop rail, the mobile bottom bar, the "More" tray and (soon) the home
 * tiles and manifests are all derived from here.
 *
 * To bring a feature into the PWA:
 *   1. ship its `/app/<feature>` page,
 *   2. point `path` at that route and set `pwa: 'ready'`,
 *   3. optionally set `primary: true` to pin it into the bottom bar.
 *
 * Features with `pwa: 'next' | 'later'` are registered ahead of time so the
 * roadmap lives next to the code; their `path` is still the desktop route.
 * See `docs/pwa-roadmap.md` for the phased plan.
 */

export type AppAudience = 'staff' | 'patient'

export type PwaStatus = 'ready' | 'next' | 'later'

export type FeatureCategory =
  | 'core'
  | 'records'
  | 'schedule'
  | 'finance'
  | 'communication'
  | 'admin'
  | 'patient'

export type FeatureTint = 'green' | 'indigo' | 'amber' | 'rose'

export interface AppFeature {
  id: string
  /** Destination while `ready` (`/app/...`); the desktop route otherwise. */
  path: string
  label: string
  description?: string
  icon: string
  category: FeatureCategory
  audience: AppAudience[]
  pwa: PwaStatus
  /** Pinned into the bottom bar; everything else lives in the "More" tray. */
  primary?: boolean
  /** Granular permission required to see it (see backend permissions.ts). */
  permission?: string
  /** Roles allowed when there is no granular permission to check. */
  roles?: string[]
  tint?: FeatureTint
}

/** Persian labels for the "More" tray groups. */
export const CATEGORY_LABELS: Record<FeatureCategory, string> = {
  core: 'خانه',
  records: 'پرونده و بالینی',
  schedule: 'نوبت و برنامه',
  finance: 'مالی و عملیات',
  communication: 'ارتباطات',
  admin: 'مدیریت',
  patient: 'بیمار',
}

export const APP_FEATURES: AppFeature[] = [
  // ── core ──────────────────────────────────────────────────────────────
  {
    id: 'home',
    path: '/app',
    label: 'خانه',
    icon: 'lucide:home',
    category: 'core',
    audience: ['staff', 'patient'],
    pwa: 'ready',
    primary: true,
    tint: 'green',
  },

  // ── records ───────────────────────────────────────────────────────────
  {
    id: 'patients',
    path: '/app/patients',
    label: 'بیماران',
    description: 'جستجو و مشاهدهٔ پرونده بیماران',
    icon: 'lucide:users',
    category: 'records',
    audience: ['staff'],
    pwa: 'ready',
    primary: true,
    permission: 'patients.view',
    tint: 'green',
  },
  {
    id: 'patient-record',
    path: '/patients',
    label: 'پرونده کامل بیمار',
    description: 'سوابق پزشکی، باروری، بارداری، غربالگری، آزمایش و نسخه',
    icon: 'lucide:folder-open',
    category: 'records',
    audience: ['staff'],
    pwa: 'later',
    permission: 'patients.view',
    tint: 'green',
  },
  {
    id: 'lab-results',
    path: '/app/lab-results',
    label: 'نتایج آزمایش',
    icon: 'lucide:test-tube',
    category: 'records',
    audience: ['staff'],
    pwa: 'ready',
    permission: 'patients.clinical',
    tint: 'indigo',
  },
  {
    id: 'prescriptions',
    path: '/app/prescriptions',
    label: 'نسخه‌ها',
    icon: 'lucide:pill',
    category: 'records',
    audience: ['staff'],
    pwa: 'ready',
    permission: 'patients.clinical',
    tint: 'green',
  },
  {
    id: 'clinical-tools',
    path: '/app/clinical-tools',
    label: 'ابزارهای بالینی',
    description: 'PCOS، یائسگی، بیشاپ و ریسک سرطان سینه',
    icon: 'lucide:stethoscope',
    category: 'records',
    audience: ['staff'],
    // Temporarily hidden from the PWA menu; re-enable with pwa: 'ready'.
    pwa: 'later',
    roles: ['admin_doctor', 'doctor'],
    tint: 'indigo',
  },
  {
    id: 'screening',
    path: '/app/screening',
    label: 'غربالگری',
    description: 'برنامه‌ها و نتایج غربالگری',
    icon: 'lucide:shield-check',
    category: 'records',
    audience: ['staff'],
    // Temporarily hidden from the PWA menu; re-enable with pwa: 'ready'.
    pwa: 'later',
    permission: 'patients.clinical',
    tint: 'amber',
  },
  {
    id: 'document-intelligence',
    path: '/app/document-intelligence',
    label: 'کد اسناد',
    description: 'اسکن و استخراج اطلاعات از اسناد و تصاویر پزشکی',
    icon: 'lucide:scan-line',
    category: 'records',
    audience: ['staff'],
    pwa: 'ready',
    permission: 'documentIntelligence.view',
    tint: 'rose',
  },
  {
    id: 'vitals',
    path: '/app/vitals',
    label: 'علائم حیاتی',
    description: 'ثبت فشار خون، ضربان، دما، وزن و شاخص توده بدنی',
    icon: 'lucide:activity',
    category: 'records',
    audience: ['staff'],
    pwa: 'ready',
    permission: 'patients.clinical',
    tint: 'rose',
  },
  {
    id: 'clinical-records',
    path: '/app/clinical-records',
    label: 'پرونده بالینی',
    description: 'تشخیص‌های ICD-10 و طرح درمان',
    icon: 'lucide:clipboard-plus',
    category: 'records',
    audience: ['staff'],
    pwa: 'ready',
    permission: 'patients.clinical',
    tint: 'indigo',
  },

  // ── schedule ──────────────────────────────────────────────────────────
  {
    id: 'schedule',
    path: '/app/schedule',
    label: 'برنامه کاری',
    description: 'وظایف و برنامهٔ روزانهٔ کلینیک',
    icon: 'lucide:calendar-days',
    category: 'schedule',
    audience: ['staff'],
    pwa: 'ready',
    permission: 'tasks.view',
    tint: 'rose',
  },
  {
    id: 'appointments',
    path: '/app/appointments',
    label: 'نوبت‌دهی',
    description: 'مدیریت و مدیریت نوبت‌های روز',
    icon: 'lucide:calendar-check',
    category: 'schedule',
    audience: ['staff'],
    pwa: 'ready',
    roles: ['admin_doctor', 'doctor'],
    tint: 'indigo',
  },
  {
    id: 'reception',
    path: '/app/reception',
    label: 'پذیرش و صف',
    description: 'پذیرش بیمار، شماره نوبت و صف انتظار',
    icon: 'lucide:list-ordered',
    category: 'schedule',
    audience: ['staff'],
    pwa: 'ready',
    permission: 'reception.view',
    tint: 'green',
  },
  {
    id: 'calendar',
    path: '/app/calendar',
    label: 'تقویم',
    description: 'نمای ویزیت‌های روز',
    icon: 'lucide:calendar',
    category: 'schedule',
    audience: ['staff'],
    pwa: 'ready',
    roles: ['admin_doctor', 'doctor'],
    tint: 'indigo',
  },
  {
    id: 'scheduling',
    path: '/scheduling',
    label: 'برنامه‌ریزی نوبت',
    icon: 'lucide:calendar-clock',
    category: 'schedule',
    audience: ['staff'],
    pwa: 'later',
    tint: 'indigo',
  },
  {
    id: 'follow-ups',
    path: '/app/follow-ups',
    label: 'پیگیری‌ها',
    description: 'یادآوری نوبت‌های بعدی بیماران',
    icon: 'lucide:phone-call',
    category: 'schedule',
    audience: ['staff'],
    pwa: 'ready',
    roles: ['admin_doctor', 'doctor'],
    tint: 'amber',
  },

  // ── finance ──────────────────────────────────────────────────────────
  {
    id: 'finance',
    path: '/app/finance',
    label: 'مالی',
    description: 'درآمد، هزینه و وضعیت صندوق',
    icon: 'lucide:wallet',
    category: 'finance',
    audience: ['staff'],
    pwa: 'ready',
    primary: true,
    tint: 'amber',
  },
  {
    id: 'daily-reports',
    path: '/app/daily-reports',
    label: 'گزارش روزانه',
    description: 'کاربرگ پرداخت‌های روزانه',
    icon: 'lucide:clipboard-list',
    category: 'finance',
    audience: ['staff'],
    pwa: 'ready',
    permission: 'dailyReports.view',
    tint: 'green',
  },
  {
    id: 'billing',
    path: '/app/billing',
    label: 'صورتحساب',
    description: 'ثبت و مدیریت صورتحساب بیماران',
    icon: 'lucide:receipt',
    category: 'finance',
    audience: ['staff'],
    pwa: 'ready',
    roles: ['admin_doctor', 'doctor'],
    tint: 'green',
  },
  {
    id: 'invoices',
    path: '/app/invoices',
    label: 'فاکتورها',
    description: 'صدور فاکتور، پرداخت، اعتبارنامه و بازگشت وجه',
    icon: 'lucide:file-text',
    category: 'finance',
    audience: ['staff'],
    pwa: 'ready',
    permission: 'invoicing.view',
    tint: 'green',
  },
  {
    id: 'insurance',
    path: '/app/insurance',
    label: 'بیمه',
    description: 'بیمه‌گران، طرح‌ها، خسارت و مطالبات',
    icon: 'lucide:shield-check',
    category: 'finance',
    audience: ['staff'],
    pwa: 'ready',
    permission: 'insurance.view',
    tint: 'indigo',
  },
  {
    id: 'procurement',
    path: '/app/procurement',
    label: 'خرید و تأمین',
    description: 'تأمین‌کنندگان، سفارش خرید، رسید کالا و انقضا',
    icon: 'lucide:truck',
    category: 'finance',
    audience: ['staff'],
    pwa: 'ready',
    permission: 'procurement.view',
    tint: 'amber',
  },
  {
    id: 'accounting',
    path: '/app/accounting',
    label: 'حسابداری',
    description: 'حساب‌ها، روزنامه و گزارش‌های مالی',
    icon: 'lucide:calculator',
    category: 'finance',
    audience: ['staff'],
    pwa: 'ready',
    roles: ['admin_doctor', 'doctor'],
    tint: 'amber',
  },
  {
    id: 'inventory',
    path: '/app/inventory',
    label: 'انبار',
    description: 'محصولات، گردش انبار و مصرف بیمار',
    icon: 'lucide:package',
    category: 'finance',
    audience: ['staff'],
    pwa: 'ready',
    roles: ['admin_doctor', 'doctor', 'pharmacy'],
    tint: 'indigo',
  },
  {
    id: 'consumables',
    path: '/app/consumables',
    label: 'مصرفی‌ها',
    description: 'هزینهٔ ماهانهٔ اقلام مصرفی',
    icon: 'lucide:box',
    category: 'finance',
    audience: ['staff'],
    pwa: 'ready',
    roles: ['admin_doctor', 'doctor'],
    tint: 'amber',
  },

  // ── communication ────────────────────────────────────────────────────
  {
    id: 'messaging',
    path: '/app/messaging',
    label: 'پیام‌ها',
    description: 'پیام‌رسان داخلی کادر درمان و بیماران',
    icon: 'lucide:message-circle',
    category: 'communication',
    audience: ['staff'],
    pwa: 'ready',
    tint: 'indigo',
  },
  {
    id: 'sms-broadcasts',
    path: '/app/sms-broadcasts',
    label: 'پیامک گروهی',
    description: 'کمپین‌های پیامکی زمان‌بندی‌شده',
    icon: 'lucide:send',
    category: 'communication',
    audience: ['staff'],
    pwa: 'ready',
    roles: ['admin_doctor', 'doctor'],
    tint: 'amber',
  },
  {
    id: 'support',
    path: '/app/support',
    label: 'پشتیبانی هوشمند',
    description: 'پرسش و پاسخ با دستیار هوشمند کلینیک',
    icon: 'lucide:life-buoy',
    category: 'communication',
    audience: ['staff'],
    pwa: 'ready',
    tint: 'green',
  },

  // ── admin ────────────────────────────────────────────────────────────
  {
    id: 'attendance',
    path: '/app/attendance',
    label: 'حضور و غیاب',
    description: 'ثبت ورود و خروج و گزارش حضور',
    icon: 'lucide:clock',
    category: 'admin',
    audience: ['staff'],
    pwa: 'ready',
    primary: true,
    tint: 'indigo',
  },
  {
    id: 'dashboard',
    path: '/dashboard',
    label: 'داشبورد',
    icon: 'lucide:layout-dashboard',
    category: 'admin',
    audience: ['staff'],
    pwa: 'later',
    tint: 'green',
  },
  {
    id: 'users',
    path: '/app/users',
    label: 'کاربران',
    description: 'تایید، رد و مدیریت کاربران',
    icon: 'lucide:user-cog',
    category: 'admin',
    audience: ['staff'],
    pwa: 'ready',
    roles: ['admin_doctor'],
    tint: 'indigo',
  },
  {
    id: 'staff',
    path: '/app/staff',
    label: 'کارکنان',
    description: 'مدیریت کادر کلینیک',
    icon: 'lucide:users-round',
    category: 'admin',
    audience: ['staff'],
    pwa: 'ready',
    roles: ['admin_doctor'],
    tint: 'indigo',
  },
  {
    id: 'settings',
    path: '/app/settings',
    label: 'تنظیمات',
    description: 'پیکربندی پیامک، اعلان‌ها و پیگیری',
    icon: 'lucide:settings',
    category: 'admin',
    audience: ['staff'],
    pwa: 'ready',
    roles: ['admin_doctor'],
    tint: 'amber',
  },
  {
    id: 'visit-types',
    path: '/app/visit-types',
    label: 'انواع ویزیت',
    description: 'مدیریت انواع نوبت و قیمت‌ها',
    icon: 'lucide:list',
    category: 'admin',
    audience: ['staff'],
    pwa: 'ready',
    roles: ['admin_doctor', 'doctor'],
    tint: 'amber',
  },
  {
    id: 'lead-sources',
    path: '/app/lead-sources',
    label: 'منابع سرنخ',
    description: 'منابع جذب بیمار',
    icon: 'lucide:funnel',
    category: 'admin',
    audience: ['staff'],
    // Temporarily hidden from the PWA menu; re-enable with pwa: 'ready'.
    pwa: 'later',
    roles: ['admin_doctor', 'doctor'],
    tint: 'indigo',
  },
  {
    id: 'my-profile',
    path: '/my-profile',
    label: 'پروفایل من',
    icon: 'lucide:user-round',
    category: 'admin',
    audience: ['staff', 'patient'],
    pwa: 'later',
    tint: 'green',
  },

  // ── patient ──────────────────────────────────────────────────────────
  {
    id: 'patient-profile',
    path: '/app/patient/profile',
    label: 'پروفایل',
    icon: 'lucide:user-round',
    category: 'patient',
    audience: ['patient'],
    pwa: 'ready',
    primary: true,
    tint: 'green',
  },
  {
    id: 'patient-appointments',
    path: '/app/patient/appointments',
    label: 'نوبت‌های من',
    icon: 'lucide:calendar-check',
    category: 'patient',
    audience: ['patient'],
    pwa: 'ready',
    primary: true,
    tint: 'indigo',
  },
  {
    id: 'patient-messaging',
    path: '/app/patient/messaging',
    label: 'پیام‌ها',
    icon: 'lucide:message-circle',
    category: 'patient',
    audience: ['patient'],
    pwa: 'ready',
    primary: true,
    tint: 'indigo',
  },
  {
    id: 'booking',
    path: '/booking',
    label: 'رزرو نوبت',
    icon: 'lucide:calendar-plus',
    category: 'patient',
    audience: ['patient'],
    pwa: 'ready',
    tint: 'green',
  },
]
