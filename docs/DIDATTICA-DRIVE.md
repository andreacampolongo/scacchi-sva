# Didattica: cartelle Drive nell'app

Ogni istruttore ha una cartella sul Drive dell'associazione (account **scacchianiene@gmail.com**). Lo studente con il tag dell'istruttore la sfoglia **dentro l'app**, con i colori dell'app, **senza collegarsi a Google**: basta il login dell'app.

| Tag | Cartella |
|---|---|
| `dayamy` | https://drive.google.com/drive/folders/1VmYOHgC3q8H3L8gKw7UnKG50RR0UpWXx |
| `nico` | https://drive.google.com/drive/folders/15cJY9JkxPhKFoiFlxepva5kna4EkPO38 |
| `alastra` | https://drive.google.com/drive/folders/1QucU4-Hx_WKFl3IaGfxpBf4jTZVAuEc0 |

## Come funziona
1. Lo studente apre **Didattica → Apri i materiali**.
2. L'app chiede l'elenco alla funzione server `drive` (Supabase Edge Function), mandando il login dello studente.
3. La funzione controlla nel database che lo studente abbia il tag (o sia l'istruttore, o un admin) e che la cartella richiesta sia **dentro** quella dell'istruttore.
4. Legge Drive con un **account di servizio** Google che ha accesso in sola lettura alle tre cartelle, e restituisce l'elenco o il file. I documenti Google (Documenti, Presentazioni, Fogli) arrivano come PDF.

Lo studente non vede mai l'indirizzo Drive e non ha bisogno di un account Google. Togliere il tag nell'app basta a togliere l'accesso.

In **modalità demo** l'albero è simulato (nomi di esempio) e i file non si aprono.

## Da fare una volta (serve Supabase attivo)
Questi passi li fa un amministratore dell'account scacchianiene@gmail.com: le chiavi non passano mai dall'app né dal repository.

1. Su https://console.cloud.google.com, entrato come scacchianiene@gmail.com, crea un progetto (es. `sva-app`) e abilita la **Google Drive API**.
2. In **IAM e amministrazione → Account di servizio** crea un account di servizio (es. `sva-drive`), senza ruoli. Copia il suo indirizzo (`sva-drive@….iam.gserviceaccount.com`).
3. Nella scheda **Chiavi** dell'account di servizio: **Aggiungi chiave → JSON**. Si scarica un file: è una password, non mandarlo per email e non metterlo nel repository.
4. Su Drive condividi le tre cartelle con l'indirizzo dell'account di servizio come **Visualizzatore** (le sottocartelle seguono).
5. Salva la chiave come segreto della funzione, per ciascun progetto Supabase (test e prod):
   ```
   supabase secrets set --project-ref <ref> GOOGLE_SERVICE_ACCOUNT_JSON="$(cat chiave.json)"
   ```
   poi cancella il file dal computer.
6. In **Admin → Tag istruttori** controlla che ogni tag abbia il link della sua cartella.

La funzione `drive` viene pubblicata da sola dal workflow di deploy insieme alle altre.

## Limiti
- I file vengono aperti in una nuova scheda; i video grandi è meglio caricarli su YouTube (non in elenco) e mettere il link in un documento.
- Se l'istruttore aggiunge file su Drive, compaiono subito nell'app.
