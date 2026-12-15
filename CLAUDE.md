# Project notes for Claude Code

- App for A.S.D. Scacchi Valle dell'Aniene. UI strings in **Italian**; code, comments and docs in English (README/docs for the club in Italian).
- Stack: Vite + React + TypeScript + Tailwind 4, hash routing, PWA. Backend: Supabase (Postgres + RLS, Auth, Storage, Edge Functions in Deno).
- Branches: feature branch -> PR into `test` -> PR `test` -> `main`. Never push directly to `main`.
- Database changes only through new files in `supabase/migrations/` (never edit an applied migration).
- All data access goes through `src/data` (`DataApi`): `supabaseApi` (real) and `demoApi` (localStorage, used when Supabase env vars are missing). Keep demoApi visibility rules in sync with RLS.
- Permissions are enforced by RLS; UI checks in `src/lib/permissions.ts` are cosmetic. Every new table needs RLS + a case in `supabase/tests/rls.test.ts`.
- Scoresheet photos and PGN editing are **admin-only** (club decision, Dec 2026); players can't see the photos.
- Run `npm run typecheck && npm test` before committing.
