# Primo setup

Servono: un account GitHub, un account Supabase (gratuito), Node.js 24+.

## 1. Due progetti Supabase
1. Vai su https://supabase.com → *New project*. Creane due: **sva-test** e **sva-prod** (regione: *Central EU (Frankfurt)*). Annota la password del database.
2. Per ciascuno, in *Project Settings → API* copia: **Project URL**, **anon public key**, **Project ref** (la parte iniziale dell'URL).
3. In *Authentication → Sign In / Providers*: lascia attivo *Email* e lascia **attivo** "Allow new users to sign up": chi si iscrive resta in attesa finché un admin non lo approva (Admin → Utenti e permessi).
4. In *Authentication → URL Configuration* aggiungi agli *Redirect URLs*:
   - test: `https://andreacampolongo.github.io/scacchi-sva/test/`
   - prod: `https://andreacampolongo.github.io/scacchi-sva/`
   - entrambi: `http://localhost:5173`
5. Crea un *Access token* personale: https://supabase.com/dashboard/account/tokens

## 2. GitHub
Nel repo: *Settings → Environments* → crea **test** e **production**. In ognuno inserisci:

| Tipo | Nome | Valore |
|---|---|---|
| Variable | `VITE_SUPABASE_URL` | Project URL |
| Variable | `VITE_SUPABASE_ANON_KEY` | anon public key |
| Variable | `SUPABASE_PROJECT_REF` | Project ref |
| Secret | `SUPABASE_ACCESS_TOKEN` | token del punto 1.5 |
| Secret | `SUPABASE_DB_PASSWORD` | password del database |

Poi *Settings → Pages* → Source: *Deploy from a branch* → `gh-pages` / root.

Da quel momento ogni push su `test` o `main` applica le migrazioni al database giusto e pubblica l'app.

## 3. Primo admin
1. Supabase (prod) → *Authentication → Users → Invite user* con la tua email.
2. *SQL Editor*:
   ```sql
   insert into public.user_roles (user_id, role)
   select id, 'admin' from auth.users where email = 'TUA-EMAIL';
   update public.profiles set stato = 'attivo', stato_at = now() where email = 'TUA-EMAIL';
   ```
3. Da qui in poi gli altri si iscrivono dall'app e li approvi in Admin → Utenti e permessi (oppure li inviti da lì).

## 4. Dati demo (solo progetto di test)
```bash
SUPABASE_URL=https://xxxx.supabase.co SUPABASE_SERVICE_ROLE_KEY=... DEMO_PASSWORD=sceglila npm run seed:demo
```
La *service_role key* (Project Settings → API) dà accesso a tutto: non va mai nel codice, nel repo o nell'app.

## 5. Formulari (Fase 2)
Chiave API Anthropic: https://console.anthropic.com → *API Keys*. Imposta un limite di spesa mensile in *Billing*. Poi:
```bash
npx supabase secrets set ANTHROPIC_API_KEY=... --project-ref <ref>
```

> Piano gratuito Supabase: il progetto va in pausa dopo 7 giorni senza utilizzo; si riattiva dal pannello.
