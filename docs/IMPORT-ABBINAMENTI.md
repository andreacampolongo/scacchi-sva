# Importare gli abbinamenti

Torneo → **Importa abbinamenti** (solo admin). Si può caricare un file o incollarne il contenuto; prima di salvare l'app mostra un'**anteprima** con cosa verrà creato o aggiornato.

## File di Vega (consigliato)
L'arbitro, dopo aver pubblicato gli abbinamenti, esporta da Vega il **TRF** (FIDE Tournament Report File) e lo passa a un admin, che lo carica nell'app.

Dal file l'app ricava, turno per turno, chi gioca contro chi, con che colore e con che risultato (vuoto se la partita non è ancora finita), più Elo, ID FIDE e numero di partenza dei giocatori.

- **Account:** i giocatori con lo stesso nome di un socio vengono collegati al suo account, così vede "La tua partita: turno 3, scacchiera 1, col nero contro …". L'anteprima mostra chi viene collegato. Gli omonimi non vengono collegati.
- **Scacchiere:** il TRF non contiene il numero di scacchiera. L'app lo calcola con la regola usuale: prima la coppia col punteggio più alto, poi quella con la somma dei punti più alta, poi quella col numero di partenza migliore. Nei casi particolari può differire dal tabellone dell'arbitro: confrontalo.
- **Ricarica a ogni turno:** si può caricare il file aggiornato dopo ogni turno; le partite già presenti vengono aggiornate.
- Il file può essere in UTF-8 o nella codifica di Windows: le lettere accentate vengono lette in entrambi i casi.

## Formato CSV (alternativa)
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

## Da verificare
Provato con un file vero esportato da **Vega 12.1.19** (TRF 2026, 37 giocatori, 7 turni): punti e posizioni in classifica coincidono con quelli di Vega.

Dal file l'app prende anche:
- **numero di turni** e **cadenza** (la cadenza solo se nel torneo è vuota);
- **punteggio** del torneo: per esempio 3 punti la vittoria, 1 la patta, 3 il BYE in alcuni blitz. La classifica dell'app usa questi punti. Si può impostare anche a mano in *Modifica torneo*;
- **posizione finale calcolata da Vega**, cioè con gli spareggi (Buchholz ecc.): a parità di punti la classifica dell'app segue quell'ordine. Ricaricando il file dopo ogni turno l'ordine resta aggiornato.

## File .vegz
Il file `.vegz` è il file di lavoro di Vega: non è un formato pubblico e i suoi contenuti sono codificati, quindi l'app non lo può leggere. All'arbitro chiediamo, oltre al `.vegz`, l'export **TRF** dello stesso torneo (in Vega: menu di esportazione del report FIDE), da mettere nella stessa cartella del Drive dell'associazione. L'admin carica il TRF in *Tornei → torneo → Importa abbinamenti*.
