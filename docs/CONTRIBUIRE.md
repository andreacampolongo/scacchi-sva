# Come lavoriamo

```
feat/xxx ──PR──▶ test ──PR (dopo averlo provato)──▶ main
                  │                                  │
          sito /test/ + DB test              sito ufficiale + DB prod
```

1. Parti sempre da `test` aggiornato:
   ```bash
   git switch test && git pull
   git switch -c feat/nome-modifica
   ```
2. Lavora, poi `npm run typecheck && npm test`.
3. `git push -u origin feat/nome-modifica` e apri una **Pull Request verso `test`**.
4. Quando la CI è verde, fai il merge: la modifica va su `/test/`. Provala dal telefono.
5. Se va bene, apri una PR **da `test` a `main`**: è il rilascio.

Regole:
- Su `main` non si fa mai push diretto.
- Il database si modifica solo aggiungendo un nuovo file in `supabase/migrations/` (mai modificare un file già applicato).
- Ogni nuova tabella ha le sue regole RLS e un test in `supabase/tests/rls.test.ts`.
