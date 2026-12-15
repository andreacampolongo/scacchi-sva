# Fasi

| Fase | Contenuto | Stato |
|---|---|---|
| 0 | Repo, branch, CI/CD, login, ruoli e permessi (RLS), tutte le sezioni, privacy, modalità demo | ✅ (Supabase da collegare) |
| 1 | Tornei: gestione admin, turni, abbinamenti manuali, risultati, classifica, turno live, "la mia partita", PGN (admin) con validazione e notazione italiana, export | ✅ (provato in demo) |
| 2 | Formulari: foto → PGN con Claude (solo admin), scacchiera di correzione | ⏳ serve Supabase (la chiave API va tenuta su un server). Già disponibile il ripiego manuale "Istruzioni per Claude" |
| 3 | Import abbinamenti: CSV ✅, TRF da Vega ⏳ (serve un file di esempio). Vesus escluso: i termini d'uso vietano l'import automatico | 🟡 |
| 4 | Presenze e Didattica complete | ⏳ |
| 5 | APK Android, notifiche | ⏳ |

## Fase 2 — trascrizione formulari
- Solo gli **admin** caricano le foto; i giocatori non le vedono.
- La foto va in un bucket privato; una Edge Function la invia all'API di Claude con la chiave del club (mai nel telefono).
- Le mosse tornano in JSON con il grado di confidenza; l'app le valida con chess.js e l'admin corregge sulla scacchiera.
- Modello: Claude Sonnet 5.5. Stima: circa 0,04–0,07 $ a formulario, 500 formulari ≈ 20–35 $ a torneo (≈ metà con la Batch API).
- Ripiego gratuito: pulsante "Copia istruzioni per Claude" per trascrivere a mano con il proprio abbonamento e incollare il PGN.
