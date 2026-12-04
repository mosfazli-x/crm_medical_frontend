# PWA Feature Roadmap

This document categorizes the clinic platform's features and tracks the order in
which they are brought into the installed PWA (`/app` shell). It is the working
plan referenced by `app/data/appFeatures.ts`, which is the single source of
truth for app-shell navigation, home tiles and manifest shortcuts.

Legend: `ready` = shipped in the `/app` shell · `next` = next up · `later` =
planned. A feature is "added to the PWA" by shipping its `/app` page, setting
`pwa: 'ready'` in the registry, and (optionally) marking it `primary`.

## Already in the PWA

- Install/manifest/shortcuts and bespoke install dialog
- Offline-first engine (local queue + snapshot replay) for attendance & worksheet
- App shell: mobile rail + bottom nav, splash, theme, role label
- Pages: home, patients (+detail/edit + full record tabs), attendance,
  finance/cashbook, daily-report worksheet, schedule/tasks, appointments
  (doctor/admin), messaging (inbox/reader/compose/reply/delete), follow-ups,
  calendar (read-only), lab-results, prescriptions, clinical-tools, screening,
  document-intelligence (scan/upload, queue, review/confirm), billing, inventory,
  consumables, accounting, sms-broadcasts, visit-types, lead-sources, users,
  settings, staff, support, patient (home/appointments/messaging/profile)

> The Telegram mini app (`/tg/*`, `layouts/tg.vue`) is a separate shell and is
> **not** part of the PWA.

## Feature categories

### 1. Public / acquisition
- Landing + variants (`/`, `/landing`, `index2-6`), About, Blog, Booking
  (`/booking`, `/booking/[doctorId]`). Desktop only; `/booking` is a PWA shortcut.

### 2. Auth & account
- Login / Register / Forgot / Reset. Desktop only.
- My profile, My sessions. Desktop only.

### 3. Patient-facing care (patient role)
- Role-aware `/app` home (welcome, unread messages, upcoming appointments) — **ready**
- Appointments list — **ready**
- Messaging with doctors (inbox/sent, reader, compose, reply, delete) — **ready**
- Profile view/edit (phone, address, insurance) — **ready**
- Booking (`/booking`) — **ready**
- Patients are steered into `/app` like staff; the shell adapts by audience.

### 4. Clinical records (staff)
- Patients list/detail — **ready**
- Full patient record (tabs: overview, medical, visits, labs, obstetric, files) — **ready**
- Lab results (patient-scoped, read + documents) — **ready**
- Prescriptions (patient-scoped, read) — **ready**
- Clinical tools (PCOS, menopause, Bishop, breast-cancer risk) — **ready** (hidden from menu for now)
- Screening (schedules + results, create result/schedule) — **ready** (hidden from menu for now)
- Document intelligence (overview, per-patient docs, scan/upload, queue, confirm) — **ready**

### 5. Scheduling
- Schedule / tasks — **ready**
- Appointments — **ready** (doctor/admin)
- Calendar, Scheduling (booking admin), Follow-ups — next/later

### 6. Finance & operations
- Finance / Cashbook, daily-report worksheet — **ready**
- Billing (records, create, status) — **ready**
- Inventory (products, stock movements, patient usage) — **ready**
- Consumables (monthly expense report) — **ready**
- Accounting (accounts, journal + detail, period reports/trial balance) — **ready**
- Full daily-report form — covered by the PWA worksheet (tab=sheet)
- Finance SMS ingest — device-side setup, no PWA screen needed

### 7. Communication
- Messaging (inbox/sent, reader, compose, reply, delete) — **ready**
- SMS broadcasts (list, create, toggle, run, delete) — **ready**
- FAQ / AI support (in-app assistant chat) — **ready**

### 8. Admin & HR
- Attendance — **ready**
- Visit types (CRUD) — **ready**
- Lead sources (CRUD) — **ready** (hidden from menu for now)
- Users (list, approve/reject/status, create) — **ready**
- Settings (SMS switch/stats, follow-up window, notification toggles) — **ready**
- Staff (list, detail, activate/deactivate, delete) — **ready**
- Personnel, Dashboard — later

### 9. Platform / PWA infra
- Done. Extend the `NetworkOnly` workbox rule (`nuxt.config.ts`) to any new PHI
  feature and add shortcuts as features graduate.

## Phased rollout

- [x] **Phase A — Foundation**: categorized feature registry; nav and home
      tiles derived from it; scalable bottom nav (primary + "More" tray);
      role-aware entry so patients are not dropped into the staff shell.
- [x] **Phase B — High daily value**: Appointments ✅, Messaging ✅,
      Calendar (read-only) ✅, Follow-ups ✅.
- [x] **Phase C — Clinical**: Lab results ✅ (read + docs), Prescriptions ✅
      (read), patient-record tabs ✅ (already in `/app/patients/[id]`),
      Clinical tools ✅, Screening ✅.
- [x] **Phase D — Capture**: Document intelligence (camera/file capture →
      queue extraction → review/confirm via the reused extraction dialog).
- [x] **Phase E — Finance/ops**: Billing ✅, Inventory ✅, Consumables ✅,
      Accounting ✅; full daily-report form served by the worksheet; Finance
      SMS ingest is device-side.
- [x] **Phase F — Comms/admin**: SMS broadcasts ✅, Visit types ✅,
      Lead sources ✅, Users ✅, Settings ✅, Staff ✅, FAQ/AI ✅.
- [x] **Phase G — Patient app**: role-aware home, appointments, messaging,
      profile, booking; standalone redirect + shell are now audience-aware.

## Per-feature checklist (Phase B+)

When starting a feature: create the `/app/<feature>` page under
`app/pages/app/`, reuse `useClientReady` + `usePermissions` guards, set the
registry entry to `pwa: 'ready'`, and run typecheck.
