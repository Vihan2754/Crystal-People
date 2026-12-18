# Crystal People Lite: architecture

## Shape
React + Vite + TS SPA on Vercel. The browser talks to Supabase with the anon key, and RLS is the authorization boundary.
Vercel functions (`api/ai-insights.ts` and `api/improve-feedback.ts`) hold the Gemini and service-role keys.

UI -> hooks (TanStack Query) -> services -> Supabase
AI page -> /api/ai-insights (Bearer token) -> Supabase + Gemini
Review form -> /api/improve-feedback (manager Bearer token) -> role check + Gemini

## Data
user_profiles 1:N performance_reviews (as employee and as manager), 1:N ai_performance_insights.
The database normalizes the month, computes overall_score and enforces one review per employee per month.

## Auth
Supabase Auth with seeded accounts. Role comes from user_profiles, never from user-editable metadata.
Route guards are for UX only. Disable public sign-ups in Supabase.

## AI
Cached until a review changes. Trend is computed in code, not guessed by the model. Output is schema-validated.
Only months, scores and comments are sent, with the employee's name redacted.
Manager feedback refinement is opt-in. It sends only the manager's feedback text, returns a draft for review, and does not change the form until the manager accepts it.

## Challenges
- Silent overwrites: create uses insert (never upsert); edit filters on id + updated_at after a confirm dialog.
- "This month": use one timezone (Asia/Kolkata assumed).
- Gemini free tier: rate limits, and Google may use content to improve its products. Use only fictional data there; use the paid tier for real reviews.
- Feedback refinement sends its text to Google AI only after the manager clicks the button; the manager must review the draft before applying it.
- Redaction is partial: comments may name other people.

## Roadmap
1. Database, RLS, seed, AI endpoint (drafted, not yet run)
2. Vite setup, login, protected routes
3. Manager dashboard, directory, review create/edit, history
4. Employee dashboard, charts, timeline, AI page
5. Responsive polish, Vitest/RLS tests, README, deployment
