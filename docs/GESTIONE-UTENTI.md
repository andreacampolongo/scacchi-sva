# Utenti, permessi e tag

## Come entra una persona nuova
1. Dalla schermata di accesso apre **"Non sei iscritto? Richiedi l'accesso"** e scrive nome, cognome ed email.
2. Riceve un'email con un link per confermare l'indirizzo. Entrando vede "Iscrizione ricevuta": finché un admin non approva, non vede nessuna sezione (lo garantisce il database, non solo l'app).
3. Un admin apre **Admin → Utenti e permessi → Richieste di iscrizione**, sceglie i ruoli (di solito `associato`) ed eventuali tag istruttore, poi tocca **Approva** (oppure **Rifiuta**).
4. Al primo accesso dopo l'approvazione la persona accetta l'informativa privacy.

Le richieste rifiutate restano in fondo alla pagina e si possono **riconsiderare**. Un account rifiutato perde tutti i ruoli e i tag.

In alternativa un admin può **invitare direttamente** una persona (in fondo alla pagina): l'invitato è già approvato.

## Ruoli
| Ruolo | Cosa vede |
|---|---|
| `admin` | tutto + area Admin, abbinamenti, risultati e PGN |
| `associato` | Presenze, Didattica, Tornei, Database |
| `torneo` | solo Tornei (i suoi + quelli pubblici) |
| `istruttore` | le presenze degli allievi dei tag di cui è istruttore |

I ruoli si cambiano in qualsiasi momento: Admin → Utenti e permessi → tocca la persona.

## Tag istruttore
Un tag (es. `dayamy`) collega **un istruttore** e **la sua cartella sul Drive dell'associazione** (account scacchianiene@gmail.com). Si gestiscono in **Admin → Tag istruttori**:
- crea il tag (es. `dayamy`, titolo "Didattica di Dayamy");
- scegli l'istruttore;
- incolla il link della cartella Drive.

Gli istruttori di oggi sono tre: `dayamy`, `nico`, `alastra`.

Chi ha il tag `dayamy` vede in **Didattica** l'albero delle cartelle di Dayamy e i suoi avvisi, e apre i file **senza accedere a Google**: l'app li legge per lui con l'account di servizio del circolo (vedi [DIDATTICA-DRIVE.md](DIDATTICA-DRIVE.md)). Dayamy vede le presenze di chi ha il suo tag.

Per dare o togliere i materiali a uno studente basta il tag nell'app: non serve condividere la cartella con la sua email.

## Altro
- **Accesso:** link via email (consigliato) oppure password.
- **Minori di 14 anni:** si iscrive o si invita l'email del genitore.
- **Cancellare un utente e i suoi dati:** Admin → Utenti e permessi → apri la persona → *Cancella utente e dati*. Nei tornei resta solo il nome in classifica.
