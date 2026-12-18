# Project notes for Claude Code

- App for A.S.D. Scacchi Valle dell'Aniene. UI strings in **Italian**; code, comments and docs in English (README/docs for the club in Italian).
- Stack: Vite + React + TypeScript + Tailwind 4, hash routing, PWA. Backend: Supabase (Postgres + RLS, Auth, Storage, Edge Functions in Deno).
- Branches: feature branch -> PR into `test` -> PR `test` -> `main`. Never push directly to `main`.
- Database changes only through new files in `supabase/migrations/` (never edit an applied migration).
- All data access goes through `src/data` (`DataApi`): `supabaseApi` (real) and `demoApi` (localStorage, used when Supabase env vars are missing). Keep demoApi visibility rules in sync with RLS.
- Permissions are enforced by RLS; UI checks in `src/lib/permissions.ts` are cosmetic. Every new table needs RLS + a case in `supabase/tests/rls.test.ts`.
- PGN editing is **admin-only**. Scoresheet photo upload was removed from the app (club decision, Dec 2026); the `scoresheets` table and `formulari` bucket from earlier migrations are unused.
- Run `npm run typecheck && npm test` before committing.
- Look: club palette from the logo (ink #1c1a17, gold #c39a5f, cream #f7f2e9) as Tailwind theme tokens in `src/index.css` (brand, accent, gold-dark, cream, sand). Use those tokens and `src/components/Icons.tsx`, not raw colours or emoji. `src/components/Logo.tsx` is a redrawn SVG of the logo: swap in the official vector file when the club provides it.
