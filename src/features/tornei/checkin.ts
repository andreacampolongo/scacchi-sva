// Tournament check-in, modelled on the club's "CHECK IN" sheet (Presenza: ATTESA / Presente / Assente).
// Registrations come from the Vesus export (sheet "VESUS"): Status, Tournament, Name, Id, Rating…
import { format } from 'date-fns'
import { it } from 'date-fns/locale'
import type { DataApi } from '../../data/api'
import type { Player, Presenza, Tournament, TournamentBundle } from '../../data/types'
import { fromIso } from '../../lib/dates'
import { nameKey } from './importCsv'

export const PRESENZA_LABEL: Record<Presenza, string> = { attesa: 'In attesa', presente: 'Presente', assente: 'Assente' }
/** Values as written in the club's Google sheet. */
const SHEET_VALUE: Record<Presenza, string> = { attesa: 'ATTESA', presente: 'Presente', assente: 'Assente' }

export const checkinOpensAt = (t: Pick<Tournament, 'checkin_da' | 'data_inizio'>) =>
  t.checkin_da ? new Date(t.checkin_da) : fromIso(t.data_inizio)

export type CheckinState = { open: boolean; reason: string }

/** Same rule as public.checkin_open() in the database. */
export function checkinState(b: TournamentBundle, now = new Date()): CheckinState {
  const t = b.tournament
  const opens = checkinOpensAt(t)
  if (t.checkin_chiuso) return { open: false, reason: 'Il check-in è stato chiuso dagli organizzatori.' }
  if (!['pubblicato', 'in_corso'].includes(t.stato)) return { open: false, reason: 'Il torneo non è aperto.' }
  if (b.games.length > 0) return { open: false, reason: 'Il check-in si è chiuso con gli abbinamenti del primo turno.' }
  if (now < opens) return { open: false, reason: `Il check-in apre ${format(opens, "EEEE d MMMM 'alle ore' HH:mm", { locale: it })}: da quel momento potrai confermare se ci sarai.` }
  return { open: true, reason: 'Check-in aperto: conferma se ci sarai.' }
}

/** Tournaments where the player still has a check-in ahead or in progress (home reminder). */
export const checkinPending = (b: TournamentBundle) =>
  b.games.length === 0 && !b.tournament.checkin_chiuso && ['pubblicato', 'in_corso'].includes(b.tournament.stato)

export const presenzaOf = (p: Player): Presenza => p.presenza ?? 'attesa'

export function checkinCounts(players: Player[]) {
  const c = { presente: 0, assente: 0, attesa: 0 }
  for (const p of players) if (p.stato_iscrizione !== 'CANCELLED') c[presenzaOf(p)]++
  return c
}

/** Rows for the "CHECK IN" sheet: Nome, Tournament, Status, Presenza, Modificato il, Modificato da (tab-separated, paste-ready). */
export function checkinSheet(b: TournamentBundle, header = true): string {
  const section = (id: string | null) => b.sections.find((s) => s.id === id)?.nome ?? ''
  const rows = [...b.players]
    .sort((x, y) => x.nome.localeCompare(y.nome, 'it'))
    .map((p) => [
      p.nome, section(p.section_id), p.stato_iscrizione ?? 'CONFIRMED', SHEET_VALUE[presenzaOf(p)],
      p.presenza_at ? format(new Date(p.presenza_at), 'dd/MM/yyyy HH:mm:ss') : '', p.presenza_da ?? '',
    ])
  return [...(header ? [['Nome', 'Tournament', 'Status', 'Presenza', 'Modificato il', 'Modificato da']] : []), ...rows]
    .map((r) => r.map((c) => String(c).replace(/[\t\n]/g, ' ')).join('\t'))
    .join('\n')
}

// ---------------------------------------------------------------- registrations from Vesus

export interface Registration {
  line: number
  nome: string
  sezione: string | null
  stato: string | null
  idFide: string | null
  elo: number | null
}

function splitLine(line: string, sep: string): string[] {
  const out: string[] = []
  let cur = '', q = false
  for (let i = 0; i < line.length; i++) {
    const ch = line[i]
    if (q) { if (ch === '"' && line[i + 1] === '"') { cur += '"'; i++ } else if (ch === '"') q = false; else cur += ch }
    else if (ch === '"') q = true
    else if (ch === sep) { out.push(cur); cur = '' }
    else cur += ch
  }
  out.push(cur)
  return out.map((c) => c.trim())
}

/**
 * Reads the Vesus export (or the "VESUS" sheet copied from Google Sheets / saved as CSV).
 * Needs a header row with at least "Name"; uses Tournament, Status, Id, Rating when present.
 */
export function parseRegistrations(text: string): { rows: Registration[]; error: string | null } {
  const lines = text.replace(/^\uFEFF/, '').split(/\r?\n/).filter((l) => l.trim())
  if (!lines.length) return { rows: [], error: 'Il file è vuoto.' }
  const sep = ['\t', ';', ','].map((s) => [s, lines[0].split(s).length] as const).sort((a, b) => b[1] - a[1])[0][0]
  const head = splitLine(lines[0], sep).map((h) => h.toLowerCase())
  const col = (...names: string[]) => head.findIndex((h) => names.includes(h))
  const iName = col('name', 'nome', 'giocatore')
  if (iName < 0) return { rows: [], error: 'Manca la colonna "Name": copia anche la riga di intestazione del foglio VESUS.' }
  const iSez = col('tournament', 'torneo', 'sezione')
  const iStato = col('status', 'stato')
  const iId = col('id', 'fide id', 'id fide', 'fide_no')
  const iElo = col('rating', 'elo', 'rtg_int')
  const rows: Registration[] = []
  lines.slice(1).forEach((l, i) => {
    const c = splitLine(l, sep)
    const nome = (c[iName] ?? '').replace(/\s*,\s*/, ' ').replace(/\s+/g, ' ').trim()
    if (!nome) return
    const num = (v: string | undefined) => (v && /^\d+$/.test(v) && Number(v) > 0 ? Number(v) : null)
    rows.push({
      line: i + 2,
      nome,
      sezione: iSez >= 0 ? c[iSez] || null : null,
      stato: iStato >= 0 ? (c[iStato] || '').toUpperCase() || null : null,
      idFide: iId >= 0 && num(c[iId]) ? c[iId] : null,
      elo: iElo >= 0 ? num(c[iElo]) : null,
    })
  })
  return { rows, error: rows.length ? null : 'Nessun iscritto trovato.' }
}

export interface RegistrationPlan {
  newSections: string[]
  create: (Registration & { userId: string | null })[]
  update: { player: Player; changes: Partial<Player>; reg: Registration }[]
  unchanged: number
}

export function planRegistrations(
  b: TournamentBundle, regs: Registration[], users: { id: string; nome: string; cognome: string }[] = [],
): RegistrationPlan {
  const plan: RegistrationPlan = { newSections: [], create: [], update: [], unchanged: 0 }
  const sectionNames = new Set(b.sections.map((s) => nameKey(s.nome)))
  const userByName = new Map(users.map((u) => [nameKey(`${u.cognome} ${u.nome}`), u.id]))
  const taken = new Set(b.players.map((p) => p.user_id).filter(Boolean))
  for (const r of regs) {
    if (r.sezione && !sectionNames.has(nameKey(r.sezione))) { sectionNames.add(nameKey(r.sezione)); plan.newSections.push(r.sezione) }
    const existing = b.players.find((p) => (r.idFide && p.id_fide === r.idFide) || nameKey(p.nome) === nameKey(r.nome))
    if (!existing) {
      if (r.stato === 'CANCELLED') continue
      const userId = userByName.get(nameKey(r.nome)) ?? null
      plan.create.push({ ...r, userId: userId && !taken.has(userId) ? userId : null })
      if (userId) taken.add(userId)
      continue
    }
    const changes: Partial<Player> = {}
    if (r.stato && r.stato !== existing.stato_iscrizione) changes.stato_iscrizione = r.stato
    if (r.elo && r.elo !== existing.elo) changes.elo = r.elo
    if (r.idFide && !existing.id_fide) changes.id_fide = r.idFide
    const sec = r.sezione ? b.sections.find((s) => nameKey(s.nome) === nameKey(r.sezione!)) : undefined
    if (r.sezione && sec?.id !== existing.section_id) changes.section_id = sec?.id ?? null // new section: set on apply
    if (Object.keys(changes).length) plan.update.push({ player: existing, changes, reg: r })
    else plan.unchanged++
  }
  return plan
}

export async function applyRegistrations(api: DataApi, b: TournamentBundle, plan: RegistrationPlan): Promise<string | null> {
  let ordine = Math.max(0, ...b.sections.map((s) => s.ordine))
  for (const nome of plan.newSections) {
    const e = await api.saveSection({ tournament_id: b.tournament.id, nome, ordine: ++ordine })
    if (e) return e
  }
  const fresh = (await api.getTournament(b.tournament.id)) ?? b
  const sectionId = (nome: string | null) =>
    (nome ? fresh.sections.find((s) => nameKey(s.nome) === nameKey(nome))?.id : undefined) ?? fresh.sections[0]?.id ?? null
  let numero = Math.max(0, ...fresh.players.map((p) => p.numero_partenza ?? 0))
  for (const r of plan.create) {
    const e = await api.savePlayer({
      tournament_id: b.tournament.id, section_id: sectionId(r.sezione), user_id: r.userId, nome: r.nome,
      elo: r.elo, id_fide: r.idFide, numero_partenza: ++numero, stato_iscrizione: r.stato, presenza: 'attesa',
    })
    if (e) return e
  }
  for (const u of plan.update) {
    const changes = { ...u.changes }
    if ('section_id' in changes) changes.section_id = sectionId(u.reg.sezione)
    const e = await api.savePlayer({ ...u.player, ...changes })
    if (e) return e
  }
  return null
}
