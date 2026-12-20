# Check-in del torneo

Sostituisce il foglio **CHECK IN** dell'app AppSheet: ogni iscritto è **In attesa**, **Presente** o **Assente**, con chi l'ha segnato e quando.

## Prima del torneo: gli iscritti
1. Da Vesus, come organizzatori, esportate l'elenco degli iscritti (o aprite il foglio **VESUS** del file SVA-ISCRIZIONI_TORNEO).
2. Nell'app: torneo → **Check-in** → **Importa iscritti (Vesus)**. Caricate il file o incollate le righe copiate dal foglio, **intestazione compresa**.
3. L'anteprima mostra iscritti nuovi, aggiornati e sezioni nuove: la colonna *Tournament* (es. "Open A ≥ 1800 ELO") diventa la sezione. Le iscrizioni *CANCELLED* non vengono aggiunte.
4. Chi ha un account nell'app con lo stesso nome viene collegato da solo.

Si può ricaricare l'elenco aggiornato quante volte serve: il check-in già fatto non si perde. Email e telefoni **non** vengono salvati nell'app.

## Il giorno del torneo
- Il check-in **apre dalle 00:00 del giorno di inizio** (torneo del 19 dicembre: dal 19 alle 00:00). L'admin può anticiparlo o posticiparlo: *Apertura del check-in*.
- Chi è iscritto vede già prima, in Home, il riquadro con giorno e ora di apertura.
- Ogni giocatore con account vede in **Home** e nel torneo il riquadro **Check-in** con **Ci sarò / Non ci sarò**.
- Al banco, l'admin apre la scheda **Check-in**: contatori (presenti, assenti, in attesa), ricerca per nome e tre pulsanti per ogni giocatore. Funziona per tutti, anche per chi non ha l'account.
- Il check-in **si chiude da solo** quando arrivano gli abbinamenti del primo turno (import del file di Vega), oppure con **Chiudi check-in**. Dopo, solo gli admin possono cambiare lo stato.

## Al foglio Google e a Vega
- **Copia per il foglio CHECK IN** copia le righe (Nome, Tournament, Status, Presenza, Modificato il, Modificato da) da incollare nel foglio CHECK IN.
- **⬇ File** scarica le stesse righe con l'intestazione.
- L'arbitro abbina in Vega solo i presenti; poi il file TRF si importa come sempre (vedi [IMPORT-ABBINAMENTI.md](IMPORT-ABBINAMENTI.md)).

La scrittura automatica nel foglio Google richiederebbe uno script sul foglio (Apps Script) o un servizio server collegato a Google: si può aggiungere quando Supabase sarà attivo.
