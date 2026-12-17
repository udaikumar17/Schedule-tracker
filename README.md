# Daily Schedule Tracker

**Plan. Execute. Improve.**

A personal, distraction-free dark-themed daily accountability and schedule tracking application built with React, Vite, and Supabase PostgreSQL.

## Features

- **Dashboard**: Real-time daily summary cards (`Total`, `Completed`, `Pending`, `Missed`), today's task list with inline editing and completion controls, and a **30-day GitHub-style contribution heatmap** with hover tooltips and a Less-to-More legend.
- **Daily Planner**: Plan tomorrow's (or today's/future) tasks with required titles and optional descriptions in creation order. Yesterday's tasks never copy automatically.
- **Daily Review**: End-of-day accountability workflow to review pending tasks, mark outcomes (`COMPLETED` / `MISSED`), and generate the final daily summary. Past-date pending tasks automatically transition to `MISSED` when the calendar date changes in `Asia/Kolkata` (IST).
- **30-Day History**: Browse previous 30 calendar days of schedules, daily summaries, weekly summaries, and controlled 30-day retention cleanup.
- **Strict No-Delete Enforcement**: Tasks cannot be deleted through the UI, service layer, or database permissions (`REVOKE DELETE`, RLS without `DELETE` policy, and a `BEFORE DELETE` trigger).
- **Backup & Restore**: Export schedules, tasks, and settings to a versioned JSON file and safely restore validated backups without deleting or duplicating existing records.
- **Single-User Security**: Authenticated access via Supabase Auth with strict owner-only Row Level Security (`auth.uid() = user_id`) on every table.

## Tech Stack

- **Frontend**: React 19, Vite 6, React Router 7, Lucide React, Custom CSS
- **Database & Auth**: Supabase PostgreSQL + `@supabase/supabase-js`
- **Timezone**: Consistent `Asia/Kolkata` (IST) day boundaries
- **Testing**: Vitest

## Folder Structure

```text
daily-schedule-tracker/
├── public/assets/
├── src/
│   ├── components/
│   ├── hooks/
│   ├── lib/
│   ├── pages/
│   ├── services/
│   ├── styles/
│   ├── utils/
│   ├── App.jsx
│   └── main.jsx
├── supabase/migrations/
│   ├── 20261217000001_initial_schema.sql
│   └── 20261217000002_rpc_and_retention.sql
├── tests/
├── .env.example
├── index.html
├── package.json
└── vite.config.js
```

## Supabase Setup

1. Create or open a Supabase project.
2. Open the **SQL Editor** in your Supabase Dashboard and run the migrations in order:
   - `supabase/migrations/20261217000001_initial_schema.sql`
   - `supabase/migrations/20261217000002_rpc_and_retention.sql`
3. In **Authentication -> Providers -> Email**, ensure Email Auth is enabled. After creating your personal owner account via the app's **Create Owner Account** tab, disable **Allow new users to sign up** in Supabase Auth settings so access stays locked to your single private account.
4. Copy your project URL and publishable key from **Settings -> API Keys**.

## Environment Variables

Create a `.env` file in the project root based on `.env.example`:

```env
VITE_SUPABASE_URL=https://your-project-ref.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=sb_publishable_...
```

> Never commit `.env` or expose any `service_role` / `sb_secret_` key in frontend code.

## Running Locally

```bash
# Install dependencies
npm install

# Run unit & invariant tests
npm test

# Start development server
npm run dev

# Build production bundle
npm run build
```

Then open `http://localhost:5173` in your browser.
