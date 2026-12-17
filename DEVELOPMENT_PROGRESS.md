# Development Progress — Daily Schedule Tracker

Last Updated: 2026-12-17

## Completed Phases

- **Phase 1 — Project Setup**: Initialized Git, Vite + React 19, React Router, Lucide React, dark productivity UI theme (`src/styles/`), `Sidebar`, `Header`, and all 6 routes (`Login`, `Dashboard`, `Planner`, `DailyReview`, `History`, `Settings`).
- **Phase 2 — Supabase Schema & Client Setup (Local Artifacts Complete)**:
  - Created `src/lib/supabaseClient.js` and `.env.example`.
  - Authored `supabase/migrations/20261217000001_initial_schema.sql` (`schedules`, `tasks`, `settings`, indexes, `updated_at` triggers, ownership sync trigger, `REVOKE DELETE`, RLS owner-only policies, and `prevent_task_deletion` trigger).
  - Authored `supabase/migrations/20261217000002_rpc_and_retention.sql` (`mark_past_pending_tasks_missed` and `cleanup_expired_history`).
- **Phase 3 — Task Management**: Built `scheduleService.js`, `taskService.js`, `useTasks.js`, `TaskForm.jsx`, `TaskCard.jsx`, and `Planner.jsx` with `Asia/Kolkata` date boundaries and strict no-delete enforcement.
- **Phase 4 — Daily Review**: Built `DailyReview.jsx` with pending task review, batch mark-missed, review completion indicator, and daily summary metrics.
- **Phase 5 — Contribution Heatmap**: Built `heatmapHelpers.js`, `ContributionHeatmap.jsx`, and `HeatmapTooltip.jsx` displaying 30 real calendar days, intensity levels, Less-to-More legend, and detailed tooltips.
- **Phase 6 — History**: Built `historyService.js` and `History.jsx` with 30-day date navigation, daily summaries, weekly summaries, and controlled retention cleanup.
- **Phase 7 — Backup and Restore**: Built `backupHelpers.js` and Backup/Restore controls in `Settings.jsx` with strict JSON validation, duplicate prevention, and confirmation modal.
- **Phase 8 — Testing & Build Verification**:
  - Created Vitest suites in `tests/` (`dateHelpers.test.js`, `progressAndHeatmap.test.js`, `backupAndConstraints.test.js`).
  - Verified all 14 tests pass and `vite build` succeeds cleanly.

## Pending External Setup

- Connecting to a live Supabase project (either creating a new project or restoring an existing project, applying the two SQL migrations, and populating `.env` with `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY`).
- Running live authenticated browser E2E verification against the connected Supabase project.

## Files Created

- `package.json`, `vite.config.js`, `index.html`, `.gitignore`, `.env.example`, `README.md`, `DEVELOPMENT_PROGRESS.md`
- `public/assets/logo.svg`
- `supabase/migrations/20261217000001_initial_schema.sql`
- `supabase/migrations/20261217000002_rpc_and_retention.sql`
- `src/main.jsx`, `src/App.jsx`
- `src/lib/supabaseClient.js`
- `src/hooks/useAuth.js`, `src/hooks/useTasks.js`
- `src/services/scheduleService.js`, `src/services/taskService.js`, `src/services/historyService.js`, `src/services/settingsService.js`
- `src/utils/dateHelpers.js`, `src/utils/progressHelpers.js`, `src/utils/heatmapHelpers.js`, `src/utils/backupHelpers.js`
- `src/components/Sidebar.jsx`, `src/components/Header.jsx`, `src/components/ProgressCard.jsx`, `src/components/TaskCard.jsx`, `src/components/TaskForm.jsx`, `src/components/EmptyState.jsx`, `src/components/ContributionHeatmap.jsx`, `src/components/HeatmapTooltip.jsx`
- `src/pages/Login.jsx`, `src/pages/Dashboard.jsx`, `src/pages/Planner.jsx`, `src/pages/DailyReview.jsx`, `src/pages/History.jsx`, `src/pages/Settings.jsx`
- `src/styles/global.css`, `src/styles/dashboard.css`, `src/styles/components.css`
- `tests/dateHelpers.test.js`, `tests/progressAndHeatmap.test.js`, `tests/backupAndConstraints.test.js`

## Known Issues

- None in frontend code or unit tests; live Supabase database connection awaits project selection and `.env` configuration.
