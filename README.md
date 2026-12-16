# Stashcap — Creator Resource Platform

Stashcap collects the techniques, tools, and resources shared on Instagram and organises them by **series** and by **day**. Built with **React + Vite + TypeScript + React Router**, **Node.js + Express (MVC)**, and **Supabase** (PostgreSQL, Auth, Storage).

## 1. Setup

1. **Supabase Schema**:
   Run [`supabase/migrations/001_initial_schema.sql`](supabase/migrations/001_initial_schema.sql) in the Supabase SQL Editor to create all tables (`profiles`, `categories`, `series`, `resources`, `media`, `featured`, `settings`, `hero_settings`, `events`), RLS policies, storage buckets (`media`, `downloads`), and sample seed data.

2. **Environment Variables**:
   Copy `.env.example` to `.env` and fill in your Supabase keys and first-admin credentials:
   ```env
   SUPABASE_URL=...
   SUPABASE_SERVICE_ROLE_KEY=...
   VITE_SUPABASE_URL=...
   VITE_SUPABASE_ANON_KEY=...
   ADMIN_EMAIL=you@example.com
   ADMIN_PASSWORD=YourStrongPassword!
   ADMIN_NAME=Likith
   ```
   Disable public sign-ups in **Supabase Dashboard → Authentication → Providers → Email**.

3. **Create the First Admin**:
   ```bash
   npm install
   npm run seed:admin
   ```

4. **Place Videos & Images**:
   - **Hero Videos & Poster:** Place inside `client/src/assets/videos/`:
     - `hero-desktop.mp4` (and optional `hero-desktop.webm`)
     - `hero-mobile.mp4` (and optional `hero-mobile.webm`)
     - `hero-poster.jpg` (loading & reduced-motion / data-saver fallback)
   - **Creator Portrait:** Place `creator.png` (or `.webp` / `.jpg`) inside `client/src/assets/`.
   *(You can also override hero video/poster URLs at any time from `/admin/hero`.)*

## 2. Run Locally

```bash
npm run api   # Express MVC API on http://localhost:3001
npm run dev   # Vite frontend on http://localhost:5173
```

## 3. Verify & Build

```bash
npm run typecheck
npm test
npm run build
npm start     # Production server serving dist/ + /api
```

## 4. Assumptions
- `server/` uses TypeScript (`.ts`) executed with `tsx` for full type-safety while keeping the exact MVC layout (`config/`, `routes/`, `controllers/`, `services/`, `models/`, `middleware/`, `utils/`, `app.ts`, `server.ts`).
- The `/work` and `/work/:slug` routes are designed and styled as placeholders for future scraped jobs/internships and direct company hiring—no dummy job listings are included.
- If local video/portrait files are not yet placed in `client/src/assets/`, the UI falls back cleanly without breaking the Vite build.
