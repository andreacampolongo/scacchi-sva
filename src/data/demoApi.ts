// Browser-only backend for demos: data lives in localStorage, the user is picked from a list.
// Visibility rules mirror the RLS policies in supabase/migrations (keep them in sync).
import { fromIso, isoDay } from '../lib/dates'
import { isAdmin, hasRole, type Access } from '../lib/permissions'
import type { DataApi } from './api'
import { demoSeed, type DemoDb } from './demoSeed'
import { DEFAULT_OPEN_DAYS, isOpenDay } from '../lib/openDays'
import { isApproved, type Group, type Me } from './types'
import { demoDriveList } from './demoDrive'
import { matchGames } from '../features/database/pgnDb'
import { checkinState } from '../features/tornei/checkin'
import { visibleGroups } from '../lib/permissions'

const DB_KEY = 'sva-demo-db-v4' // v4: Andrea registered to an upcoming tournament (check-in not open yet)
const USER_KEY = 'sva-demo-user'
const EVENT = 'sva-demo-change'
const NOT_ALLOWED = 'Operazione non consentita.'

let cache: DemoDb | null = null
function db(): DemoDb {
  if (cache) return cache
  const raw = localStorage.getItem(DB_KEY)
  cache = raw ? (JSON.parse(raw) as DemoDb) : demoSeed(isoDay(new Date()))
  return cache
}
function commit() {
  localStorage.setItem(DB_KEY, JSON.stringify(db()))
  window.dispatchEvent(new Event(EVENT))
}
const newId = () => crypto.randomUUID()
const delay = <T>(v: T) => Promise.resolve(v)

/** A frame opened with ?demo_user=<id> always acts as that user (used by the role comparison page). */
export const PINNED_USER = new URLSearchParams(location.search).get('demo_user')
function meId() { return PINNED_USER ?? localStorage.getItem(USER_KEY) }

// Other tabs/frames changed the demo data: drop the cache and refresh this one.
window.addEventListener('storage', (e) => {
  if (e.key === DB_KEY || e.key === null) { cache = null; window.dispatchEvent(new Event(EVENT)) }
})
function access(userId: string | null): Access {
  const d = db()
  const user = d.users.find((x) => x.id === userId)
  if (!user || !isApproved(user)) return { roles: [], memberOf: [], teaches: [] }
  const slug = (gid: string) => d.groups.find((g) => g.id === gid)?.slug
  return {
    roles: user.roles,
    memberOf: d.members.filter((m) => m.user_id === userId).map((m) => slug(m.group_id)!).filter(Boolean),
    teaches: d.instructors.filter((m) => m.user_id === userId).map((m) => slug(m.group_id)!).filter(Boolean),
  }
}
const admin = () => isAdmin(access(meId()))
const teachesUser = (target: string) => {
  const d = db()
  const mine = d.instructors.filter((i) => i.user_id === meId()).map((i) => i.group_id)
  return d.members.some((m) => m.user_id === target && mine.includes(m.group_id))
}
function canViewTournament(tid: string) {
  const d = db()
  const a = access(meId())
  const t = d.tournaments.find((x) => x.id === tid)
  if (!t) return false
  if (isAdmin(a)) return true
  if (t.stato === 'bozza' || !(hasRole(a, 'associato') || hasRole(a, 'torneo'))) return false
  return t.pubblico || d.players.some((p) => p.tournament_id === tid && p.user_id === meId())
}
const toGroup = (g: DemoDb['groups'][number]): Group => ({
  ...g, instructorIds: db().instructors.filter((i) => i.group_id === g.id).map((i) => i.user_id),
})
/** Generic upsert for tables keyed by `id`. */
function upsert<T extends { id: string }>(list: T[], row: Omit<T, 'id'> & { id?: string }): T {
  if (row.id) {
    const i = list.findIndex((x) => x.id === row.id)
    if (i >= 0) { list[i] = { ...list[i], ...row } as T; return list[i] }
  }
  const created = { ...row, id: row.id ?? newId() } as T
  list.push(created)
  return created
}
const guardAdmin = (fn: () => void): Promise<string | null> => {
  if (!admin()) return delay(NOT_ALLOWED)
  fn()
  commit()
  return delay(null)
}

export const demoApi: DataApi = {
  mode: 'demo',

  async current(): Promise<Me | null> {
    const user = db().users.find((x) => x.id === meId())
    if (!user) return null
    const { roles: _roles, ...profile } = user
    return { profile, access: access(user.id) }
  },
  onAuthChange(cb) {
    window.addEventListener(EVENT, cb)
    return () => window.removeEventListener(EVENT, cb)
  },
  signInWithLink: async () => 'In modalità demo scegli un utente dall\'elenco.',
  signInWithPassword: async () => 'In modalità demo scegli un utente dall\'elenco.',
  async requestSignup({ nome, cognome, email }) {
    const d = db()
    if (d.users.some((x) => x.email?.toLowerCase() === email.toLowerCase())) return 'Questa email è già iscritta.'
    const id = newId()
    d.users.push({ id, email, nome, cognome, roles: [], stato: 'in_attesa', created_at: new Date().toISOString(), consenso_privacy_at: null })
    commit()
    if (!PINNED_USER) localStorage.setItem(USER_KEY, id)
    window.dispatchEvent(new Event(EVENT))
    return null
  },
  async signOut() { localStorage.removeItem(USER_KEY); window.dispatchEvent(new Event(EVENT)) },
  async acceptPrivacy() {
    const u = db().users.find((x) => x.id === meId())
    if (u) { u.consenso_privacy_at = new Date().toISOString(); commit() }
  },
  demoAccounts() {
    return db().users.map((x) => ({
      id: x.id,
      label: `${x.nome} ${x.cognome}`,
      descr: isApproved(x)
        ? [...x.roles, ...access(x.id).memberOf.map((s) => `tag ${s}`)].join(', ')
        : x.stato === 'rifiutato' ? 'iscrizione rifiutata' : 'iscrizione in attesa di approvazione',
    }))
  },
  async demoSignIn(id) { localStorage.setItem(USER_KEY, id); window.dispatchEvent(new Event(EVENT)) },
  demoReset() { localStorage.removeItem(DB_KEY); cache = null; window.dispatchEvent(new Event(EVENT)) },

  // presenze
  listSlots: async (all) => db().slots.filter((s) => all || s.attivo).sort((a, b) => a.ordine - b.ordine),
  myAttendances: async (from, to) => db().attendances.filter((a) => a.user_id === meId() && a.giorno >= from && a.giorno <= to),
  async markPresent(giorno, slot_id, nota) {
    const a = access(meId())
    if (!(hasRole(a, 'associato') || hasRole(a, 'istruttore') || isAdmin(a))) return NOT_ALLOWED
    const d = db()
    if (!isOpenDay(fromIso(giorno), d.giorni_apertura ?? DEFAULT_OPEN_DAYS)) return 'Il circolo è chiuso in questo giorno.'
    if (d.attendances.some((x) => x.user_id === meId() && x.giorno === giorno && x.slot_id === slot_id)) return null
    d.attendances.push({ id: newId(), user_id: meId()!, giorno, slot_id, nota: nota || null })
    commit()
    return null
  },
  getOpenDays: async () => db().giorni_apertura ?? DEFAULT_OPEN_DAYS,
  async setOpenDays(days) {
    if (!admin()) return NOT_ALLOWED
    if (!days.length) return 'Scegli almeno un giorno.'
    db().giorni_apertura = [...days].sort()
    commit()
    return null
  },
  async cancelPresence(id) {
    const d = db()
    const a = d.attendances.find((x) => x.id === id)
    if (!a || (a.user_id !== meId() && !admin())) return NOT_ALLOWED
    d.attendances = d.attendances.filter((x) => x.id !== id)
    commit()
    return null
  },
  async attendancesForDay(giorno) {
    const d = db()
    return d.attendances
      .filter((a) => a.giorno === giorno && (a.user_id === meId() || admin() || teachesUser(a.user_id)))
      .map((a) => {
        const u = d.users.find((x) => x.id === a.user_id)
        return { ...a, nome: u?.nome ?? '', cognome: u?.cognome ?? '' }
      })
  },

  // didattica
  async myGroups() {
    const a = access(meId())
    return db().groups.filter((g) => g.attivo && (isAdmin(a) || a.memberOf.includes(g.slug) || a.teaches.includes(g.slug))).map(toGroup)
  },
  async groupPosts() {
    const visible = new Set((await demoApi.myGroups()).map((g) => g.id))
    return db().posts.filter((p) => visible.has(p.group_id))
  },

  // admin
  async listUsers() {
    if (!admin()) return []
    const d = db()
    return d.users.map((x) => ({ ...x, groupIds: d.members.filter((m) => m.user_id === x.id).map((m) => m.group_id) }))
  },
  setRole: (userId, role, on) => guardAdmin(() => {
    const u = db().users.find((x) => x.id === userId)!
    u.roles = on ? [...new Set([...u.roles, role])] : u.roles.filter((r) => r !== role)
  }),
  setUserStatus: (userId, stato) => guardAdmin(() => {
    const d = db()
    const user = d.users.find((x) => x.id === userId)!
    user.stato = stato
    if (stato === 'rifiutato') {
      user.roles = []
      d.members = d.members.filter((m) => m.user_id !== userId)
      d.instructors = d.instructors.filter((m) => m.user_id !== userId)
    }
  }),
  setGroupMember: (user_id, group_id, on) => guardAdmin(() => {
    const d = db()
    d.members = d.members.filter((m) => !(m.user_id === user_id && m.group_id === group_id))
    if (on) d.members.push({ user_id, group_id })
  }),
  inviteUser: ({ email, nome, cognome, roles, groupIds }) => guardAdmin(() => {
    const id = newId()
    db().users.push({ id, email, nome, cognome, roles, stato: 'attivo', created_at: new Date().toISOString(), consenso_privacy_at: null })
    groupIds.forEach((group_id) => db().members.push({ user_id: id, group_id }))
  }),
  deleteUser: (userId) => guardAdmin(() => {
    const d = db()
    d.users = d.users.filter((x) => x.id !== userId)
    d.members = d.members.filter((x) => x.user_id !== userId)
    d.instructors = d.instructors.filter((x) => x.user_id !== userId)
    d.attendances = d.attendances.filter((x) => x.user_id !== userId)
    d.players.forEach((p) => { if (p.user_id === userId) p.user_id = null })
  }),
  listGroups: async () => (admin() ? db().groups.map(toGroup) : []),
  createGroup: (nome, slug) => db().groups.some((g) => g.slug === slug) ? Promise.resolve('Esiste già un tag con questo nome.') : guardAdmin(() => { db().groups.push({ id: newId(), nome, slug, link_materiali: null, attivo: true }) }),
  updateGroupLink: (id, link) => guardAdmin(() => { db().groups.find((g) => g.id === id)!.link_materiali = link }),
  setInstructor: (group_id, user_id) => guardAdmin(() => {
    const d = db()
    d.instructors = d.instructors.filter((i) => i.group_id !== group_id)
    if (user_id) d.instructors.push({ group_id, user_id })
  }),
  addSlot: (s) => guardAdmin(() => { db().slots.push({ ...s, id: newId(), attivo: true }) }),
  setSlotActive: (id, attivo) => guardAdmin(() => { db().slots.find((s) => s.id === id)!.attivo = attivo }),

  // tornei
  listTournaments: async () =>
    db().tournaments.filter((t) => canViewTournament(t.id)).sort((a, b) => b.data_inizio.localeCompare(a.data_inizio)),
  async getTournament(id) {
    if (!canViewTournament(id)) return null
    const d = db()
    const tournament = d.tournaments.find((t) => t.id === id)!
    const sections = d.sections.filter((s) => s.tournament_id === id).sort((a, b) => a.ordine - b.ordine)
    const sIds = new Set(sections.map((s) => s.id))
    const rounds = d.rounds.filter((r) => sIds.has(r.section_id) && (r.stato !== 'bozza' || admin())).sort((a, b) => a.numero - b.numero)
    const rIds = new Set(rounds.map((r) => r.id))
    return {
      tournament,
      sections,
      players: d.players.filter((p) => p.tournament_id === id).sort((a, b) => (a.numero_partenza ?? 999) - (b.numero_partenza ?? 999)),
      rounds,
      games: d.games.filter((g) => rIds.has(g.round_id)).sort((a, b) => a.scacchiera - b.scacchiera),
    }
  },
  async saveTournament(t) {
    if (!admin()) return { error: NOT_ALLOWED }
    const row = upsert(db().tournaments, t)
    commit()
    return { id: row.id, error: null }
  },
  deleteTournament: (id) => guardAdmin(() => {
    const d = db()
    const sIds = d.sections.filter((s) => s.tournament_id === id).map((s) => s.id)
    const rIds = d.rounds.filter((r) => sIds.includes(r.section_id)).map((r) => r.id)
    d.games = d.games.filter((g) => !rIds.includes(g.round_id))
    d.rounds = d.rounds.filter((r) => !rIds.includes(r.id))
    d.sections = d.sections.filter((s) => s.tournament_id !== id)
    d.players = d.players.filter((p) => p.tournament_id !== id)
    d.tournaments = d.tournaments.filter((t) => t.id !== id)
  }),
  saveSection: (s) => guardAdmin(() => { upsert(db().sections, s) }),
  deleteSection: (id) => guardAdmin(() => {
    const d = db()
    const rIds = d.rounds.filter((r) => r.section_id === id).map((r) => r.id)
    d.games = d.games.filter((g) => !rIds.includes(g.round_id))
    d.rounds = d.rounds.filter((r) => r.section_id !== id)
    d.players.forEach((p) => { if (p.section_id === id) p.section_id = null })
    d.sections = d.sections.filter((s) => s.id !== id)
  }),
  savePlayer: (p) => guardAdmin(() => { upsert(db().players, p) }),
  deletePlayer: (id) => guardAdmin(() => {
    const d = db()
    d.players = d.players.filter((p) => p.id !== id)
    d.games.forEach((g) => {
      if (g.bianco_id === id) g.bianco_id = null
      if (g.nero_id === id) g.nero_id = null
    })
  }),
  async addRound(section_id, numero) {
    if (db().rounds.some((r) => r.section_id === section_id && r.numero === numero)) return `Il turno ${numero} esiste già.`
    return guardAdmin(() => { db().rounds.push({ id: newId(), section_id, numero, inizio: null, stato: 'bozza' }) })
  },
  setRoundStatus: (id, stato) => guardAdmin(() => { db().rounds.find((r) => r.id === id)!.stato = stato }),
  deleteRound: (id) => guardAdmin(() => {
    const d = db()
    d.games = d.games.filter((g) => g.round_id !== id)
    d.rounds = d.rounds.filter((r) => r.id !== id)
  }),
  async saveGame(g) {
    if (db().games.some((x) => x.round_id === g.round_id && x.scacchiera === g.scacchiera && x.id !== g.id)) return `La scacchiera ${g.scacchiera} è già usata in questo turno.`
    return guardAdmin(() => { upsert(db().games, g) })
  },
  deleteGame: (id) => guardAdmin(() => { db().games = db().games.filter((g) => g.id !== id) }),
  async setPresenza(playerId, stato) {
    const d = db()
    const p = d.players.find((x) => x.id === playerId)
    if (!p) return 'Giocatore non trovato.'
    if (!admin()) {
      if (p.user_id !== meId()) return 'Puoi fare il check-in solo per te stesso.'
      const bundle = await demoApi.getTournament(p.tournament_id)
      if (!bundle || !checkinState(bundle).open) return 'Il check-in non è aperto.'
    }
    const me = d.users.find((x) => x.id === meId())
    p.presenza = stato
    p.presenza_at = stato === 'attesa' ? null : new Date().toISOString()
    p.presenza_da = stato === 'attesa' ? null : `${me?.nome ?? ''} ${me?.cognome ?? ''}`.trim()
    commit()
    return null
  },

  async searchGames(cognome, colore) {
    const a = access(meId())
    if (!isAdmin(a) && !hasRole(a, 'associato')) return []
    return matchGames(db().pgnGames ?? [], cognome, colore)
  },
  countGames: async () => (db().pgnGames ?? []).length,
  async importGames(games) {
    if (!admin()) return { count: 0, error: NOT_ALLOWED }
    const d = db()
    d.pgnGames = [...(d.pgnGames ?? []), ...games.map((g) => ({ ...g, id: newId() }))]
    commit()
    return { count: games.length, error: null }
  },

  async listDrive(groupId, folderId) {
    const d = db()
    const g = d.groups.find((x) => x.id === groupId)
    if (!g || !visibleGroups(access(meId()), [g.slug]).length) return { items: [], error: NOT_ALLOWED }
    const items = demoDriveList(g.slug, folderId)
    return items ? { items, error: null } : { items: [], error: 'Cartella non trovata.' }
  },
  openDriveFile: async (_groupId, item) =>
    `In modalità demo i file non si aprono. Con il server attivo "${item.name}" si apre qui, senza accedere a Google.`,
  watchTournament(_id, cb) {
    const onStorage = (e: StorageEvent) => { if (e.key === DB_KEY) { cache = null; cb() } }
    window.addEventListener(EVENT, cb)
    window.addEventListener('storage', onStorage)
    return () => { window.removeEventListener(EVENT, cb); window.removeEventListener('storage', onStorage) }
  },
}
