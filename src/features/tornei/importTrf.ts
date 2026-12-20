// Import of the FIDE "Tournament Report File" exported by Vega and other pairing programs:
// TRF-16 and the TRF-2026 header lines (142 rounds, 162 scoring system).
// The TRF has players with, for each round, opponent / colour / result, but no board numbers:
// boards are numbered with the usual rule (highest score in the pair, then sum of scores, then
// best starting number), so they may differ from the arbiter's list in unusual cases.
import type { Result } from '../../data/types'
import { DEFAULT_SCORING, type Scoring } from './standings'
import { nameKey, type CsvError, type CsvRow } from './importCsv'

export interface TrfRound { opponent: number | null; colour: 'w' | 'b' | '-'; result: string }
export interface TrfPlayer {
  line: number
  numero: number
  nome: string // "Cognome Nome", as used in the app
  elo: number | null
  idFide: string | null
  /** total points and final position as computed by the pairing program */
  punti: number | null
  posizione: number | null
  rounds: TrfRound[]
}
export interface TrfFile {
  info: {
    nome: string | null; luogo: string | null; turni: number | null
    cadenza: string | null; dataInizio: string | null; dataFine: string | null
    /** null when the file does not say (classic TRF-16: 1 / ½ / 0) */
    scoring: Scoring | null
    programma: string | null
  }
  players: TrfPlayer[]
  errors: CsvError[]
}

/** A text is a TRF if it has fixed-layout player lines ("001" + start number). */
export const looksLikeTrf = (text: string) => /^001 +\d+ /m.test(text)

const num = (s: string) => (/^\d+$/.test(s.trim()) ? Number(s.trim()) : null)
const dec = (s: string) => (/^\d+(\.\d+)?$/.test(s.trim()) ? Number(s.trim()) : null)

/** Points earned in one round under the tournament's scoring (for board order). */
function roundPoints(g: TrfRound | undefined, s: Scoring): number {
  if (!g) return 0
  switch (g.result) {
    case '1': case '+': case 'W': return s.win
    case '=': case 'D': return s.draw
    case 'H': return s.draw
    case 'F': case 'U': return s.bye
    default: return 0
  }
}

/** "W 3.0    D 1.0    L 0.0    P 3.0" (TRF-2026 line 162) */
function parseScoring(v: string): Scoring | null {
  const m = new Map([...v.matchAll(/([WDLP])\s+(\d+(?:\.\d+)?)/g)].map((x) => [x[1], Number(x[2])]))
  if (!m.has('W') || !m.has('D')) return null
  return { win: m.get('W')!, draw: m.get('D')!, bye: m.get('P') ?? m.get('W')! }
}

/** TRF dates: "2026/12/01" or "26/12/01" -> "2026-12-01" */
function isoDate(v: string): string | null {
  const m = v.trim().match(/^(\d{2}|\d{4})[/.-](\d{1,2})[/.-](\d{1,2})$/)
  if (!m) return null
  const y = m[1].length === 2 ? `20${m[1]}` : m[1]
  return `${y}-${m[2].padStart(2, '0')}-${m[3].padStart(2, '0')}`
}

function parseRound(line: string, r: number): TrfRound | null {
  const base = 91 + 10 * r
  if (line.length <= base) return null
  const chunk = line.slice(base, base + 10).padEnd(10)
  const opponent = num(chunk.slice(0, 4))
  const colour = chunk[5].toLowerCase()
  const result = chunk[7].trim().toUpperCase()
  if (!opponent && colour === ' ' && !result) return null // not paired in this round
  return { opponent: opponent || null, colour: colour === 'w' || colour === 'b' ? colour : '-', result }
}

export function parseTrf(text: string): TrfFile {
  const info: TrfFile['info'] = { nome: null, luogo: null, turni: null, cadenza: null, dataInizio: null, dataFine: null, scoring: null, programma: null }
  const players: TrfPlayer[] = []
  const errors: CsvError[] = []
  text.replace(/^﻿/, '').split(/\r?\n/).forEach((line, i) => {
    const code = line.slice(0, 3)
    const value = line.slice(4).trim()
    if (code === '012') info.nome = value || null
    else if (code === '022') info.luogo = value || null
    else if (code === 'XXR' || code === '142') info.turni = num(value) ?? info.turni
    else if (code === '042') info.dataInizio = isoDate(value)
    else if (code === '052') info.dataFine = isoDate(value)
    else if (code === '122') info.cadenza = value || null
    else if (code === '162') info.scoring = parseScoring(value)
    else if (code === '182') info.programma = value || null
    else if (code === '001') {
      const numero = num(line.slice(4, 8))
      const raw = line.slice(14, 47).trim()
      if (!numero || !raw) return errors.push({ line: i + 1, message: 'Riga giocatore non leggibile.' })
      const rounds: TrfRound[] = []
      for (let r = 0; 91 + 10 * r < line.length; r++) rounds[r] = parseRound(line, r) ?? { opponent: null, colour: '-', result: '' }
      players.push({
        line: i + 1,
        numero,
        nome: raw.replace(/\s*,\s*/, ' ').replace(/\s+/g, ' '),
        elo: num(line.slice(48, 52)) || null,
        idFide: num(line.slice(57, 68)) ? line.slice(57, 68).trim() : null,
        punti: dec(line.slice(80, 84)),
        posizione: num(line.slice(85, 89)) || null,
        rounds,
      })
    }
  })
  if (!players.length) errors.push({ line: 0, message: 'Nessun giocatore trovato: è un file TRF esportato da Vega?' })
  return { info, players, errors }
}

function gameResult(w: string, b: string): Result | null {
  switch (w) {
    case '1': case 'W': return '1-0'
    case '0': case 'L': return '0-1'
    case '=': case 'D': return '1/2-1/2'
    case '+': return '+/-'
    case '-': return b === '-' ? '-/-' : '-/+'
    case '': return '*'
    default: return null
  }
}
function byeResult(r: string): Result | null {
  if (['F', 'U', '+', '1', ''].includes(r)) return '+/-'
  if (['H', '='].includes(r)) return '1/2-1/2'
  if (['Z', '-', '0'].includes(r)) return '-/-'
  return null
}

/** Turns the TRF into pairing rows (one per board), with computed board numbers. */
export function trfToRows(trf: TrfFile): { rows: CsvRow[]; errors: CsvError[] } {
  const rows: CsvRow[] = []
  const errors: CsvError[] = []
  const byNum = new Map(trf.players.map((p) => [p.numero, p]))
  const nRounds = Math.max(0, ...trf.players.map((p) => p.rounds.length))
  const score = new Map(trf.players.map((p) => [p.numero, 0]))
  const scoring = trf.info.scoring ?? DEFAULT_SCORING

  for (let r = 0; r < nRounds; r++) {
    const games: { w: TrfPlayer; b: TrfPlayer; res: Result }[] = []
    const byes: { p: TrfPlayer; res: Result }[] = []
    const seen = new Set<number>()
    for (const p of trf.players) {
      const g = p.rounds[r]
      if (!g || seen.has(p.numero)) continue
      if (!g.opponent) {
        if (!g.result) continue // not in this round
        const res = byeResult(g.result)
        if (!res) { errors.push({ line: p.line, message: `Turno ${r + 1}: risultato "${g.result}" non riconosciuto.` }); continue }
        byes.push({ p, res })
        seen.add(p.numero)
        continue
      }
      const opp = byNum.get(g.opponent)
      const og = opp?.rounds[r]
      if (!opp || og?.opponent !== p.numero) {
        errors.push({ line: p.line, message: `Turno ${r + 1}: l'avversario n. ${g.opponent} non corrisponde.` })
        continue
      }
      const [w, b] = g.colour === 'b' || og.colour === 'w' ? [opp, p] : [p, opp]
      const res = gameResult(w.rounds[r].result, b.rounds[r].result)
      if (!res) { errors.push({ line: w.line, message: `Turno ${r + 1}: risultato "${w.rounds[r].result}" non riconosciuto.` }); continue }
      games.push({ w, b, res })
      seen.add(p.numero).add(opp.numero)
    }
    const s = (p: TrfPlayer) => score.get(p.numero)!
    games.sort((x, y) =>
      Math.max(s(y.w), s(y.b)) - Math.max(s(x.w), s(x.b))
      || s(y.w) + s(y.b) - (s(x.w) + s(x.b))
      || Math.min(x.w.numero, x.b.numero) - Math.min(y.w.numero, y.b.numero))
    byes.sort((x, y) => x.p.numero - y.p.numero)
    games.forEach((g, i) => rows.push({ line: g.w.line, turno: r + 1, scacchiera: i + 1, bianco: g.w.nome, nero: g.b.nome, risultato: g.res, eloBianco: g.w.elo, eloNero: g.b.elo }))
    byes.forEach((g, i) => rows.push({ line: g.p.line, turno: r + 1, scacchiera: games.length + i + 1, bianco: g.p.nome, nero: null, risultato: g.res, eloBianco: g.p.elo, eloNero: null }))
    // scores after this round, for the next round's board order
    for (const p of trf.players) score.set(p.numero, s(p) + roundPoints(p.rounds[r], scoring))
  }
  return { rows, errors }
}

/** Extra data the TRF carries for each player (by name key), used when creating players. */
export const trfPlayerInfo = (trf: TrfFile) =>
  new Map(trf.players.map((p) => [nameKey(p.nome), { idFide: p.idFide, numero: p.numero, posizione: p.posizione }]))
