// Reading multi-game .pgn files for the "Database" section, and the search rules shared by
// the demo backend (Supabase does the same with ILIKE 'surname%').
import type { NewPgnGame, PgnGame } from '../../data/types'
import { parseMoves } from '../../lib/chess/pgn'

export interface PgnImportResult { games: NewPgnGame[]; skipped: { index: number; reason: string }[] }

const header = (pgn: string, tag: string) => {
  const m = pgn.match(new RegExp(`^\\s*\\[${tag}\\s+"((?:[^"\\\\]|\\\\.)*)"\\s*\\]`, 'm'))
  const v = m?.[1].replace(/\\"/g, '"').trim()
  return v && v !== '?' && v !== '????.??.??' ? v : null
}
const int = (v: string | null) => (v && /^\d+$/.test(v) && Number(v) > 0 ? Number(v) : null)

/** Splits a .pgn file into games (each starts at a header block). */
export function splitPgn(text: string): string[] {
  const clean = text.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n')
  return clean
    .split(/\n(?=\s*\[Event\s)/)
    .map((g) => g.trim())
    .filter((g) => /^\s*\[/.test(g) && /\]\s*\n/.test(g))
}

/** Reads every game: needs White/Black and legal moves (games with an illegal move are skipped). */
export function readPgnFile(text: string, fonte: string | null): PgnImportResult {
  const res: PgnImportResult = { games: [], skipped: [] }
  splitPgn(text).forEach((pgn, i) => {
    const bianco = header(pgn, 'White')
    const nero = header(pgn, 'Black')
    if (!bianco || !nero) return res.skipped.push({ index: i + 1, reason: 'mancano i nomi dei giocatori' })
    if (/^\s*\[FEN\s/m.test(pgn)) return res.skipped.push({ index: i + 1, reason: 'parte da una posizione diversa da quella iniziale' })
    const moves = parseMoves(pgn, 'en')
    if (moves.error) return res.skipped.push({ index: i + 1, reason: moves.error.message })
    res.games.push({
      bianco, nero,
      risultato: header(pgn, 'Result'),
      data: header(pgn, 'Date'),
      evento: header(pgn, 'Event'),
      sito: header(pgn, 'Site'),
      turno: header(pgn, 'Round'),
      eco: header(pgn, 'ECO'),
      elo_bianco: int(header(pgn, 'WhiteElo')),
      elo_nero: int(header(pgn, 'BlackElo')),
      pgn,
      fonte,
    })
  })
  return res
}

/** Search key: lowercase, no accents, "Rossi, Mario" == "rossi mario". */
export const searchKey = (s: string) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[,.]/g, ' ').replace(/\s+/g, ' ').trim()

/** Same rule as the Supabase query: the player's name starts with the given surname. */
export function matchGames(games: PgnGame[], cognome: string, colore: 'bianco' | 'nero' | null): PgnGame[] {
  const q = searchKey(cognome)
  if (!q) return []
  const hit = (n: string) => searchKey(n).startsWith(q)
  return games
    .filter((g) => (colore !== 'nero' && hit(g.bianco)) || (colore !== 'bianco' && hit(g.nero)))
    .sort((a, b) => (b.data ?? '').localeCompare(a.data ?? ''))
}

/** Result from the searched player's point of view: W / D / L. */
export function outcomeFor(g: Pick<PgnGame, 'risultato'>, playsWhite: boolean): 'V' | 'P' | 'S' | null {
  if (g.risultato === '1/2-1/2') return 'P'
  if (g.risultato === '1-0') return playsWhite ? 'V' : 'S'
  if (g.risultato === '0-1') return playsWhite ? 'S' : 'V'
  return null
}

/** How the searched player opens: most frequent first moves (3 plies) with their score. */
export function openingSummary(games: PgnGame[], playsWhite: (g: PgnGame) => boolean, sansOf: (g: PgnGame) => string[]) {
  const map = new Map<string, { line: string; n: number; v: number; p: number; s: number }>()
  for (const g of games) {
    const sans = sansOf(g).slice(0, 3)
    if (!sans.length) continue
    const line = sans.map((s, i) => (i % 2 === 0 ? `${i / 2 + 1}. ${s}` : s)).join(' ')
    const e = map.get(line) ?? { line, n: 0, v: 0, p: 0, s: 0 }
    e.n++
    const o = outcomeFor(g, playsWhite(g))
    if (o === 'V') e.v++
    else if (o === 'P') e.p++
    else if (o === 'S') e.s++
    map.set(line, e)
  }
  return [...map.values()].sort((a, b) => b.n - a.n)
}
