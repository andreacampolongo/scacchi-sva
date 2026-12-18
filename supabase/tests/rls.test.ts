// Runs the real migrations on an in-process Postgres (PGlite) with a minimal stub of
// Supabase's auth/storage schemas, then checks RLS as different users. No Docker needed.
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { PGlite } from '@electric-sql/pglite'
import { beforeAll, describe, expect, it } from 'vitest'

const STUB = `
create role anon nologin; create role authenticated nologin;
create schema auth;
create table auth.users (id uuid primary key, email text, raw_user_meta_data jsonb default '{}');
create function auth.uid() returns uuid language sql stable as
  $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
create schema storage;
create table storage.buckets (id text primary key, name text, public boolean);
create table storage.objects (id uuid primary key default gen_random_uuid(), bucket_id text, name text);
alter table storage.objects enable row level security;
create publication supabase_realtime;
grant usage on schema public, auth, storage to anon, authenticated;
alter default privileges in schema public grant all on tables to anon, authenticated;
alter default privileges in schema public grant all on functions to anon, authenticated;
grant all on storage.objects to authenticated;
`

const U = {
  admin: '00000000-0000-0000-0000-000000000001',
  daniele: '00000000-0000-0000-0000-000000000002',
  andrea: '00000000-0000-0000-0000-000000000003',
  luca: '00000000-0000-0000-0000-000000000004',
  giulia: '00000000-0000-0000-0000-000000000005',
  nuovo: '00000000-0000-0000-0000-000000000006',
}
const G = { daniele: '10000000-0000-0000-0000-000000000001', mario: '10000000-0000-0000-0000-000000000002' }
const T = { pubblico: '20000000-0000-0000-0000-000000000001', privato: '20000000-0000-0000-0000-000000000002', bozza: '20000000-0000-0000-0000-000000000003' }

let db: PGlite

async function as<T = Record<string, unknown>>(user: string, sql: string): Promise<T[]> {
  await db.exec(`reset role; select set_config('request.jwt.claim.sub', '${user}', false); set role authenticated;`)
  try {
    return (await db.query<T>(sql)).rows
  } finally {
    await db.exec('reset role;')
  }
}

beforeAll(async () => {
  db = new PGlite()
  await db.exec(STUB)
  const dir = join(__dirname, '..', 'migrations')
  for (const f of readdirSync(dir).sort()) await db.exec(readFileSync(join(dir, f), 'utf8'))

  await db.exec(`
    insert into auth.users (id, email) values
      ('${U.admin}','admin@x'),('${U.daniele}','daniele@x'),('${U.andrea}','andrea@x'),('${U.luca}','luca@x'),('${U.giulia}','giulia@x'),('${U.nuovo}','nuovo@x');
    update public.profiles set stato = 'attivo' where id <> '${U.nuovo}';
    insert into public.user_roles values
      ('${U.admin}','admin'),('${U.daniele}','istruttore'),('${U.daniele}','associato'),
      ('${U.andrea}','associato'),('${U.andrea}','torneo'),('${U.luca}','torneo'),('${U.giulia}','associato'),('${U.nuovo}','associato');
    insert into public.course_groups (id, slug, nome) values ('${G.daniele}','daniele-pirozzini','Corso Daniele'),('${G.mario}','mario-rossi','Corso Mario');
    insert into public.group_members values ('${U.andrea}','${G.daniele}'),('${U.giulia}','${G.mario}');
    insert into public.group_instructors values ('${U.daniele}','${G.daniele}');
    insert into public.attendances (user_id, giorno) values ('${U.andrea}','2026-12-19'),('${U.giulia}','2026-12-19');
    insert into public.tournaments (id, nome, data_inizio, stato, pubblico) values
      ('${T.pubblico}','Pubblico','2026-12-20','in_corso',true),
      ('${T.privato}','Privato','2026-12-20','in_corso',false),
      ('${T.bozza}','Bozza','2026-12-20','bozza',true);
    insert into public.tournament_players (tournament_id, nome, user_id) values ('${T.privato}','Verdi Luca','${U.luca}');
  `)
})

describe('profili creati dal trigger', () => {
  it('ogni utente auth ha un profilo', async () => {
    const r = await db.query('select count(*)::int as n from public.profiles')
    expect((r.rows[0] as { n: number }).n).toBe(6)
  })
})

describe('iscrizione in attesa di approvazione', () => {
  it('chi è in attesa non ha permessi, anche con un ruolo assegnato', async () => {
    expect(await as(U.nuovo, 'select * from public.tournaments')).toHaveLength(0)
    await expect(as(U.nuovo, `insert into public.attendances (user_id, giorno) values ('${U.nuovo}','2026-12-18')`)).rejects.toThrow()
    const [p] = await as<{ stato: string }>(U.nuovo, 'select stato from public.profiles')
    expect(p.stato).toBe('in_attesa')
  })
  it("non può approvarsi da solo né cambiare il proprio stato", async () => {
    await expect(as(U.nuovo, `select public.set_user_status('${U.nuovo}','attivo')`)).rejects.toThrow(/admin/)
    await expect(as(U.nuovo, `update public.profiles set stato = 'attivo' where id = '${U.nuovo}'`)).rejects.toThrow()
    await expect(as(U.andrea, `select public.set_user_status('${U.nuovo}','attivo')`)).rejects.toThrow(/admin/)
  })
  it("dopo l'approvazione dell'admin vede i tornei pubblici; se rifiutato perde i ruoli", async () => {
    await as(U.admin, `select public.set_user_status('${U.nuovo}','attivo')`)
    expect((await as<{ nome: string }>(U.nuovo, 'select nome from public.tournaments')).map((x) => x.nome)).toEqual(['Pubblico'])
    await as(U.admin, `select public.set_user_status('${U.nuovo}','rifiutato')`)
    expect(await as(U.nuovo, 'select * from public.tournaments')).toHaveLength(0)
    expect(await as(U.admin, `select * from public.user_roles where user_id = '${U.nuovo}'`)).toHaveLength(0)
  })
})

describe('caso Andrea Campolongo (associato + torneo + corso:daniele-pirozzini)', () => {
  it('in Didattica vede solo il corso di Daniele', async () => {
    const r = await as<{ slug: string }>(U.andrea, 'select slug from public.course_groups')
    expect(r.map((x) => x.slug)).toEqual(['daniele-pirozzini'])
  })
  it('vede i tornei pubblici ma non le bozze né i tornei privati altrui', async () => {
    const r = await as<{ nome: string }>(U.andrea, 'select nome from public.tournaments order by nome')
    expect(r.map((x) => x.nome)).toEqual(['Pubblico'])
  })
  it('vede solo le proprie presenze', async () => {
    const r = await as(U.andrea, 'select * from public.attendances')
    expect(r).toHaveLength(1)
  })
  it('può segnare la propria presenza ma non quella di altri', async () => {
    await as(U.andrea, `insert into public.attendances (user_id, giorno) values ('${U.andrea}','2026-12-18')`)
    await expect(as(U.andrea, `insert into public.attendances (user_id, giorno) values ('${U.giulia}','2026-12-18')`)).rejects.toThrow()
  })
  it('non può segnare la presenza in un giorno di chiusura (martedì)', async () => {
    await expect(as(U.andrea, `insert into public.attendances (user_id, giorno) values ('${U.andrea}','2026-12-15')`)).rejects.toThrow(/chiuso/)
  })
  it('non può cambiare i giorni di apertura', async () => {
    const r = await as(U.andrea, `update public.settings set giorni_apertura = '{1,2}' returning id`)
    expect(r).toHaveLength(0)
  })
  it('non può darsi il ruolo admin', async () => {
    await expect(as(U.andrea, `insert into public.user_roles values ('${U.andrea}','admin')`)).rejects.toThrow()
  })
  it('non vede né carica formulari', async () => {
    await expect(as(U.andrea, `insert into storage.objects (bucket_id, name) values ('formulari','x.jpg')`)).rejects.toThrow()
    expect(await as(U.andrea, 'select * from public.scoresheets')).toHaveLength(0)
  })
})

describe('altri ruoli', () => {
  it('solo-torneo vede il torneo privato a cui è iscritto', async () => {
    const r = await as<{ nome: string }>(U.luca, 'select nome from public.tournaments order by nome')
    expect(r.map((x) => x.nome)).toEqual(['Privato', 'Pubblico'])
  })
  it("l'istruttore vede le presenze dei suoi allievi e non degli altri", async () => {
    const r = await as<{ user_id: string }>(U.daniele, `select user_id from public.attendances where giorno = '2026-12-19'`)
    expect(r.map((x) => x.user_id)).toEqual([U.andrea])
  })
  it("l'admin vede tutto e carica formulari", async () => {
    expect(await as(U.admin, 'select * from public.tournaments')).toHaveLength(3)
    await as(U.admin, `insert into storage.objects (bucket_id, name) values ('formulari','x.jpg')`)
  })
  it("l'admin carica i due formulari di una partita ; Andrea non li vede", async () => {
    const [g] = await as<{ id: string }>(U.admin, `
      with s as (insert into public.tournament_sections (tournament_id, nome) values ('${T.pubblico}','Open') returning id),
           r as (insert into public.rounds (section_id, numero, stato) select id, 1, 'pubblicato' from s returning id)
      insert into public.games (round_id, scacchiera) select id, 1 from r returning id`)
    await as(U.admin, `insert into public.scoresheets (game_id, storage_path, lato) values ('${g.id}','a.jpg','bianco'),('${g.id}','b.jpg','nero')`)
    await expect(as(U.admin, `insert into public.scoresheets (game_id, storage_path, lato) values ('${g.id}','c.jpg','nero')`)).rejects.toThrow()
    expect(await as(U.andrea, 'select * from public.games')).toHaveLength(1)
    expect(await as(U.andrea, 'select * from public.scoresheets')).toHaveLength(0)
  })
})
