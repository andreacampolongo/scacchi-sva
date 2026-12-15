# S.V.A. — App dell'A.S.D. Scacchi Valle dell'Aniene

App per telefono (PWA) del circolo: **Presenze**, **Didattica**, **Tornei** e area **Admin**.

| Ambiente | Branch | Indirizzo | Database |
|---|---|---|---|
| Produzione | `main` | `https://andreacampolongo.github.io/scacchi-sva/` | progetto Supabase *sva-prod* |
| Test | `test` | `https://andreacampolongo.github.io/scacchi-sva/test/` | progetto Supabase *sva-test* (con dati demo) |

## Documentazione
- [Primo setup (Supabase, GitHub, chiavi)](docs/SETUP.md)
- [Come lavoriamo: branch `test` e `main`](docs/CONTRIBUIRE.md)
- [Gestire utenti e tag](docs/GESTIONE-UTENTI.md)
- [Backup e cancellazione dati](docs/BACKUP.md)
- [Fasi del progetto](docs/ROADMAP.md)

## Avvio in locale
```bash
npm install
cp .env.example .env.local   # inserisci URL e anon key del progetto Supabase di TEST
npm run dev
```

## Comandi
| Comando | Cosa fa |
|---|---|
| `npm run dev` | app in locale su http://localhost:5173 |
| `npm test` | test, compresi quelli dei permessi sul database |
| `npm run typecheck` | controllo dei tipi |
| `npm run seed:demo` | crea utenti e torneo demo nel progetto di **test** |

## Struttura
```
src/features/   una cartella per sezione (presenze, didattica, tornei, admin, …)
src/lib/        supabase, permessi, date
supabase/       migrazioni SQL (schema + permessi RLS), Edge Functions, test RLS
docs/           guide per chi mantiene l'app
```
