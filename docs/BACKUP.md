# Backup

- Il piano gratuito Supabase **non** include backup scaricabili. Una volta al mese (e prima di ogni torneo importante):
  ```bash
  npx supabase db dump --project-ref <ref-prod> -f backup-AAAA-MM-GG.sql --data-only
  ```
  e conserva il file in un posto sicuro (non nel repo: contiene dati personali).
- Foto dei formulari: Supabase → Storage → bucket `formulari` → scarica la cartella.
- Lo schema del database è già nel repo (`supabase/migrations`).
