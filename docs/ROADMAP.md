# Fasi

| Fase | Contenuto | Stato |
|---|---|---|
| 0 | Repo, branch, CI/CD, login, ruoli e permessi (RLS), tutte le sezioni, privacy, modalità demo | ✅ (Supabase da collegare) |
| 1 | Tornei: gestione admin, turni, abbinamenti manuali, risultati, classifica, turno live, "la mia partita", PGN (admin) con validazione e notazione italiana, export | ✅ (provato in demo) |
| 2 | Formulari: caricamento delle foto **tolto** su decisione del club (dic. 2026). Il PGN si inserisce a mano dagli admin | — |
| 3 | Import abbinamenti: file TRF di Vega ✅ (da provare con un file vero degli arbitri), CSV ✅. Vesus escluso: i termini d'uso vietano l'import automatico | ✅ |
| 4 | Presenze (aperto venerdì e sabato ✅, giorni modificabili dagli admin) e Didattica complete | 🟡 |
| 5 | APK Android, notifiche | ⏳ |

## Fase 2 — formulari
- Il caricamento delle foto dei formulari è stato tolto dall'app (dicembre 2026).
- Il PGN si inserisce o si corregge a mano dagli admin, con validazione delle mosse.
- Nel database restano la tabella `scoresheets` e lo spazio `formulari` creati in precedenza: non sono usati.
