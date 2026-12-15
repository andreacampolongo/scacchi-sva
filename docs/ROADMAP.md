# Fasi

| Fase | Contenuto | Stato |
|---|---|---|
| 0 | Repo, branch, CI/CD, login, ruoli e permessi (RLS), tutte le sezioni, privacy, modalità demo | ✅ (Supabase da collegare) |
| 1 | Tornei: gestione admin, turni, abbinamenti manuali, risultati, classifica, turno live, "la mia partita", PGN (admin) con validazione e notazione italiana, export | ✅ (provato in demo) |
| 2 | Formulari: foto delle due copie (bianco e nero), solo admin ✅. Come ricavare il PGN dalle foto (a mano o in automatico) è **da decidere** | 🟡 |
| 3 | Import abbinamenti: file TRF di Vega ✅ (da provare con un file vero degli arbitri), CSV ✅. Vesus escluso: i termini d'uso vietano l'import automatico | ✅ |
| 4 | Presenze (aperto venerdì e sabato ✅, giorni modificabili dagli admin) e Didattica complete | 🟡 |
| 5 | APK Android, notifiche | ⏳ |

## Fase 2 — formulari
- Solo gli **admin** caricano le foto (copia del Bianco e copia del Nero); i giocatori non le vedono.
- Le foto vanno nello Storage privato di Supabase (in demo restano nel browser).
- Il PGN per ora si inserisce a mano nell'editor, con validazione delle mosse.
- **Da decidere:** se e come ricavare il PGN in automatico dalle foto. Lo spazio nell'app è pronto, nessun servizio esterno è collegato.
