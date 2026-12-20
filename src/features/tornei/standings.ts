import type { Game, Player, Result, Tournament } from '../../data/types'

/** Points for [white, black]. Byes are stored as a game without black, with result +/- (or 1/2-1/2 for a half-point bye). */
export const POINTS: Record<Result, [number, number]> = {
  '*': [0, 0], '1-0': [1, 0], '0-1': [0, 1], '1/2-1/2': [0.5, 0.5], '+/-': [1, 0], '-/+': [0, 1], '-/-': [0, 0],
}

export interface StandingRow { player: Player; points: number; played: number; rank: number }

export interface Scoring { win: number; draw: number; bye: number }
export const DEFAULT_SCORING: Scoring = { win: 1, draw: 0.5, bye: 1 }
export const scoringOf = (t: Pick<Tournament, 'punti_vittoria' | 'punti_patta' | 'punti_bye'>): Scoring => ({
  win: Number(t.punti_vittoria ?? 1), draw: Number(t.punti_patta ?? 0.5), bye: Number(t.punti_bye ?? 1),
})
export const isStandardScoring = (s: Scoring) => s.win === 1 && s.draw === 0.5 && s.bye === 1
export const scoringLabel = (s: Scoring) => `vittoria ${fmtPoints(s.win)}, patta ${fmtPoints(s.draw)}, BYE ${fmtPoints(s.bye)}`

/** Points for [white, black] of a game under a scoring system. */
export function gamePoints(g: Pick<Game, 'risultato' | 'nero_id'>, s: Scoring = DEFAULT_SCORING): [number, number] {
  const [w, b] = POINTS[g.risultato]
  const conv = (x: number) => (x === 1 ? s.win : x === 0.5 ? s.draw : 0)
  if (!g.nero_id && w === 1) return [s.bye, 0] // full-point bye
  return [conv(w), conv(b)]
}

/**
 * Points, then the official position imported from the pairing program (which includes its tie-breaks),
 * then starting number.
 */
export function standings(players: Player[], games: Game[], scoring: Scoring = DEFAULT_SCORING): StandingRow[] {
  const map = new Map(players.map((p) => [p.id, { player: p, points: 0, played: 0, rank: 0 }]))
  for (const g of games) {
    if (g.risultato === '*') continue
    const [w, b] = gamePoints(g, scoring)
    const white = g.bianco_id ? map.get(g.bianco_id) : undefined
    const black = g.nero_id ? map.get(g.nero_id) : undefined
    if (white) { white.points += w; white.played++ }
    if (black) { black.points += b; black.played++ }
  }
  const rows = [...map.values()].sort(
    (a, b) => b.points - a.points
      || (a.player.posizione ?? 9999) - (b.player.posizione ?? 9999)
      || (a.player.numero_partenza ?? 999) - (b.player.numero_partenza ?? 999),
  )
  // with official positions, ties are already broken; otherwise equal points share the rank
  rows.forEach((r, i) => {
    const prev = rows[i - 1]
    const tied = prev && prev.points === r.points && !(prev.player.posizione && r.player.posizione)
    r.rank = tied ? prev.rank : i + 1
  })
  return rows
}

export const fmtPoints = (n: number) => (Number.isInteger(n) ? String(n) : `${Math.floor(n) || ''}½`)
