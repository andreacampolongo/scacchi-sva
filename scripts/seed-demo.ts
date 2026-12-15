// Demo data for the TEST project only. Never run against production.
//   SUPABASE_URL=... SUPABASE_SERVICE_ROLE_KEY=... DEMO_PASSWORD=... npm run seed:demo
import { createClient } from '@supabase/supabase-js'

const url = process.env.SUPABASE_URL
const key = process.env.SUPABASE_SERVICE_ROLE_KEY
const password = process.env.DEMO_PASSWORD
if (!url || !key || !password) {
  console.error('Servono SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY e DEMO_PASSWORD')
  process.exit(1)
}
const db = createClient(url, key, { auth: { persistSession: false } })

type Role = 'admin' | 'associato' | 'torneo' | 'istruttore'
const USERS: { email: string; nome: string; cognome: string; roles: Role[]; corsi?: string[]; insegna?: string[] }[] = [
  { email: 'admin.demo@example.com', nome: 'Admin', cognome: 'Demo', roles: ['admin'] },
  { email: 'daniele.demo@example.com', nome: 'Daniele', cognome: 'Pirozzini', roles: ['admin', 'associato', 'istruttore'], insegna: ['daniele-pirozzini'] },
  { email: 'andrea.demo@example.com', nome: 'Andrea', cognome: 'Campolongo', roles: ['associato', 'torneo'], corsi: ['daniele-pirozzini'] },
  { email: 'giulia.demo@example.com', nome: 'Giulia', cognome: 'Bianchi', roles: ['associato'], corsi: ['mario-rossi'] },
  { email: 'mario.demo@example.com', nome: 'Mario', cognome: 'Rossi', roles: ['associato', 'istruttore'], insegna: ['mario-rossi'] },
  { email: 'luca.demo@example.com', nome: 'Luca', cognome: 'Verdi', roles: ['torneo'] },
]

async function must<T>(p: PromiseLike<{ data: T | null; error: unknown }>): Promise<T> {
  const { data, error } = await p
  if (error) throw error
  return data as T
}

const { data: list } = await db.auth.admin.listUsers({ perPage: 1000 })
const ids: Record<string, string> = {}
for (const u of USERS) {
  const existing = list?.users.find((x) => x.email === u.email)
  if (existing) ids[u.email] = existing.id
  else {
    const { data, error } = await db.auth.admin.createUser({
      email: u.email, password, email_confirm: true, user_metadata: { nome: u.nome, cognome: u.cognome },
    })
    if (error) throw error
    ids[u.email] = data.user.id
  }
  await must(db.from('profiles').update({ consenso_privacy_at: new Date().toISOString(), consenso_versione: 'demo' }).eq('id', ids[u.email]))
  await must(db.from('user_roles').upsert(u.roles.map((role) => ({ user_id: ids[u.email], role }))))
}

const groups = await must(db.from('course_groups').upsert([
  { slug: 'daniele-pirozzini', nome: 'Corso Daniele Pirozzini', link_materiali: 'https://example.com/materiali-daniele' },
  { slug: 'mario-rossi', nome: 'Corso Mario Rossi', link_materiali: 'https://example.com/materiali-mario' },
], { onConflict: 'slug' }).select('id,slug'))
const gid = (slug: string) => groups.find((g) => g.slug === slug)!.id
for (const u of USERS) {
  for (const c of u.corsi ?? []) await must(db.from('group_members').upsert({ user_id: ids[u.email], group_id: gid(c) }))
  for (const c of u.insegna ?? []) await must(db.from('group_instructors').upsert({ user_id: ids[u.email], group_id: gid(c) }))
}

const slots = await must(db.from('time_slots').select('id'))
if (slots.length === 0) {
  await must(db.from('time_slots').insert([
    { nome: 'Pomeriggio', ora_inizio: '15:00', ora_fine: '19:00', ordine: 0 },
    { nome: 'Sera', ora_inizio: '21:00', ora_fine: '24:00', ordine: 1 },
  ]))
}

// demo tournament
const existingT = await must(db.from('tournaments').select('id').eq('nome', 'Torneo Demo di Natale'))
if (existingT.length === 0) {
  const [t] = await must(db.from('tournaments').insert({
    nome: 'Torneo Demo di Natale', luogo: 'Sede S.V.A.', data_inizio: '2026-12-20', data_fine: '2026-12-21',
    cadenza: "60'+30''", num_turni: 5, stato: 'in_corso', pubblico: true,
  }).select('id'))
  const [s] = await must(db.from('tournament_sections').insert({ tournament_id: t.id, nome: 'Open' }).select('id'))
  const names = [
    ['Campolongo Andrea', ids['andrea.demo@example.com'], 1650],
    ['Verdi Luca', ids['luca.demo@example.com'], 1720],
    ['Bianchi Giulia', ids['giulia.demo@example.com'], 1500],
    ['Esterno Paolo', null, 1810],
  ] as const
  const players = await must(db.from('tournament_players').insert(
    names.map(([nome, user_id, elo], i) => ({ tournament_id: t.id, section_id: s.id, nome, user_id, elo, numero_partenza: i + 1 })),
  ).select('id,nome'))
  const pid = (n: string) => players.find((p) => p.nome === n)!.id
  const [r1] = await must(db.from('rounds').insert({ section_id: s.id, numero: 1, stato: 'pubblicato' }).select('id'))
  await must(db.from('games').insert([
    { round_id: r1.id, scacchiera: 1, bianco_id: pid('Esterno Paolo'), nero_id: pid('Bianchi Giulia') },
    { round_id: r1.id, scacchiera: 2, bianco_id: pid('Campolongo Andrea'), nero_id: pid('Verdi Luca') },
  ]))
}

console.log('Dati demo pronti. Utenti:', USERS.map((u) => u.email).join(', '))
