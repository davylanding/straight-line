# Straight Line

An AI-powered daily planner for students, built as a mobile-style web app.
Type things the way you'd say them ("MIS 325 Mon Wed 10-11:15", "essay draft due Friday"), check the preview, tap **Add**.

**Stack:** Next.js (App Router, TypeScript, Tailwind) · Supabase (auth + database) · Claude API (natural-language parsing) · Vercel (hosting)

## Features

- **Today** (home screen): today's classes, the Today to-do list with progress, and "Coming up" reminders.
- **Calendar**: week strip plus a day timeline of color-coded time blocks. Weekly classes are typed once and repeat until an end date.
- **All to-dos**: the master list, grouped by Overdue / Today / Tomorrow / This week / Later / No due date. "Do today" pulls any item onto Today.
- **2-day reminders**: two days before a to-do is due, it shows up on Today with **Snooze till tomorrow**, **Do today** and **Done**. On the due date it lands on the Today list automatically.
- **Rollover**: unfinished Today items carry over to the next day.
- **Categories:** Class (blue), Study (purple), Work (amber), Personal (green). The AI picks one, and you can change it in the preview.
- Email + password login (no email confirmation). Each user only sees their own data (Row Level Security).

## Setup

### 1. Supabase
1. Create a project at [supabase.com](https://supabase.com).
2. **SQL Editor → New query**: paste all of [`supabase/schema.sql`](supabase/schema.sql) and click **Run**.
3. **Authentication → Sign In / Providers → Email**: turn **off** "Confirm email" and save.
4. **Project Settings → API** (or the **Connect** button): copy the **Project URL** and the **anon / publishable key**.

### 2. Claude API key
Create a key at [console.anthropic.com](https://console.anthropic.com) → API Keys. Each parse costs a fraction of a cent.

### 3. Run locally
Fill in `.env.local` (copy from `.env.example`):

```
NEXT_PUBLIC_SUPABASE_URL=...
NEXT_PUBLIC_SUPABASE_ANON_KEY=...
ANTHROPIC_API_KEY=...
```

```bash
npm install
npm run dev
```

Open http://localhost:3000.

### 4. GitHub
Create an empty repository on GitHub, then:

```bash
git remote add origin https://github.com/davylanding/straight-line.git
git push -u origin master
```

### 5. Vercel
1. [vercel.com/new](https://vercel.com/new) → import the GitHub repo (framework: Next.js, root: this folder).
2. Under **Environment Variables**, add the same three variables as `.env.local`.
3. Deploy. Every push to `master` redeploys automatically.

## Project layout

```
src/app/page.tsx            Main app (renders the Planner)
src/app/login/page.tsx      Log in / sign up
src/app/api/parse/route.ts  Claude: text -> event or to-do draft (server only)
src/proxy.ts                Keeps the Supabase session fresh, redirects signed-out users
src/components/             Planner, TodayView, CalendarView, TodosView, SmartInput, PreviewCard, TodoRow, Footer
src/lib/dates.ts            Date helpers + Today / reminder / repeat rules
supabase/schema.sql         Tables + Row Level Security
```

Made for MIS325.
