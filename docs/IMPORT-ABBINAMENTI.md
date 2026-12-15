# Importare gli abbinamenti

Torneo → **⬆ Importa CSV** (solo admin). Si può caricare un file o incollarne il contenuto; prima di salvare l'app mostra un'**anteprima** con cosa verrà creato o aggiornato.

## Formato CSV
Una riga per partita. Separatore `;` (quello di Excel in italiano), `,` o tabulazione.

| Colonna | Obbligatoria | Esempio | Note |
|---|---|---|---|
| `turno` | sì | `3` | se il turno non esiste viene creato |
| `scacchiera` | sì | `1` | |
| `bianco` | sì | `Rossi Mario` | |
| `nero` | sì | `Bianchi Luca` | vuoto o `BYE` per il riposo |
| `risultato` | no | `1-0` | vuoto = in corso. Validi: `1-0` `0-1` `½-½` `1/2-1/2` `=` `1F-0F` `0F-1F` `0F-0F` |
| `elo_bianco`, `elo_nero` | no | `1850` | usati solo per i giocatori nuovi |

Il modello si scarica dalla pagina di import.

## Come vengono trattati i dati
- **Giocatori:** riconosciuti per nome, senza badare a maiuscole, accenti e ordine nome/cognome. Chi non c'è viene aggiunto al torneo (sezione scelta).
- **Partite:** se la scacchiera esiste già nel turno viene aggiornata, altrimenti creata. Le scacchiere non presenti nel file non vengono toccate: si può caricare lo stesso file più volte durante il torneo (prima con gli abbinamenti, poi con i risultati).
- **PGN:** resta salvato se i giocatori della scacchiera non cambiano; se cambiano, l'anteprima avvisa che verrà rimosso.
- **Errori** (turno o scacchiera non numerici, risultato sconosciuto, scacchiera ripetuta, giocatore due volte nello stesso turno): l'anteprima indica la riga e l'import non parte finché non sono corretti.

## In futuro
Import diretto del file **TRF** esportato da Vega (in attesa di un file di esempio dagli arbitri).
