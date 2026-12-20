# S.V.A. — App dell'A.S.D. Scacchi Valle dell'Aniene

App per telefono (PWA) del circolo: **Presenze**, **Didattica**, **Tornei** (con check-in), **Database** partite e area **Admin**.

| Ambiente | Branch | Indirizzo | Database |
|---|---|---|---|
| Produzione | `main` | `https://andreacampolongo.github.io/scacchi-sva/` | progetto Supabase *sva-prod* |
| Test | `test` | `https://andreacampolongo.github.io/scacchi-sva/test/` | progetto Supabase *sva-test* (con dati demo) |

## Modalità demo

Per vedere l'app con gli occhi di tutti i ruoli insieme, apri **Vedi tutti i ruoli affiancati** dalla schermata di accesso (indirizzo `#/ruoli`).
Finché Supabase non è configurato l'app parte in **modalità demo**: si sceglie con quale utente entrare (admin, Daniele, Andrea, gli istruttori Dayamy, Nico e Alastra, …) e i dati di esempio restano solo nel browser di chi la usa. Utile per mostrarla al direttivo e per sviluppare. "Ripristina dati demo" nella schermata iniziale riporta tutto allo stato iniziale.

## Documentazione
- [Primo setup (Supabase, GitHub, chiavi)](docs/SETUP.md)
- [Come lavoriamo: branch `test` e `main`](docs/CONTRIBUIRE.md)
- [Gestire utenti e tag](docs/GESTIONE-UTENTI.md)
- [Importare gli abbinamenti (Vega / CSV)](docs/IMPORT-ABBINAMENTI.md)
- [Check-in del torneo](docs/CHECK-IN.md)
- [Didattica: cartelle Drive nell'app](docs/DIDATTICA-DRIVE.md)
- [Database partite](docs/DATABASE.md)
- [Backup e cancellazione dati](docs/BACKUP.md)
- [Fasi del progetto](docs/ROADMAP.md)

## Avvio in locale
```bash
npm install
# (facoltativo) cp .env.example .env.local con URL e anon key di Supabase TEST; senza, parte la demo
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
