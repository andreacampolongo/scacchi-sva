// CSV pairing import: "turno;scacchiera;bianco;nero;risultato[;elo_bianco;elo_nero]".
// Pure functions (parse + plan) so they can be unit-tested; applyImport talks to the DataApi.
import type { DataApi } from '../../data/api'
import type { Game, Result, Tournament, TournamentBundle } from '../../data/types'

export interface CsvRow {
  line: number
  turno: number
  scacchiera: number
  bianco: string
  nero: string | null // null = bye
  risultato: Result
  eloBianco: number | null
  eloNero: number | null
}
export interface CsvError { line: number; message: string }

export const CSV_TEMPLATE = `turno;scacchiera;bianco;nero;risultato;elo_bianco;elo_nero
1;1;Rossi Mario;Bianchi Luca;1-0;1850;1720
1;2;Verdi Anna;Neri Paolo;½-½;1690;1655
1;3;Gialli Sara;BYE;;1500;
2;1;Bianchi Luca;Verdi Anna;;;
`

const COLS: Record<string, keyof Omit<CsvRow, 'line'>> = {
  turno: 'turno', round: 'turno', t: 'turno',
  scacchiera: 'scacchiera', tavolo: 'scacchiera', board: 'scacchiera', sc: 'scacchiera',
  bianco: 'bianco', white: 'bianco',
  nero: 'nero', black: 'nero',
  risultato: 'risultato', result: 'risultato', ris: 'risultato',
  elo_bianco: 'eloBianco', elobianco: 'eloBianco', white_elo: 'eloBianco',
  elo_nero: 'eloNero', elonero: 'eloNero', black_elo: 'eloNero',
}
const DEFAULT_ORDER: (keyof Omit<CsvRow, 'line'>)[] = ['turno', 'scacchiera', 'bianco', 'nero', 'risultato', 'eloBianco', 'eloNero']
const BYE = new Set(['', 'bye', 'riposo', 'libero', '-', '—'])

/** Maps the many ways arbiters write a result to our stored values. */
export function parseResult(raw: string, bye: boolean): Result | null {
  const r = raw.trim().toLowerCase().replace(/\s+/g, '').replace(/,/g, '.')
  if (bye) {
    if (['', '*', '1', '+', '+/-', '1-0', '1f'].includes(r)) return '+/-'
    if (['½', '0.5', '1/2', '=', '½-½', '1/2-1/2'].includes(r)) return '1/2-1/2'
    if (['0', '0-0', '-/-', '0f'].includes(r)) return '-/-'
    return null
  }
  const map: Record<string, Result> = {
    '': '*', '*': '*', '-': '*',
    '1-0': '1-0', '0-1': '0-1',
    '½-½': '1/2-1/2', '1/2-1/2': '1/2-1/2', '0.5-0.5': '1/2-1/2', '=': '1/2-1/2', 'x': '1/2-1/2', 'patta': '1/2-1/2',
    '+/-': '+/-', '+-': '+/-', '1f-0f': '+/-', '1f-0': '+/-',
    '-/+': '-/+', '-+': '-/+', '0f-1f': '-/+', '0-1f': '-/+',
    '-/-': '-/-', '--': '-/-', '0f-0f': '-/-',
  }
  return map[r] ?? null
}

function splitLine(line: string, sep: string): string[] {
  const out: string[] = []
  let cur = ''
  let quoted = false
  for (let i = 0; i < line.length; i++) {
    const c = line[i]
    if (c === '"') {
      if (quoted && line[i + 1] === '"') { cur += '"'; i++ } else quoted = !quoted
    } else if (c === sep && !quoted) { out.push(cur); cur = '' } else cur += c
  }
  out.push(cur)
  return out.map((s) => s.trim())
}

function detectSeparator(line: string): string {
  const counts = [';', '\t', ','].map((s) => [s, line.split(s).length] as const)
  return counts.sort((a, b) => b[1] - a[1])[0][0]
}

export function parseCsv(text: string): { rows: CsvRow[]; errors: CsvError[] } {
  const lines = text.replace(/^﻿/, '').split(/\r?\n/)
  const firstIdx = lines.findIndex((l) => l.trim())
  if (firstIdx < 0) return { rows: [], errors: [{ line: 0, message: 'Il file è vuoto.' }] }
  const sep = detectSeparator(lines[firstIdx])
  const first = splitLine(lines[firstIdx], sep)
  const hasHeader = !/^\d+$/.test(first[0])
  const order = hasHeader
    ? first.map((h) => COLS[h.toLowerCase().replace(/[^a-z_]/g, '')] ?? null)
    : DEFAULT_ORDER
  const errors: CsvError[] = []
  if (hasHeader) {
    for (const need of ['turno', 'scacchiera', 'bianco', 'nero'] as const) {
      if (!order.includes(need)) errors.push({ line: firstIdx + 1, message: `Manca la colonna "${need}".` })
    }
    if (errors.length) return { rows: [], errors }
  }

  const rows: CsvRow[] = []
  lines.forEach((l, i) => {
    if (i < firstIdx + (hasHeader ? 1 : 0) || !l.trim()) return
    const cells = splitLine(l, sep)
    const get = (k: keyof Omit<CsvRow, 'line'>) => {
      const idx = order.indexOf(k)
      return idx >= 0 ? cells[idx] ?? '' : ''
    }
    const line = i + 1
    const turno = Number(get('turno'))
    const scacchiera = Number(get('scacchiera'))
    const bianco = get('bianco')
    const neroRaw = get('nero')
    const bye = BYE.has(neroRaw.toLowerCase())
    const risultato = parseResult(get('risultato'), bye)
    const elo = (s: string) => (/^\d{3,4}$/.test(s) ? Number(s) : null)

    if (!Number.isInteger(turno) || turno < 1) return errors.push({ line, message: `Turno non valido: "${get('turno')}".` })
    if (!Number.isInteger(scacchiera) || scacchiera < 1) return errors.push({ line, message: `Scacchiera non valida: "${get('scacchiera')}".` })
    if (!bianco) return errors.push({ line, message: 'Manca il nome del bianco.' })
    if (risultato === null) return errors.push({ line, message: `Risultato non riconosciuto: "${get('risultato')}".` })
    rows.push({ line, turno, scacchiera, bianco, nero: bye ? null : neroRaw, risultato, eloBianco: elo(get('eloBianco')), eloNero: elo(get('eloNero')) })
  })
  return { rows, errors }
}

/** Name key that ignores case, accents, punctuation and word order ("Rossi Mario" = "mario ROSSI"). */
export const nameKey = (s: string) =>
  s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim().split(' ').sort().join(' ')

export type GameAction = 'nuova' | 'aggiorna' | 'invariata'
export interface PlannedGame extends CsvRow { action: GameAction; existing?: Game; dropsPgn: boolean }
export interface PlannedRound { numero: number; exists: boolean; games: PlannedGame[] }
export interface NewPlayer { nome: string; elo: number | null; idFide: string | null; numero: number | null; userId: string | null }
/** An existing player that gets linked to a club account with the same name. */
export interface PlayerLink { playerId: string; nome: string; userId: string }
export interface ImportOptions {
  /** Extra data per player (by nameKey), e.g. from a TRF file. */
  info?: Map<string, { idFide: string | null; numero: number; posizione?: number | null }>
  /** Tournament settings read from the file (rounds, scoring…): only differences are applied. */
  tournament?: TournamentPatch
  /** Club accounts to link players to, by name. */
  users?: { id: string; nome: string; cognome: string }[]
}
export type TournamentPatch = Partial<Pick<Tournament, 'num_turni' | 'cadenza' | 'punti_vittoria' | 'punti_patta' | 'punti_bye'>>
export interface ImportPlan {
  sectionId: string
  /** tournament settings that change */
  tournamentPatch: TournamentPatch
  /** official positions (tie-breaks) to save, by player name */
  positions: { nome: string; posizione: number }[]
  newPlayers: NewPlayer[]
  links: PlayerLink[]
  rounds: PlannedRound[]
  errors: CsvError[]
}

export function planImport(b: TournamentBundle, sectionId: string, input: CsvRow[], opts: ImportOptions = {}): ImportPlan {
  const errors: CsvError[] = []
  const players = b.players.filter((p) => p.section_id === sectionId)
  const known = new Map(players.map((p) => [nameKey(p.nome), p]))

  // same FIDE id, different spelling: use the name already in the tournament
  const byFide = new Map(players.filter((p) => p.id_fide).map((p) => [p.id_fide!, p.nome]))
  const alias = (n: string) => { const f = opts.info?.get(nameKey(n))?.idFide; return (f && byFide.get(f)) || n }
  const rows = input.map((r) => ({ ...r, bianco: alias(r.bianco), nero: r.nero && alias(r.nero) }))

  // club accounts by name, skipping homonyms and accounts already linked in this tournament
  const taken = new Set(b.players.map((p) => p.user_id).filter(Boolean))
  const userByName = new Map<string, string | null>()
  for (const u of opts.users ?? []) {
    if (taken.has(u.id)) continue
    const k = nameKey(`${u.cognome} ${u.nome}`)
    userByName.set(k, userByName.has(k) ? null : u.id)
  }
  const links: PlayerLink[] = players
    .filter((p) => !p.user_id && userByName.get(nameKey(p.nome)))
    .map((p) => ({ playerId: p.id, nome: p.nome, userId: userByName.get(nameKey(p.nome))! }))

  const newPlayers = new Map<string, NewPlayer>()
  const note = (nome: string, elo: number | null) => {
    const k = nameKey(nome)
    if (known.has(k) || newPlayers.has(k)) return
    const info = opts.info?.get(k)
    newPlayers.set(k, { nome, elo, idFide: info?.idFide ?? null, numero: info?.numero ?? null, userId: userByName.get(k) ?? null })
  }

  const byRound = new Map<number, CsvRow[]>()
  for (const r of rows) {
    if (r.nero && nameKey(r.nero) === nameKey(r.bianco)) { errors.push({ line: r.line, message: `${r.bianco} gioca contro se stesso.` }); continue }
    note(r.bianco, r.eloBianco)
    if (r.nero) note(r.nero, r.eloNero)
    byRound.set(r.turno, [...(byRound.get(r.turno) ?? []), r])
  }

  const rounds: PlannedRound[] = []
  for (const [numero, rs] of [...byRound].sort((a, c) => a[0] - c[0])) {
    const round = b.rounds.find((r) => r.section_id === sectionId && r.numero === numero)
    const seenBoards = new Set<number>()
    const seenPlayers = new Set<string>()
    const games: PlannedGame[] = []
    for (const r of rs.sort((a, c) => a.scacchiera - c.scacchiera)) {
      if (seenBoards.has(r.scacchiera)) { errors.push({ line: r.line, message: `Scacchiera ${r.scacchiera} ripetuta nel turno ${numero}.` }); continue }
      const dup = [r.bianco, r.nero].filter((n): n is string => !!n).find((n) => seenPlayers.has(nameKey(n)))
      if (dup) { errors.push({ line: r.line, message: `${dup} compare due volte nel turno ${numero}.` }); continue }
      seenBoards.add(r.scacchiera)
      ;[r.bianco, r.nero].forEach((n) => n && seenPlayers.add(nameKey(n)))

      const existing = round ? b.games.find((g) => g.round_id === round.id && g.scacchiera === r.scacchiera) : undefined
      const nameOf = (id: string | null) => (id ? b.players.find((p) => p.id === id)?.nome ?? '' : '')
      const samePlayers = !!existing && nameKey(nameOf(existing.bianco_id)) === nameKey(r.bianco)
        && (existing.nero_id ? nameKey(nameOf(existing.nero_id)) : null) === (r.nero ? nameKey(r.nero) : null)
      const action: GameAction = !existing ? 'nuova' : samePlayers && existing.risultato === r.risultato ? 'invariata' : 'aggiorna'
      games.push({ ...r, action, existing, dropsPgn: !!existing?.pgn && !samePlayers })
    }
    rounds.push({ numero, exists: !!round, games })
  }
  const tournamentPatch = Object.fromEntries(Object.entries(opts.tournament ?? {})
    .filter(([k, v]) => v != null && (b.tournament as unknown as Record<string, unknown>)[k] !== v)) as TournamentPatch
  const positions: ImportPlan['positions'] = []
  for (const [key, inf] of opts.info ?? []) {
    if (!inf.posizione) continue
    const existing = (inf.idFide && players.find((p) => p.id_fide === inf.idFide)) || known.get(key)
    const nome = existing?.nome ?? [...newPlayers.values()].find((p) => nameKey(p.nome) === key)?.nome
    if (nome && existing?.posizione !== inf.posizione) positions.push({ nome, posizione: inf.posizione })
  }
  positions.sort((a, c) => a.posizione - c.posizione)
  return { sectionId, tournamentPatch, positions, newPlayers: [...newPlayers.values()], links, rounds, errors }
}

/** Applies a plan: creates players and rounds, then creates/updates games. Returns the first error, if any. */
export async function applyImport(api: DataApi, b: TournamentBundle, plan: ImportPlan, publish: boolean): Promise<string | null> {
  if (Object.keys(plan.tournamentPatch).length) {
    const { error } = await api.saveTournament({ ...b.tournament, ...plan.tournamentPatch })
    if (error) return error
  }
  const used = new Set(b.players.map((p) => p.numero_partenza))
  let next = Math.max(0, ...b.players.map((p) => p.numero_partenza ?? 0), ...plan.newPlayers.map((p) => p.numero ?? 0)) + 1
  for (const p of plan.newPlayers) {
    const numero = p.numero && !used.has(p.numero) ? p.numero : next++
    used.add(numero)
    const e = await api.savePlayer({ tournament_id: b.tournament.id, section_id: plan.sectionId, user_id: p.userId, nome: p.nome, elo: p.elo, id_fide: p.idFide, numero_partenza: numero })
    if (e) return e
  }
  for (const l of plan.links) {
    const p = b.players.find((x) => x.id === l.playerId)!
    const e = await api.savePlayer({ ...p, user_id: l.userId })
    if (e) return e
  }
  for (const r of plan.rounds) {
    if (!r.exists) { const e = await api.addRound(plan.sectionId, r.numero); if (e) return e }
  }
  const fresh = await api.getTournament(b.tournament.id)
  if (!fresh) return 'Torneo non trovato.'
  const inSection = fresh.players.filter((p) => p.section_id === plan.sectionId)
  const pid = new Map(inSection.map((p) => [nameKey(p.nome), p.id]))
  for (const { nome, posizione } of plan.positions) {
    const p = inSection.find((x) => nameKey(x.nome) === nameKey(nome))
    if (p && p.posizione !== posizione) { const e = await api.savePlayer({ ...p, posizione }); if (e) return e }
  }
  for (const r of plan.rounds) {
    const round = fresh.rounds.find((x) => x.section_id === plan.sectionId && x.numero === r.numero)!
    for (const g of r.games) {
      if (g.action === 'invariata') continue
      const e = await api.saveGame({
        id: g.existing?.id,
        round_id: round.id,
        scacchiera: g.scacchiera,
        bianco_id: pid.get(nameKey(g.bianco)) ?? null,
        nero_id: g.nero ? pid.get(nameKey(g.nero)) ?? null : null,
        risultato: g.risultato,
        pgn: g.dropsPgn ? null : g.existing?.pgn ?? null,
        pgn_status: g.dropsPgn ? 'assente' : g.existing?.pgn_status ?? 'assente',
      })
      if (e) return e
    }
    if (publish && round.stato === 'bozza') { const e = await api.setRoundStatus(round.id, 'pubblicato'); if (e) return e }
  }
  return null
}
