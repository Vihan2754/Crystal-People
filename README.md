# Crystal People Lite
Monthly performance reviews with manager and employee roles, AI insights, and an opt-in AI feedback editor for managers. See ARCHITECTURE.md.

## Setup
1. In Supabase, disable public sign-ups and run both files in supabase/migrations in order.
2. Copy .env.example to .env and fill it in.
3. `npm install`, `npm run seed`, `npm run dev` (Node 22.12+). The Vite dev server also serves the AI insights API locally.

## Deploy
Push to GitHub (never commit .env), import into Vercel, add the variables from .env.example, deploy.

## Demo logins (fictional data only)
manager@crystalgroup.com / manager123; employee1@ to employee20@crystalgroup.com / employee123

## Known limitations
No automated tests or query caching yet. Not yet verified against a live Supabase project.
